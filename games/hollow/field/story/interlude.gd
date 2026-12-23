extends Node2D
## Title and travel stills share a native-resolution canvas above the field.
const ART := preload("res://field/story/memory.png")
const FACES := preload("res://field/residents/dialogue.png")
const TITLE := preload("res://field/type/Almendra-Bold.ttf")
const BODY := preload("res://field/type/CrimsonText-SemiBold.ttf")
const GOLD := Color("ffd58a")
const PAPER := Color("fff1cc")
const NIGHT := Color("10172c")
const TILES := {"raid":0,"drop":2,"enter_hollow":3}
const HEADINGS := {"raid":"The orchard raid","drop":"The broken chain","enter_hollow":"Into the Hollow"}
var scene := ""
var selected := 0
var tile := 0
var line := ""
var age := 0.
signal picked(role: int)
signal closed

func display(beat: String, role: int, words := "") -> void:
    scene = beat
    selected = role
    tile = role if beat=="raid" else TILES.get(beat,3)
    line = words
    age = 0.
    show()
    queue_redraw()

func finish() -> void:
    var picking := scene=="choose"
    scene = ""
    hide()
    if picking: picked.emit(selected)
    else: closed.emit()

func card(i: int) -> Rect2:
    var p := (get_viewport_rect().size*.5).round()
    return Rect2(p+Vector2(i*202-191,-78),Vector2(180,191))

func handle(event: InputEvent) -> void:
    if scene=="": return
    var pick := scene=="choose"
    var advance := false
    if event is InputEventKey and event.pressed and not event.echo:
        if pick and event.keycode in [KEY_LEFT,KEY_A,KEY_RIGHT,KEY_D,KEY_TAB]:
            selected = 1-selected
        advance = event.keycode in [KEY_ENTER,KEY_SPACE,KEY_E] or (not pick and event.keycode==KEY_ESCAPE)
    elif event is InputEventJoypadButton and event.pressed:
        if pick and event.button_index in [JOY_BUTTON_DPAD_LEFT,JOY_BUTTON_DPAD_RIGHT]:
            selected = 1-selected
        advance = event.button_index==JOY_BUTTON_A or (not pick and event.button_index==JOY_BUTTON_B)
    elif event is InputEventScreenTouch or event is InputEventMouseButton:
        if not event.pressed or event.device==InputEvent.DEVICE_ID_EMULATION: return
        if event is InputEventMouseButton and event.button_index!=MOUSE_BUTTON_LEFT: return
        advance = not pick
        if pick:
            for i in 2:
                if card(i).has_point(event.position):
                    selected = i
                    advance = true
    if advance and (pick or age>.28): finish()
    queue_redraw()

func picture(rect: Rect2) -> void:
    var cell := ART.get_size()*.5
    var src := Rect2(Vector2(tile%2,tile/2)*cell,cell).grow(-4.)
    draw_texture_rect_region(ART,rect,src)

func title(p: Vector2, words: String, px: int, ink: Color, font: Font = TITLE) -> void:
    draw_string(font,p-Vector2(300,0),words,HORIZONTAL_ALIGNMENT_CENTER,600,px,ink)

func diamond(p: Vector2, w: float, color: Color) -> void:
    draw_colored_polygon(PackedVector2Array([p+Vector2.UP*w,p+Vector2.RIGHT*w,p+Vector2.DOWN*w,p+Vector2.LEFT*w]),color)

func selection(size: Vector2, mid: Vector2) -> void:
    var view := Vector2(size.x,maxf(size.y,size.x*9./16.))
    picture(Rect2(mid-view*.5,view))
    draw_rect(Rect2(Vector2.ZERO,size),Color("071323aa"))
    title(mid-Vector2(0,126),"The Hollow",47,NIGHT)
    title(mid-Vector2(0,128),"The Hollow",47,PAPER)
    title(mid-Vector2(0,98),"Who will you play?",19,GOLD,BODY)
    for i in 2:
        var rect := card(i)
        var color := GOLD if selected==i else Color("93bdb4")
        var center := rect.get_center()
        draw_rect(rect.grow(4),Color("071328db"))
        draw_rect(rect.grow(2),color)
        draw_rect(rect,Color("193947") if selected==i else NIGHT)
        draw_rect(rect.grow(-4),color,false,1)
        var frame := Rect2(rect.position+Vector2(16,9),Vector2(148,148))
        draw_texture_rect_region(FACES,frame,Rect2(i*148,0,148,148))
        draw_rect(Rect2(rect.position+Vector2(5,151),Vector2(170,35)),NIGHT)
        draw_line(rect.position+Vector2(4,151),rect.position+Vector2(176,151),color,1)
        title(center+Vector2(0,82),["Kestrel","Wren"][i],23,color)
        for sign in [-1,1]:
            diamond(center+Vector2(sign*63,74),4,color)
        if i==selected:
            diamond(rect.position+Vector2(90,0),8,NIGHT)
            diamond(rect.position+Vector2(90,0),6,GOLD)
            diamond(rect.position+Vector2(90,0),3,Color("35dc9c"))
    title(mid+Vector2(0,149),"Tap a portrait to begin" if DisplayServer.is_touchscreen_available() else "Select a portrait     ·     ←  →     E to begin",16,PAPER,BODY)

func _draw() -> void:
    if scene=="": return
    var size := get_viewport_rect().size
    var p := (size*.5).round()
    if scene=="choose":
        selection(size,p)
        return
    draw_rect(Rect2(Vector2.ZERO,size),NIGHT)
    var art_size := Vector2(roundf(size.y*16./9.),size.y)
    var frame := Rect2(p-art_size*.5,art_size)
    picture(frame)
    var y := size.y-66
    draw_rect(Rect2(0,y,size.x,66),Color("0b1727f4"))
    draw_rect(Rect2(0,y,size.x,1),GOLD)
    title(Vector2(p.x,y+21),HEADINGS[scene],19,GOLD)
    draw_multiline_string(BODY,Vector2(p.x-274,y+39),line,HORIZONTAL_ALIGNMENT_CENTER,548,15,2,PAPER)
    diamond(Vector2(p.x+298,y+38+roundf(sin(age*4)*2)),6,GOLD)
    if age<.22:
        draw_rect(Rect2(Vector2.ZERO,size),Color(.03,.05,.12,1.-age/.22))
