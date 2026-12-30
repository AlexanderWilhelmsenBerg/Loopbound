extends SceneTree
## Export our source pieces for the offline brush, then pack the painted fields.
## Run twice in an empty scratch directory, with districts.mjs between passes.
func _initialize() -> void:
    var args = OS.get_cmdline_user_args()
    var dir: String = args[0]
    var art: String = args[1]+"/src/ui/art/"
    var out: String = args[1]+"/games/hollow/field/places/"
    var sizes := {}
    if args[2]=="verify":
        if not verify_art(dir,out):
            quit(1)
            return
        print("District paintings, journal maps and atlas verified")
    elif args[2]=="sources":
        for source in [art+"village",art+"locations",args[1]+"/art-source/hollow/field/stockade"]:
            for file in DirAccess.get_files_at(source):
                if file.ends_with(".png"):
                    var piece := Image.load_from_file(source+"/"+file)
                    save_pixels(dir,file.get_basename(),piece.get_region(piece.get_used_rect()),sizes)
        var wood := Image.load_from_file(out+"../crown.png")
        for i in 9:
            var tree := wood.get_region(Rect2i(i%3*224,floori(i/3.)*208,224,208))
            save_pixels(dir,"crown"+str(i),tree,sizes)
        var f := FileAccess.open(dir+"/sizes.json",FileAccess.WRITE)
        f.store_string(JSON.stringify(sizes))
        print("District sources exported: ", sizes.size())
    elif args[2]=="pack":
        var layouts: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://field/areas.json"))
        for key in layouts:
            if not layouts[key].has("size"): continue
            var dims: Array = layouts[key].size
            var full := Image.create_from_data(dims[0],dims[1],false,Image.FORMAT_RGBA8,FileAccess.get_file_as_bytes(dir+"/"+key+".rgba"))
            full.convert(Image.FORMAT_RGB8)
            assert(full.save_webp(out+key+".webp",false)==OK)
            var depth := Image.create_from_data(dims[0],dims[1],false,Image.FORMAT_RGBA8,FileAccess.get_file_as_bytes(dir+"/"+key+".mask"))
            depth.convert(Image.FORMAT_RGB8)
            assert(depth.save_png(out+key+"-mask.png")==OK)
            if key=="village_bellhollow":
                var heights := Image.create_from_data(int(dims[0]/4),int(dims[1]/4),false,Image.FORMAT_L8,FileAccess.get_file_as_bytes(dir+"/"+key+".height"))
                assert(heights.save_png(out+key+"-height.png")==OK)
                assert(heights.save_png(out+"../workshop/"+key+"-relief.png")==OK)
            full = Image.create_from_data(dims[0],dims[1],false,Image.FORMAT_RGBA8,FileAccess.get_file_as_bytes(dir+"/"+key+".journal"))
            full.convert(Image.FORMAT_RGB8)
            if key=="village_bellhollow":
                var overview := full.duplicate() as Image
                overview.resize(1152,1200,Image.INTERPOLATE_LANCZOS)
                assert(overview.save_png(dir+"/bellhollow-overview.png")==OK)
            full.resize(618,372,Image.INTERPOLATE_LANCZOS)
            assert(full.save_webp(out+key+"-map.webp",false)==OK)
        var cards := Image.create_from_data(2048,2048,false,Image.FORMAT_RGBA8,FileAccess.get_file_as_bytes(dir+"/uprights.rgba"))
        assert(cards.save_png(out+"uprights.png")==OK)
        assert(DirAccess.copy_absolute(dir+"/scenery.json",out+"scenery.json")==OK)
        var result := pack_town(dir,out)
        if result!=OK:
            push_error("Could not export Bellhollow: "+error_string(result))
            quit(1)
            return
        print("Finished three districts")
    else:
        push_error("Expected sources, pack or verify")
        quit(1)
        return
    quit()

# Decode the submitted files so a stale painting cannot pass with an updated
# mask. Compare pixels rather than encoder metadata. Never write in this mode.
func matches(image: Image, path: String, resized := false) -> bool:
    var submitted := Image.load_from_file(path)
    if submitted and submitted.get_size()==image.get_size():
        submitted.convert(image.get_format())
        var actual := submitted.get_data()
        var expected := image.get_data()
        if actual==expected: return true
        # The floating-point Lanczos filter can round a channel either way
        # at a half step on different platforms. Never relax native artwork.
        if resized:
            var peak := 0
            var changed := 0
            var at := 0
            for i in actual.size():
                var difference := absi(actual[i]-expected[i])
                if difference==0: continue
                changed += 1
                if difference>peak:
                    peak = difference
                    at = i/3
            print(path.get_file()," changed channels ",changed,", peak ",peak,
                " at ",Vector2i(at%image.get_width(),at/image.get_width()))
            if peak<=1: return true
    push_error("Stale district art at "+path+". Rebuild the district brush exports.")
    return false

