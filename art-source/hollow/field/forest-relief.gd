extends SceneTree
## One height sample per four field pixels. Use the same 720 by 480
## coordinates as the survey, then resolve each sample at its centre.
const OUTPUT := "res://field/workshop/forest_path-relief.png"
const SIZE := Vector2i(540,360)

static func height(x: float,y: float) -> float:
    var z := 24.+.23*(406.-y)+.018*x
    z += 3.*sin(.027*x+.011*y)+2.5*cos(.036*y-.009*x)
    # The loaded wagon turns twice across the hill. Bring the upper shoulder
    # down to meet the verge where the cart has pulled off the road.
    var rim := 307.-.32*(x-244.)
    var shelf := smoothstep(216.,300.,x)*(1.-smoothstep(429.,496.,x))
    z += 26.*shelf*(1.-smoothstep(rim-8.,rim+16.,y))
    # The root ledge west of the upper bend overlooks the steel-grey outcrop.
    z += 18.*smoothstep(205.,262.,x)*(1.-smoothstep(308.,363.,x))*(1.-smoothstep(181.,227.,y))
    z += 11.*exp(-Vector2((x-136.)/70.,(y-82.)/65.).length_squared())
    # A rock spur breaks the wind in the glade. The far edge dips steeply
    # into a dry gorge beyond the yew. Both edges stay off the walking line.
    z -= 24.*smoothstep(540.,661.,x)*smoothstep(286.,352.,y)
    z += 9.*smoothstep(481.,578.,x)*(1.-smoothstep(100.,150.,y))
    return z

func _initialize() -> void:
    var map := Image.create(SIZE.x,SIZE.y,false,Image.FORMAT_L8)
    for y in SIZE.y:
        for x in SIZE.x:
            var z := height((x+.5)*4./3.,(y+.5)*4./3.)/255.
            map.set_pixel(x,y,Color(z,z,z))
    if "--check" in OS.get_cmdline_user_args():
        var shipped: Image = load(OUTPUT).get_image()
        shipped.convert(Image.FORMAT_L8)
        if shipped.get_size()!=SIZE or shipped.get_data()!=map.get_data():
            push_error("Rebuild the Forest Path height survey")
            quit(1)
            return
    elif map.save_png(OUTPUT)!=OK:
        quit(1)
        return
    print("Forest Path relief ",SIZE)
    quit()
