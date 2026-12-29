extends SceneTree
## Cut out Cold Spring in the exported floor and bake its particle mask. No changes to collision or height.
## Local coordinates start at (2900,780) on the source painting.
const FLOOR := "res://field/ground.png"
const ORIGIN := Vector2i(2900,780)
const OUT := "res://field/water/spring.png"
const POOL := [
    39,215, 58,206, 117,191, 135,182, 137,177, 155,174, 161,170, 183,173,
    197,170, 210,172, 222,167, 260,166, 268,177, 275,184, 290,189, 292,196,
    299,200, 298,211, 313,219, 316,225, 315,243, 312,256, 312,267, 303,276,
    290,283, 282,294, 289,301, 265,310, 237,321, 216,320, 178,311, 151,297,
    146,277, 120,273, 104,282, 71,275, 65,257, 51,243, 40,238, 42,229]
const ROCKS := [
    [54,203,65,194,75,183,93,181,111,190,120,204,110,214,76,215,60,211],
    [123,196,130,187,141,187,149,197,133,202],
    [277,217,282,207,291,202,304,203,315,214,313,222,289,221],
    [261,250,275,240,283,235,295,237,307,248,301,254,268,254],
    [72,271,80,260,95,256,110,262,115,271,99,276,78,274],
    [222,283,238,273,248,274,256,284,242,289,225,287],
    [240,298,246,290,257,287,266,292,269,300,249,302]]
const FALL := [224,176,225,120,230,88,235,76,246,70,266,73,263,100,261,179]
const RUN := [238,75,244,65,260,61,283,63,271,71,265,80]
# Inlet recedes into the shadow behind the upper sill.
const FEED := [264,51, 268,44, 275,40, 277,36, 290,36, 296,34, 294,40, 289,46, 285,54]
const UPPER := [260,66,262,51,271,46,288,45,285,67]

func stamp(image: Image,points: Array,ink: Color) -> void:
    var poly := PackedVector2Array()
    for i in range(0,points.size(),2):
        poly.append(Vector2(points[i],points[i+1]))
    for y in image.get_height():
        for x in image.get_width():
            if Geometry2D.is_point_in_polygon(Vector2(x+.5,y+.5),poly):
                image.set_pixel(x,y,ink)

func _initialize() -> void:
    # R is the pool, G the main curtain, B the two higher shelves.
    var layer := Image.create(360,340,false,Image.FORMAT_RGB8)
    layer.fill(Color.BLACK)
    stamp(layer,POOL,Color.RED)
    for rock in ROCKS: stamp(layer,rock,Color.BLACK)
    stamp(layer,FALL,Color.GREEN)
    stamp(layer,RUN,Color.BLUE)
    stamp(layer,UPPER,Color.BLUE)
    stamp(layer,FEED,Color.BLUE)
    var mask := layer.duplicate() as Image
    # Feather only the outer edge. Join the ribbons at their full strength.
    for y in range(1,339):
        for x in range(1,359):
            var ink := layer.get_pixel(x,y)
            if ink==Color.BLACK: continue
            var weight := 1.
            for d in [1,2,4,6]:
                if layer.get_pixel(x+d,y)==Color.BLACK or layer.get_pixel(x-d,y)==Color.BLACK \
                        or layer.get_pixel(x,y-d)==Color.BLACK or layer.get_pixel(x,y+d)==Color.BLACK:
                    weight=d/7.
                    break
            mask.set_pixel(x,y,ink*weight)
    # Never cut the Aseprite source. If the shoreline recedes we need a
    # fresh composite to recover those dry pixels from the original layers.
    var floor_image := Image.new()
    var loaded := floor_image.load_png_from_buffer(FileAccess.get_file_as_bytes(FLOOR))
    if loaded!=OK or floor_image.get_size()!=Vector2i(3840,2304):
        push_error("Export the Hollow floor first.")
        quit(1)
        return
    floor_image.convert(Image.FORMAT_RGBA8)
    for y in mask.get_height():
        for x in mask.get_width():
            var p := ORIGIN+Vector2i(x,y)
            if mask.get_pixel(x,y)!=Color.BLACK:
                floor_image.set_pixelv(p,Color(0,0,0,0))
            elif floor_image.get_pixelv(p).a==0.:
                push_error("The new shore exposes an old cut. Export the floor from Hollow.aseprite first.")
                quit(1)
                return
    var result := floor_image.save_png(FLOOR)
    if result==OK: result = mask.save_png(OUT)
    quit(result)