func verify_art(dir: String, out: String) -> bool:
    var layouts: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://field/areas.json"))
    for key in layouts:
        if not layouts[key].has("size"): continue
        var size: Array = layouts[key].size
        if key=="village_bellhollow":
            var relief := Image.create_from_data(int(size[0]/4),int(size[1]/4),false,Image.FORMAT_L8,
                FileAccess.get_file_as_bytes(dir+"/"+key+".height"))
            if not matches(relief,out+key+"-height.png"): return false
            if not matches(relief,out+"../workshop/"+key+"-relief.png"): return false
        for journal in [false,true]:
            var file := dir+"/"+str(key)+(".journal" if journal else ".rgba")
            var bytes := FileAccess.get_file_as_bytes(file)
            if bytes.size()!=size[0]*size[1]*4:
                push_error("Missing or incomplete brush output "+file)
                return false
            var img := Image.create_from_data(size[0],size[1],false,Image.FORMAT_RGBA8,bytes)
            img.convert(Image.FORMAT_RGB8)
            if journal: img.resize(618,372,Image.INTERPOLATE_LANCZOS)
            if not matches(img,out+key+("-map.webp" if journal else ".webp"),journal): return false
    var cards := Image.create_from_data(2048,2048,false,Image.FORMAT_RGBA8,FileAccess.get_file_as_bytes(dir+"/uprights.rgba"))
    return matches(cards,out+"uprights.png")


func save_pixels(dir: String, key: String, source: Image, sizes: Dictionary) -> void:
    source.convert(Image.FORMAT_RGBA8)
    sizes[key]=[source.get_width(),source.get_height()]
    var f := FileAccess.open(dir+"/"+key+".asset",FileAccess.WRITE)
    f.store_buffer(source.get_data())

# Keep each model editable in Blender. The glTF stores placements of
# 16 shared meshes with a single palette atlas, in right-handed Y-up space.
func pack_town(dir: String, out: String) -> Error:
    var plan = JSON.parse_string(FileAccess.get_file_as_string(dir+"/timber.json"))
    var pixels := Image.create_from_data(1024,1024,false,Image.FORMAT_RGBA8,FileAccess.get_file_as_bytes(dir+"/timber.rgba"))
    var paint := StandardMaterial3D.new()
    paint.albedo_texture = ImageTexture.create_from_image(pixels)
    paint.albedo_texture.resource_name = "Joinery"
    paint.vertex_color_use_as_albedo = true
    paint.cull_mode = BaseMaterial3D.CULL_DISABLED
    paint.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
    paint.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA_SCISSOR
    paint.alpha_scissor_threshold = .5
    paint.roughness = 1.
    var kit := {}
    for key in plan.meshes:
        var data: Dictionary = plan.meshes[key]
        var st := SurfaceTool.new()
        st.begin(Mesh.PRIMITIVE_TRIANGLES)
        st.set_smooth_group(-1)
        for i in data.indices:
            var n := int(i)
            var shade: float = data.value[n]
            st.set_color(Color(shade,shade,shade))
            st.set_uv(Vector2(data.uv[2*n],data.uv[2*n+1]))
            st.add_vertex(Vector3(data.vertices[3*n],data.vertices[3*n+1],data.vertices[3*n+2]))
        st.generate_normals()
        st.index()
        var mesh := st.commit()
        mesh.resource_name = key
        mesh.surface_set_material(0,paint)
        kit[key] = mesh
    var town := Node3D.new()
    town.name = "Bellhollow"
    for item in plan.buildings:
        var house := MeshInstance3D.new()
        house.name = item[0]+"_"+str(int(item[1]))
        house.mesh = kit[item[0]]
        house.position = Vector3(item[1],0,item[2]/.64)
        house.scale = Vector3.ONE*item[3]
        town.add_child(house)
        house.owner = town
    var doc := GLTFDocument.new()
    var state := GLTFState.new()
    var result := doc.append_from_scene(town,state)
    if result==OK:
        # The scene exporter expands repeated meshes. Restore instancing
        # using the original ArrayMesh names, before writing accessors.
        var expanded := state.get_meshes()
        var unique: Array[GLTFMesh] = []
        var indices := {}
        for node in state.get_nodes():
            if node.mesh<0: continue
            var item := expanded[node.mesh]
            var key := item.mesh.resource_name
            if not indices.has(key):
                indices[key] = unique.size()
                unique.append(item)
            node.mesh = indices[key]
        state.set_meshes(unique)
        result = doc.write_to_filesystem(state,out+"bellhollow.glb")
    town.free()
    return result
