extends SceneTree
## Paired field walk study. Load as an external Godot script from games/hollow.
const Motion := preload("res://motion.gd")
const Stage := preload("res://rig_stage.gd")
const MODELS := [preload("res://field/residents/kestrel.glb"), preload("res://field/residents/wren.glb")]
const PAINT := [preload("res://kestrel-walk.png"), preload("res://field/places/wren.png")]
const FRAMES := int(Motion.CLIPS["Walk"])
const CELL := Stage.CELL
const NAMES := ["Kestrel","Wren"]
const INK := preload("walk-ink.gdshader")
const RESOLVE := preload("res://resolve.gdshader")
var out: String
var players: Array[AnimationPlayer] = []
var heads: Array[Dictionary] = []
var rigs: Array[Skeleton3D] = []
var lens := Camera3D.new()
var surface := SubViewport.new()
var sheets: Array[Image] = []
var failures:=0

func check(ok:bool, message:String):
    if not ok:
        failures+=1
        push_error(message)

func _initialize():
    make_study.call_deferred()

func part(name_in_model: String) -> int:
    if "boot" in name_in_model: return 4
    if "Sleeve" in name_in_model: return 5
    if "Tunic" in name_in_model or "dress" in name_in_model: return 3
    if "Scarf" in name_in_model or "tails" in name_in_model or "mantle" in name_in_model: return 2
    return 1

func fabric(label: String) -> int:
    if "Nape" in label or "fringe" in label or "plait" in label: return 1
    if "Eyes" in label: return 2
    if "Cheeks" in label: return 3
    if "Scarf" in label or "tails" in label: return 4
    return 0

func setup():
    # A common camera spans four by four two-unit cells. Each subject
    # occupies eight consecutive views. All feet project to (32,56).
    var hi:=SubViewport.new()
    surface.size=Vector2i(CELL*4,CELL*4)
    surface.disable_3d=true
    surface.transparent_bg=true
    surface.render_target_update_mode=SubViewport.UPDATE_ALWAYS
    root.add_child(surface)
    hi.size=surface.size*3
    hi.own_world_3d=true
    hi.transparent_bg=true
    hi.render_target_update_mode=SubViewport.UPDATE_ALWAYS
    surface.add_child(hi)
    lens.projection=Camera3D.PROJECTION_ORTHOGONAL
    lens.size=8.0
    lens.rotation.x=deg_to_rad(-22)
    lens.position=lens.basis.z*10.0
    hi.add_child(lens)
    var layer:=TextureRect.new()
    layer.texture=hi.get_texture()
    layer.expand_mode=TextureRect.EXPAND_IGNORE_SIZE
    layer.texture_filter=CanvasItem.TEXTURE_FILTER_NEAREST
    layer.size=surface.size
    var resolve:=ShaderMaterial.new()
    resolve.shader=RESOLVE
    layer.material=resolve
    surface.add_child(layer)
    for who in 2:
        for direction in 8:
            var model:Node3D=MODELS[who].instantiate()
            hi.add_child(model)
            model.position=lens.basis.x*(2.0*(direction%4)-3.0)
            model.position+=lens.basis.y*(2.25-2.0*floori(direction/4.0)-4.0*who)
            model.rotation.y=PI-direction*PI/4.
            var materials: Dictionary={}
            for mesh:MeshInstance3D in model.find_children("*","MeshInstance3D",true,false):
                var mat:=ShaderMaterial.new()
                mat.shader=INK
                mat.set_shader_parameter("part_id",part(mesh.name))
                mat.set_shader_parameter("fabric",fabric(mesh.name))
                mat.set_shader_parameter("wren",who==1)
                mesh.material_override=mat
                if part(mesh.name)==1: materials[mesh.name]=mat
            heads.append(materials)
            var skeleton:Skeleton3D=model.find_children("*","Skeleton3D",true,false)[0]
            check(skeleton.get_bone_count()==36 and skeleton.find_bone("Head")>=0,model.name+" skeleton")
            rigs.append(skeleton)
            var player:AnimationPlayer=model.find_children("*","AnimationPlayer",true,false)[0]
            player.callback_mode_process=AnimationMixer.ANIMATION_CALLBACK_MODE_PROCESS_MANUAL
            check(player.has_animation("Walk") and is_equal_approx(player.get_animation("Walk").length,float(FRAMES)/Motion.FPS),"Walk length")
            player.play("Walk")
            players.append(player)

