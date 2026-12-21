extends SceneTree
## Reimport the GLBs in the actual game project, then review the shared movement.
const NAMES := ["Kestrel","Wren","Nell","Tavi","Ada","Ivo","Rue","Garran"]
const FACE := preload("res://field/type/CrimsonText-SemiBold.ttf")
var players: Array[AnimationPlayer] = []
var cast: Array[Node3D] = []
var folder: String

func _initialize():
    record.call_deferred()

func setup():
    root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED
    root.size=Vector2i(1280,720)
    root.msaa_3d=Viewport.MSAA_4X
    var world:=WorldEnvironment.new()
    var env:=Environment.new()
    env.background_mode=Environment.BG_COLOR
    env.background_color=Color("152735")
    env.ambient_light_source=Environment.AMBIENT_SOURCE_COLOR
    env.ambient_light_color=Color("e1edff")
    env.ambient_light_energy=.68
    world.environment=env
    root.add_child(world)
    for key in [true,false]:
        var light:=DirectionalLight3D.new()
        root.add_child(light)
        light.rotation_degrees=Vector3(-36,-38 if key else 138,0)
        light.light_color=Color("ffe8cc" if key else "fff7de")
        light.light_energy=.84 if key else .95
    var camera:=Camera3D.new()
    root.add_child(camera)
    camera.projection=Camera3D.PROJECTION_ORTHOGONAL
    camera.size=4.84
    camera.position=Vector3(0,1.11,9)
    camera.look_at(Vector3.ZERO)
    # The Compatibility renderer receives the GLB's linear vertex colours in
    # its sRGB pipeline. Preserve the painted palette across both renderers.
    var linen:=ShaderMaterial.new()
    linen.shader=Shader.new()
    linen.shader.code="""
shader_type spatial;
render_mode specular_disabled;
uniform float gain = 1.0;
void fragment() {
    vec3 c=COLOR.rgb;
    ALBEDO=OUTPUT_IS_SRGB ? mix(12.92*c,1.055*pow(c,vec3(1.0/2.4))-.055,step(vec3(.0031308),c)) : c;
    ALBEDO*=gain;
    ROUGHNESS=.96;
}
"""
    for i in NAMES.size():
        var tag:String=NAMES[i]
        var actor:Node3D=load("res://field/residents/"+tag.to_lower()+".glb").instantiate()
        root.add_child(actor)
        for mesh:MeshInstance3D in actor.find_children("*","MeshInstance3D",true,false):
            mesh.material_override=linen
        actor.position=Vector3(((i%4)-1.5)*2.1,.50 if i<4 else -1.86,0)
        var player:AnimationPlayer=actor.find_children("*","AnimationPlayer",true,false)[0]
        player.callback_mode_process=AnimationMixer.ANIMATION_CALLBACK_MODE_PROCESS_MANUAL
        cast.append(actor)
        players.append(player)
        var shadow:=MeshInstance3D.new()
        shadow.mesh=CylinderMesh.new()
        shadow.mesh.height=.015
        shadow.scale=Vector3(.86,1,.86)
        var shade:=StandardMaterial3D.new()
        shade.albedo_color=Color("0b1824")
        shade.shading_mode=BaseMaterial3D.SHADING_MODE_UNSHADED
        shadow.material_override=shade
        root.add_child(shadow)
        shadow.position=actor.position
        var label:=Label.new()
        label.add_theme_font_override("font",FACE)
        label.add_theme_font_size_override("font_size",26)
        label.add_theme_color_override("font_color",Color("ffdc9d"))
        label.text=tag
        label.horizontal_alignment=HORIZONTAL_ALIGNMENT_CENTER
        root.add_child(label)
        label.position=Vector2(round(camera.unproject_position(actor.position).x)-135,298 if i<4 else 649)
        label.size=Vector2(270,40)

func pose(track:String,t:float,spin:float):
    for i in NAMES.size():
        var player:=players[i]
        var clip:String=NAMES[i]+"_Idle" if track.is_empty() else track
        if player.current_animation!=clip: player.play(clip)
        player.seek(fposmod(t+i*.06,player.current_animation_length),true)
        cast[i].rotation.y=spin+(.29 if i%4<2 else -.29)

