extends SceneTree
## Offline height survey. One sample covers four field pixels. Use the same
## 360 by 240 plan coordinates as areas.json and sample at texel centres.
const OUTPUT := "res://field/workshop/forest_path-relief.png"
const SIZE := Vector2i(270,180)

static func bluff(x: float,y: float) -> float:
    # The old wagon bend crosses the contour at the west end of the
    # outcrop. The lower path follows the foot of the exposed roots.
    var rim := 77.+5.*sin((x-175.)*.029)+2.*cos((x-165.)*.085)
    var rock := smoothstep(157.,202.,x)*(1.-smoothstep(275.,316.,x))
    return 20.*rock*(1.-smoothstep(rim-6.,rim+10.,y))

static func height(x: float,y: float) -> float:
    var z := 23.+.285*(232.-y)+.056*x
    # The verge rises to the alder shelf, then falls away below the yew.
    z += 13.*exp(-Vector2((x-87.)/56.,(y-73.)/38.).length_squared())
    z -= 12.*smoothstep(216.,308.,x)*smoothstep(92.,145.,y)
    z += 3.*sin(.036*x+.014*y)+2.*cos(.047*y-.018*x)
    z += bluff(x,y)
    # Reinforced outer edge of the lower switchback and the cart cut.
    z -= 10.*smoothstep(124.,137.,x)*(1.-smoothstep(146.,169.,x))*smoothstep(127.,146.,y)
    z += 15.*(1.-smoothstep(87.,114.,x))*(1.-smoothstep(123.,158.,y))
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