func pose(frame: int):
    for i in players.size():
        players[i].seek(float(frame)/Motion.FPS,true)
        var rig:=rigs[i]
        var b:=rig.find_bone("Head")
        # Keep the eyes readable at sprite resolution, following the small
        # head turn in rig_stage.gd. The body faces the exact compass angle.
        var h:=i%8
        var head:=rig.get_bone_global_pose(b)
        var yaw:float=[0.,0.,-31.5,-12.,0.,12.,31.5,0.][h]
        var pitch:float=-11. if h>=2 and h<=6 else 0.
        head.basis=Basis(Vector3.UP,deg_to_rad(yaw))*Basis(Vector3.RIGHT,deg_to_rad(pitch))*head.basis
        rig.set_bone_global_pose(b,head)
        var pivot:=rig.to_global(head.origin)
        var uv:=lens.to_local(pivot)*32.0
        var grid:=Vector2(uv.x,uv.y)
        for mat:ShaderMaterial in heads[i].values():
            mat.set_shader_parameter("snap_offset",(grid.round()-grid)/32.0)

func bake():
    setup()
    var area:=Rect2i(0,0,CELL,CELL)
    var size:=Vector2i(FRAMES,8)*CELL
    for who in 2:
        for source in 2:
            sheets.append(Image.create(size.x,size.y,false,Image.FORMAT_RGBA8))
    pose(0)
    for warmup in 3: await RenderingServer.frame_post_draw
    var sources: Array[Image]=[]
    for texture in PAINT:
        var original:Image=texture.get_image()
        original.convert(Image.FORMAT_RGBA8)
        sources.append(original)
    for frame in FRAMES:
        pose(frame)
        await RenderingServer.frame_post_draw
        var image:=surface.get_texture().get_image()
        image.convert(Image.FORMAT_RGBA8)
        for who in 2:
            for h in 8:
                var coord:=Vector2i(frame,h)*CELL
                area.position=Motion.cell(frame,h)*CELL
                sheets[who*2].blit_rect(sources[who],area,coord)
                area.position=Vector2i(Stage.region(h).position)+Vector2i(0,who*2*CELL)
                sheets[who*2+1].blit_rect(image,area,coord)
    # Seek back from the last frame to detect stale or accumulated poses.
    pose(0)
    await RenderingServer.frame_post_draw
    var looped:=surface.get_texture().get_image()
    looped.convert(Image.FORMAT_RGBA8)
    for who in 2:
        for h in 8:
            var pos:=Vector2i(Stage.region(h).position)+Vector2i(0,who*2*CELL)
            var first:=sheets[who*2+1].get_region(Rect2i(0,CELL*h,CELL,CELL))
            var repeat:=looped.get_region(Rect2i(pos,area.size))
            check(first.get_data()==repeat.get_data(),"Unstable contact %d/%d"%[who,h])
    root.remove_child(surface)
    surface.queue_free()
    for i in 4:
        var person:String=NAMES[floori(i/2.)]
        var version:="paint" if i%2==0 else "pixel"
        var file:=out.path_join(person+"-"+version+".png")
        check(sheets[i].save_png(file)==OK,"Could not write "+file)
        var frames: Dictionary={}
        var colors: Dictionary={}
        var clipped:=0
        for h in 8:
            for frame in FRAMES:
                var cell:=sheets[i].get_region(Rect2i(Vector2i(frame,h)*CELL,area.size))
                if i%2==0:
                    var source:=sources[i/2].get_region(Rect2i(Motion.cell(frame,h)*CELL,area.size))
                    check(source.get_data()==cell.get_data(),"Original changed %d/%d/%d"%[i,h,frame])
                frames[hash(cell.get_data())]=true
                var bounds:=cell.get_used_rect()
                if not bounds.has_area() or not Rect2i(1,1,62,62).encloses(bounds):
                    clipped+=1
                for y in CELL:
                    for x in CELL:
                        var pixel:=cell.get_pixel(x,y)
                        if pixel.a>0.: colors[pixel.to_rgba32()]=true
        check(clipped==0 and frames.size()==FRAMES*8,person+" "+version+" missing, clipped or repeated cell")
        check(sheets[i].get_format()==Image.FORMAT_RGBA8 and colors.size()>20,person+" colour format")
        print(person," ",version," — ",frames.size()," unique frames, ",colors.size()," colours, ",clipped," clipped or missing")


const TYPE := preload("res://field/type/Almendra-Bold.ttf")
const TEXT := preload("res://field/type/CrimsonText-SemiBold.ttf")
const WOOD := preload("res://field/ground.png")
const CAPTIONS := ["North","Northeast","East","Southeast","South","Southwest","West","Northwest"]
const GOLD := Color("ffcf76")
const PALE := Color("fff0cc")
const SEA := Color("abded1")
const NIGHT := Color("0d2130")

