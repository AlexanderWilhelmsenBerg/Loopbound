extends Node2D
## This layer stays outside the lighting and camera transforms.
signal action
const Route := preload("res://field/route.gd")
const INK := Color("102235ec")
const GOLD := Color("ffdd94")
const PAPER := Color("fff4d8")
const MINT := Color("91dbbf")
var route: Route
var journal := false
var message := ""
var timeout := 0.0
var touch := false
var stick := Vector2.ZERO
var finger := -1
var origin := Vector2.ZERO

func toggle_journal() -> void:
    journal = not journal
    stick = Vector2.ZERO
    finger = -1

func pointer(event: InputEvent) -> void:
    var size := get_viewport_rect().size
    var pos: Vector2 = event.position
    if event is InputEventScreenDrag or event is InputEventMouseMotion:
        if finger>=0 and (event is InputEventMouseMotion and finger==99 or event is InputEventScreenDrag and finger==event.index):
            stick = ((pos-origin)/36.).limit_length()
        return
    if event is InputEventMouseButton and event.button_index != MOUSE_BUTTON_LEFT:
        return
    if event is InputEventMouseButton and event.device == InputEvent.DEVICE_ID_EMULATION:
        return
    var id: int = 99 if event is InputEventMouseButton else event.index
    if not event.pressed:
        if id == finger:
            finger = -1
            stick = Vector2.ZERO
    elif journal or (pos.x>size.x-64 and pos.y<61):
        toggle_journal()
    elif pos.distance_to(size-Vector2(48,50))<40 or (pos.y>size.y-50 and absf(pos.x-size.x/2)<118):
        action.emit()
    elif pos.x<size.x*.56 and pos.y>60 and finger<0:
        finger = id
        origin = pos
        stick = Vector2.ZERO

func box(r: Rect2) -> void:
    draw_rect(r.grow(2),Color("11172ac7"))
    draw_rect(r.grow(1),Color("c99e62"))
    draw_rect(r,INK)
    draw_rect(r.grow(-2),Color("33525d"),false,1)
    for p in [r.position, r.end, Vector2(r.end.x,r.position.y),Vector2(r.position.x,r.end.y)]:
        draw_rect(Rect2(p-Vector2.ONE,Vector2(3,3)),GOLD)

func text_at(pos: Vector2, msg: String, color := PAPER, font_size := 13) -> void:
    draw_string(ThemeDB.fallback_font,pos.round(),msg,HORIZONTAL_ALIGNMENT_LEFT,-1,font_size,color)

func centered(pos: Vector2, msg: String, color := PAPER, font_size := 13) -> void:
    var width := ThemeDB.fallback_font.get_string_size(msg,HORIZONTAL_ALIGNMENT_LEFT,-1,font_size).x
    text_at(pos-Vector2(width/2,0),msg,color,font_size)

func location() -> String:
    var p := route.point
    if p.y < Route.COURT_EDGE: return "Lost Court"
    if p.x < 670: return "Western Watch"
    if p.x < 1190: return "Rope Bridge"
    if p.y < 1030 and p.x < 1800: return "Thorn Wall"
    if p.x > 2900 and p.y < 1340: return "Cold Spring"
    if route.upper: return "High Crossing"
    if p.x > 2240 and p.x < 2490 and p.y>1830: return "South Crossing"
    if p.x > 2250 and p.x < 2700: return "Riverbank"
    if p.distance_to(Vector2(1930,1264))<214: return "Hollow Oak"
    if p.y > 1975: return "South Ridge"
    if p.distance_to(Route.SPAWN)<253: return "Ember Camp"
    return "The Hollow"

func circle(p: Vector2, r: float, color: Color) -> void:
    draw_circle(p,r+2,Color("14182ccc"))
    draw_circle(p,r+1,GOLD)
    draw_circle(p,r,color)

# Display samples only. No simulation resource changes or costs in this prototype.
const METERS := [
    ["HP",6,Color("e55259"),Color("ffae87"),["0110110","1111111","1111111","1111111","0111110","0011100","0001000"]],
    ["MP",4,Color("5499ef"),Color("9de9ff"),["0001000","0011100","0111110","0111110","1111111","0111110","0011100"]],
    ["Stamina",10,Color("51bf91"),Color("bef386"),["0001111","0011110","0111100","1111110","0001100","0011000","0110000"]]
]