func record():
    var args:=OS.get_cmdline_user_args()
    folder=args[0]
    setup()
    pose("",.24,0)
    for frame in 4: await RenderingServer.frame_post_draw
    root.get_texture().get_image().save_png(folder.path_join("rigs.png"))
    if "--movie" in args:
        DirAccess.make_dir_recursive_absolute(folder.path_join("turn"))
        for frame in 192:
            var t:=frame/30.
            pose("Walk",t,TAU*frame/192.)
            await RenderingServer.frame_post_draw
            root.get_texture().get_image().save_png(folder.path_join("turn/frame%04d.png"%frame))
    await joint_study()
    quit()

# Read the actual imported bone locations after the animation sample. The
# diagram joins joint origins, including the chain in each scarf tail.
class Joints extends Node2D:
    var skeleton: Skeleton3D
    var lens: Camera3D
    var has_scarf:=false

    func used(index:int) -> bool:
        var joint:=skeleton.get_bone_name(index)
        if joint=="Root": return false
        return has_scarf or not (joint.begins_with("Fold") or joint.begins_with("Scarf"))

    func _draw():
        var dots: Array[Vector2]=[]
        for i in skeleton.get_bone_count():
            var xyz:=skeleton.to_global(skeleton.get_bone_global_pose(i).origin)
            dots.append(lens.unproject_position(xyz))
        for i in dots.size():
            var name_in_rig:=skeleton.get_bone_name(i)
            var parent:=skeleton.get_bone_parent(i)
            if parent<0 or not used(i) or not used(parent): continue
            var cloth:=name_in_rig.begins_with("Scarf") or name_in_rig.begins_with("Fold")
            var tone:=Color("f8bd65") if cloth else Color("8df1e1")
            var a:=dots[parent]
            var b:=dots[i]
            var perpendicular:=(a-b).orthogonal().normalized()*minf(6.,a.distance_to(b)*.16)
            var mid:=a.lerp(b,.34)
            if a.distance_to(b)>2:
                draw_colored_polygon(PackedVector2Array([a,mid+perpendicular,b,mid-perpendicular]),tone)
        for i in dots.size():
            if not used(i): continue
            draw_circle(dots[i],4.2,Color("162237"),true,-1.,true)
            draw_circle(dots[i],2.7,Color("fff1cd"),true,-1.,true)

func joint_study():
    var camera:=root.get_camera_3d()
    camera.size=2.83
    for node in root.get_children():
        if node is Label or node is MeshInstance3D: node.hide()
    for actor in cast: actor.hide()
    for index in 4:
        var lead:=0 if index<2 else 1
        var overlay:=index==1 or index==2
        var actor:=cast[lead].duplicate() as Node3D
        root.add_child(actor)
        actor.show()
        actor.position=Vector3((index-1.5)*1.09,-.782,0)
        actor.rotation.y=.69 if lead==0 else -.69
        var player:AnimationPlayer=actor.find_children("*","AnimationPlayer",true,false)[0]
        player.callback_mode_process=AnimationMixer.ANIMATION_CALLBACK_MODE_PROCESS_MANUAL
        player.play("Walk")
        player.seek(.025 if lead==0 else .425,true)
        if overlay:
            for part:MeshInstance3D in actor.find_children("*","MeshInstance3D",true,false):
                var mat:=part.material_override.duplicate() as ShaderMaterial
                mat.set_shader_parameter("gain",.31)
                part.material_override=mat
            var layer:=Joints.new()
            layer.lens=camera
            layer.has_scarf=lead==0
            layer.skeleton=actor.find_children("*","Skeleton3D",true,false)[0]
            root.add_child(layer)
            await RenderingServer.frame_post_draw
            layer.queue_redraw()
        else:
            var label:=Label.new()
            label.add_theme_font_override("font",FACE)
            label.add_theme_font_size_override("font_size",36)
            label.add_theme_color_override("font_color",Color("ffdc9d"))
            label.text=NAMES[lead]
            label.horizontal_alignment=HORIZONTAL_ALIGNMENT_CENTER
            root.add_child(label)
            label.position=Vector2(lead*640,598)
            label.size=Vector2(640,60)
    for k in 4: await RenderingServer.frame_post_draw
    root.get_texture().get_image().save_png(folder.path_join("bones.png"))