class Bridge extends Node2D:
    var clips: Array[ImageTexture]=[]
    var heading:=5
    var step:=0
    var overview:=false

    func title(word:String, at:Vector2, font:Font, height:int, tint: Color):
        var top_left:Vector2=at-Vector2(round(font.get_string_size(word,HORIZONTAL_ALIGNMENT_LEFT,-1,height).x*.5),0)
        draw_string_outline(font,top_left+Vector2(0,2),word,HORIZONTAL_ALIGNMENT_LEFT,-1,height,6,Color("10202bec"))
        draw_string(font,top_left,word,HORIZONTAL_ALIGNMENT_LEFT,-1,height,tint)

    func jewel(p:Vector2,r:int,tint:Color):
        draw_colored_polygon(PackedVector2Array([p-Vector2(0,r),p+Vector2(r,0),p+Vector2(0,r),p-Vector2(r,0)]),tint)

    func oval(p:Vector2i,rx:int,ry:int,tone:Color):
        for y in range(-ry,ry+1):
            var w:=roundi(rx*sqrt(1.-float(y*y)/(ry*ry)))
            draw_rect(Rect2i(p+Vector2i(-w*3,y*3),Vector2i(6*w+3,3)),tone)

    func compass(p:Vector2):
        draw_circle(p,43,NIGHT)
        draw_arc(p,42,0,TAU,96,GOLD,2,true)
        draw_arc(p,35,0,TAU,96,Color("477171"),1.4,true)
        for j in 8:
            var spoke:=Vector2.UP.rotated(PI*.25*j)
            jewel(p+spoke*35,4 if j%2==0 else 2,PALE)
        var v:=Vector2.UP.rotated(PI*.25*heading)
        var side:=v.orthogonal()*9
        draw_colored_polygon(PackedVector2Array([p-v*26,p+side,p+v*5,p-side]),Color("4e9693"))
        draw_colored_polygon(PackedVector2Array([p+v*31,p+side,p+v*4,p-side]),GOLD)
        draw_colored_polygon(PackedVector2Array([p+v*31,p+side,p+v*4]),PALE)
        draw_circle(p,4,GOLD)

    func grid():
        draw_rect(Rect2(0,0,1248,1744),NIGHT)
        for i in 4:
            var x:=276+i*242+48*(i/2)
            title("Original 2D" if i%2==0 else "3D render",Vector2(x,120),TEXT,31,SEA if i%2==0 else GOLD)
        title("Kestrel",Vector2(397,70),TYPE,56,PALE)
        title("Wren",Vector2(929,70),TYPE,56,PALE)
        draw_line(Vector2(661,32),Vector2(661,122),Color("4c7278"),2)
        draw_line(Vector2(45,146),Vector2(1203,146),GOLD,2)
        for j in 8:
            var y:=162+j*195
            draw_rect(Rect2(38,y,1172,192),Color("284451") if j%2 else Color("213b48"))
            title(Stage.DIRECTIONS[j],Vector2(110,y+108),TEXT,38,PALE)
            for i in 4:
                var x:=276+i*242+48*(i/2)
                oval(Vector2i(x,y+168),10,2,Color("10182788"))
                var dest:=Rect2(x-96,y,192,192)
                draw_texture_rect_region(clips[i],dest,Rect2(step*64,j*64,64,64))

    func _draw():
        if overview:
            grid()
            return
        draw_rect(Rect2(0,0,1280,720),NIGHT)
        # The bridge is an unmodified region of the exploration map.
        draw_texture_rect_region(WOOD,Rect2(0,0,1280,720),Rect2(691,996,1280./3.,240),Color("9eacbb"))
        for y in range(0,720,2):
            var top:=1.-smoothstep(0,248,y)
            var bottom:=smoothstep(450,624,y)
            draw_rect(Rect2(0,y,1280,2),Color(NIGHT,.12+.84*maxf(top,bottom)))
        for center in [333,947]:
            for s in [-1,1]:
                draw_line(Vector2(center+s*111,78),Vector2(center+s*222,78),Color("d2a65e"),2)
                jewel(Vector2(center+s*112,78),5,GOLD)
                jewel(Vector2(center+s*222,78),3,GOLD)
            title("Kestrel" if center<640 else "Wren",Vector2(center,95),TYPE,62,PALE)
        for i in 4:
            var x:int=[201,465,815,1079][i]
            var foot:=Vector2i(x,454)
            oval(foot+Vector2i(0,4),21,5,Color("110a213e"))
            oval(foot+Vector2i(0,4),17,4,Color("160e256c"))
            oval(foot+Vector2i(0,4),11,3,Color("130d244c"))
            var dest:=Rect2(Vector2(foot)-Vector2(32,56)*6,Vector2(384,384))
            draw_texture_rect_region(clips[i],dest,Rect2(step*64,heading*64,64,64))
            title("Original 2D" if i%2==0 else "3D render",Vector2(x,544),TEXT,36,SEA if i%2==0 else GOLD)
        compass(Vector2(640,74))
        title(CAPTIONS[heading],Vector2(640,151),TEXT,29,PALE)
        for j in 8:
            var x:=220+j*120
            if j<7: draw_line(Vector2(x+18,630),Vector2(x+102,630),Color("4a6869"),2)
            if j==heading:
                jewel(Vector2(x,630),16,GOLD)
                jewel(Vector2(x,630),12,NIGHT)
                jewel(Vector2(x,630),7,PALE)
            else:
                jewel(Vector2(x,630),7,Color("629392"))
            title(Stage.DIRECTIONS[j],Vector2(x,684),TEXT,30,GOLD if j==heading else SEA)