func draw_status() -> void:
    box(Rect2(12,12,174,83))
    text_at(Vector2(22,29),location(),GOLD,14)
    text_at(Vector2(22,43),"Tracking %d/2    Water %d" % [route.tracking(),2 if "spring" in route.discoveries else 0],PAPER,10)
    draw_rect(Rect2(21,48,156,1),Color("527278"))
    for i in METERS.size():
        var stat: Array = METERS[i]
        var y := 57+i*14
        var glyph: Array = stat[4]
        for row in glyph.size():
            for col in 7:
                if glyph[row][col]=="1":
                    draw_rect(Rect2(22+col,y-3+row,1,1),stat[3] if row<3 else stat[2])
        text_at(Vector2(34,y+4),stat[0],PAPER,10)
        draw_rect(Rect2(79,y-4,64,9),Color("091224"))
        draw_rect(Rect2(80,y-3,62,7),stat[2].darkened(.4))
        draw_rect(Rect2(80,y-3,62,5),stat[2])
        draw_rect(Rect2(80,y-3,62,1),stat[3])
        for x in [95,111,126]:
            draw_rect(Rect2(x,y-3,1,7),Color("0d183951"))
        centered(Vector2(162,y+4),"%d/%d" % [stat[1],stat[1]],PAPER,10)

func _draw() -> void:
    if route==null: return
    var size := get_viewport_rect().size
    var right := size.x
    var bottom := size.y
    var mid := size/2
    draw_status()
    var b := Vector2(right-31,31)
    circle(b,18,INK)
    for side in [-1,1]:
        var dx := 1 if side == 1 else -10
        draw_rect(Rect2(b+Vector2(dx,-7),Vector2(9,14)),PAPER,false,2)
        for y in [-3,1]:
            draw_rect(Rect2(b+Vector2(dx+2,y),Vector2(5,1)),GOLD)
    var site := route.near() if route.action.is_empty() else ""
    if journal:
        draw_rect(Rect2(Vector2.ZERO,size),Color("09182491"))
        box(Rect2(mid-Vector2(181,135),Vector2(362,270)))
        var corner := mid-Vector2(162,106)
        text_at(corner,"FIELD JOURNAL",GOLD,17)
        text_at(corner+Vector2(0,26),"Wren’s trail",MINT,14)
        draw_multiline_string(ThemeDB.fallback_font,corner+Vector2(0,46),route.objective(),HORIZONTAL_ALIGNMENT_LEFT,321,13,2,PAPER)
        var lines := ["Camp    ·    Search the pack beside the fire"]
        if "pack" in route.discoveries:
            lines[0]="Camp    ·    Wren’s sleeve and two trails"
            lines.append("West    ·    The sentry guards the gate" if "sentry" in route.discoveries else "West    ·    Heavy boots cross the rope bridge")
        if "spring" in route.discoveries:
            lines.append("East    ·    A bare footprint at Cold Spring")
        if "thorns" in route.discoveries:
            lines.append("Northwest    ·    The Lost Court beneath the vines")
        if "altar" in route.discoveries:
            lines.append("Court    ·    A blue ember stirred at the altar")
        if "chest" in route.discoveries:
            lines.append("Court    ·    Took a copper wrist guard from the chest")
        for i in lines.size():
            text_at(corner+Vector2(0,86+16*i),lines[i],PAPER,12)
        text_at(corner+Vector2(0,184),"Drag left to move. Push farther to run." if touch else "Move   WASD / arrows      Run   Shift      Examine   E",MINT,11)
        text_at(corner+Vector2(0,201),"Tap A to examine." if touch else "Still scenery   F       Journal   J",MINT,11)
        centered(mid+Vector2(0,121),"Tap to return" if touch else "Close   ·   Esc",GOLD,12)
        return
    if touch or finger>=0:
        var pad := origin if finger>=0 else Vector2(59,bottom-58)
        draw_circle(pad,36,Color("10213591"))
        draw_arc(pad,35,0,TAU,64,Color("ffebbaaf"),1.5)
        for i in 8:
            var axis := Vector2.UP.rotated(i*PI/4)
            var side := axis.orthogonal()*3
            var tip := pad+axis*31
            var base := pad+axis*26
            draw_colored_polygon(PackedVector2Array([base-side,tip,base+side]),Color("fff1c2bf"))
        draw_circle(pad+stick*22,14,Color("ffecb2bb"))
        circle(size-Vector2(48,50),25,INK)
        centered(size-Vector2(48,43),"A",PAPER if not site.is_empty() else MINT,19)
    if timeout>0:
        var x := minf(195,mid.x-97)
        box(Rect2(mid.x-x,bottom-68,x*2,56))
        draw_multiline_string(ThemeDB.fallback_font,Vector2(mid.x-x+10,bottom-50),message,HORIZONTAL_ALIGNMENT_LEFT,x*2-20,12,3,PAPER)
    elif not site.is_empty():
        var caption := ("A   " if touch else "E   ")+route.verb(site)
        var w := ceilf(ThemeDB.fallback_font.get_string_size(caption,HORIZONTAL_ALIGNMENT_LEFT,-1,13).x*.5)+13
        box(Rect2(mid.x-w,bottom-42,2*w,28))
        centered(Vector2(mid.x,bottom-23),caption,GOLD,13)