var board: Bridge
var manual:=false
var playing:=true
var clock:=0.

func _process(delta:float):
    if not manual or not playing: return false
    clock+=delta
    var frame:=floori(clock*Motion.FPS)%FRAMES
    if board.step!=frame:
        board.step=frame
        board.queue_redraw()
    return false

func _input(event:InputEvent):
    if not manual: return
    if event is InputEventKey and event.pressed and not event.echo:
        match event.keycode:
            KEY_LEFT: board.heading=posmod(board.heading-1,8)
            KEY_RIGHT: board.heading=(board.heading+1)%8
            KEY_SPACE: playing=not playing
            KEY_ESCAPE: quit()
            _:
                if event.keycode>=KEY_1 and event.keycode<=KEY_8:
                    board.heading=event.keycode-KEY_1
    if event is InputEventMouseButton and event.pressed and event.position.y>=583:
        board.heading=clampi(roundi((event.position.x-220)/120.),0,7)
    board.queue_redraw()

func make_study():
    var args:=OS.get_cmdline_user_args()
    if args.is_empty():
        push_error("Pass an output folder after --")
        quit(1)
        return
    out=args[0]
    if DirAccess.make_dir_recursive_absolute(out)!=OK:
        quit(1)
        return
    root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED
    root.size=Vector2i(1280,720)
    await bake()
    if failures:
        quit(1)
        return
    board=Bridge.new()
    board.texture_filter=CanvasItem.TEXTURE_FILTER_NEAREST
    for sheet in sheets:
        board.clips.append(ImageTexture.create_from_image(sheet))
    root.add_child(board)
    for frame in 3: await RenderingServer.frame_post_draw
    if "--play" in args or "--test" in args:
        manual=true
        root.window_input.connect(_input)
        if "--test" in args:
            for k in [KEY_LEFT,KEY_RIGHT,KEY_1,KEY_8,KEY_SPACE]:
                var event:=InputEventKey.new()
                event.keycode=k
                event.pressed=true
                root.window_input.emit(event)
            check(board.heading==7 and not playing,"Keyboard playback")
            var cursor:=InputEventMouseButton.new()
            cursor.pressed=true
            cursor.position=Vector2(700,634)
            root.window_input.emit(cursor)
            check(board.heading==4,"Choose south with pointer")
            manual=false
            board.heading=5
            board.step=0
            root.window_input.disconnect(_input)
        else:
            return
    var movie:="--movie" in args
    if movie: DirAccess.make_dir_recursive_absolute(out.path_join("walk"))
    var frame:=0
    for h in [5,6,7,0,1,2,3,4]:
        board.heading=h
        for f in (FRAMES*3 if movie else 1):
            board.step=f%FRAMES
            board.queue_redraw()
            await RenderingServer.frame_post_draw
            var image:=root.get_texture().get_image()
            if f==0: check(image.save_png(out.path_join(Stage.DIRECTIONS[h]+".png"))==OK,"Still export")
            if movie: check(image.save_png(out.path_join("walk/%03d.png"%frame))==OK,"Frame %d"%frame)
            frame+=1
    board.overview=true
    board.step=0
    root.size=Vector2i(1248,1744)
    board.queue_redraw()
    for f in 3: await RenderingServer.frame_post_draw
    var overview:=root.get_texture().get_image()
    check(overview.get_size()==Vector2i(1248,1744),"Overview dimensions")
    check(overview.save_png(out.path_join("angles.png"))==OK,"Overview export")
    print("Godot comparison frames ",frame,". Failures ",failures)
    quit(1 if failures else 0)
