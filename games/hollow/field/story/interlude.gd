extends Node2D
## Title and travel stills share a native-resolution canvas above the field.
const ART := preload("res://field/story/memory.png")
const FACES := preload("res://field/residents/dialogue.png")
const TITLE := preload("res://field/type/Almendra-Bold.ttf")
const BODY := preload("res://field/type/CrimsonText-SemiBold.ttf")
const GOLD := Color("ffd58a")
const PAPER := Color("fff1cc")
const NIGHT := Color("10172c")
static var prologue: Array = JSON.parse_string(FileAccess.get_file_as_string("res://field/story/prologue.json"))
const SKIP := Rect2(10,8,88,44)
var page := -1
const TILES := {"raid":0,"drop":2,"enter_hollow":3}
const HEADINGS := {"raid":"The orchard raid","drop":"The broken chain","enter_hollow":"Into the Hollow"}
var scene := ""
var selected := 0
var tile := 0
var line := ""
var age := 0.
signal picked(role: int)
signal closed
signal continued
var summary := {}
var warning := ""
var hero := 0

func opening(detail := {}, role := 0, issue := "") -> void:
    summary = detail
    warning = issue
    hero = role
    display("title",int(not summary.is_empty()))

func in_menu() -> bool:
    return scene in ["title","choose","replace"]

static func opening_page(beat: String) -> int:
    for i in prologue.size():
        if prologue[i].id==beat: return i
    return -1

func option(i: int) -> Rect2:
    var mid := (get_viewport_rect().size*.5).round()
    return Rect2(mid+Vector2(-224+232*i,66),Vector2(216,64))

func back() -> void:
    if scene in ["choose","replace"]: opening(summary,hero,warning)

func decide() -> void:
    if scene=="title":
        if selected==1:
            if summary.is_empty(): return
            scene = ""
            hide()
            continued.emit()
        elif not summary.is_empty() or warning!="": display("replace",0)
        else: display("choose",0)
    elif scene=="replace":
        if selected==0: back()
        else: display("choose",0)
    else:
        finish()

func display(beat: String, role: int, words := "") -> void:
    scene = beat
    page = opening_page(beat)
    selected = role
    tile = role if beat=="raid" else TILES.get(beat,3)
    line = prologue[page].text if page>=0 else words
    age = 0.
    show()
    queue_redraw()

func finish() -> void:
    var picking := scene=="choose"
    page = -1
    scene = ""
    hide()
    if picking: picked.emit(selected)
    else: closed.emit()

func card(i: int) -> Rect2:
    var p := (get_viewport_rect().size*.5).round()
    return Rect2(p+Vector2(i*202-191,-78),Vector2(180,191))

func handle(event: InputEvent) -> void:
    if scene=="": return
    var advance := false
    var change := false
    var cancel := false
    if event is InputEventKey and event.pressed and not event.echo:
        change = event.keycode in [KEY_LEFT,KEY_A,KEY_RIGHT,KEY_D,KEY_UP,KEY_DOWN,KEY_TAB]
        advance = event.keycode in [KEY_ENTER,KEY_SPACE,KEY_E]
        cancel = event.keycode==KEY_ESCAPE
    elif event is InputEventJoypadButton and event.pressed:
        change = event.button_index in [JOY_BUTTON_DPAD_LEFT,JOY_BUTTON_DPAD_RIGHT,JOY_BUTTON_DPAD_UP,JOY_BUTTON_DPAD_DOWN]
        advance = event.button_index==JOY_BUTTON_A
        cancel = event.button_index==JOY_BUTTON_B
    elif event is InputEventScreenTouch or event is InputEventMouseButton:
        if not event.pressed or event.device==InputEvent.DEVICE_ID_EMULATION: return
        if event is InputEventMouseButton and event.button_index!=MOUSE_BUTTON_LEFT: return
        advance = not in_menu()
        if page>=0 and SKIP.has_point(event.position): cancel = true
        if in_menu():
            cancel = scene=="choose" and Rect2(8,8,85,45).has_point(event.position)
            for i in 2:
                var rect := card(i) if scene=="choose" else option(i)
                if rect.has_point(event.position) and (scene!="title" or i==0 or not summary.is_empty()):
                    selected = i
                    advance = true
    if in_menu():
        if cancel: back()
        elif advance: decide()
        elif change and (scene!="title" or not summary.is_empty()): selected = 1-selected
    elif (advance or cancel) and age>.28:
        if page>=0 and not cancel and page+1<prologue.size():
            display(prologue[page+1].id,selected)
        else:
            finish()
    queue_redraw()

func picture(rect: Rect2) -> void:
    var cell := ART.get_size()*.5
    var src := Rect2(Vector2(tile%2,tile/2)*cell,cell).grow(-4.)
    draw_texture_rect_region(ART,rect,src)

func title(p: Vector2, words: String, px: int, ink: Color, font: Font = TITLE) -> void:
    draw_string(font,p-Vector2(300,0),words,HORIZONTAL_ALIGNMENT_CENTER,600,px,ink)

func diamond(p: Vector2, w: float, color: Color) -> void:
    draw_colored_polygon(PackedVector2Array([p+Vector2.UP*w,p+Vector2.RIGHT*w,p+Vector2.DOWN*w,p+Vector2.LEFT*w]),color)

func menu(size: Vector2, mid: Vector2) -> void:
    # Keep the oak in the middle of widescreen and tablet displays.
    var view := Vector2(16,9)*maxf(size.x/16.,size.y/9.)
    picture(Rect2(mid-view*.5,view))
    for i in 36:
        var alpha := .83*pow(1.-i/36.,1.25)
        draw_rect(Rect2(0,4*i,size.x,4),Color(.015,.055,.13,alpha))
        draw_rect(Rect2(0,size.y-5*(i+1),size.x,5),Color(.012,.05,.12,alpha))
    title(Vector2(mid.x,29),"L O O P B O U N D",16,NIGHT)
    title(Vector2(mid.x,28),"L O O P B O U N D",16,GOLD)
    for side in [-1,1]:
        var pin := Vector2(mid.x+side*81,22)
        draw_line(pin,pin+Vector2(side*51,0),GOLD)
        diamond(pin,3,GOLD)
    var crest := Vector2(mid.x,84)
    for dir in [Vector2(-2,1),Vector2(2,1),Vector2(0,-2),Vector2(0,4)]:
        title(crest+dir,"The Hollow",59,NIGHT)
    title(crest,"The Hollow",59,PAPER)
    var replacing := scene=="replace"
    if replacing:
        draw_rect(Rect2(mid-Vector2(224,16),Vector2(448,69)),Color("091728f5"))
        draw_rect(Rect2(mid-Vector2(224,16),Vector2(448,69)),GOLD,false)
        title(mid+Vector2(0,11),"Replace your autosave?",22,GOLD)
        var target: String = "the existing save" if summary.is_empty() else summary.name+"’s journey"
        title(mid+Vector2(0,36),"Choosing a new hero will replace "+target+".",16,PAPER,BODY)
    for i in 2:
        var rect := option(i)
        var selected_here := i==selected
        var disabled := not replacing and i==1 and summary.is_empty()
        var ink := GOLD if selected_here else (Color("94a6a6") if disabled else PAPER)
        draw_rect(rect.grow(3),Color("091628ed"))
        draw_rect(rect,Color("143c43f5") if selected_here else Color("0c1c2cec"))
        draw_rect(rect,ink,false,1)
        if selected_here:
            draw_rect(rect.grow(-3),Color("bb9959"),false,1)
            for side in [-1,1]:
                var pin := rect.get_center()+Vector2(side*107,0)
                diamond(pin,7,NIGHT)
                diamond(pin,5,GOLD)
                diamond(pin,3,Color("37dfa1"))
        var label: String = (["Keep save","Start over"] if replacing else ["New Game","Continue"])[i]
        var pos := rect.get_center()
        if i==0 or replacing:
            title(pos+Vector2(0,8),label,25,ink)
        elif disabled:
            title(pos+Vector2(0,1),label,22,ink)
            title(pos+Vector2(0,19),"No autosave",14,ink,BODY)
        else:
            var face := Rect2(rect.position+Vector2(10,9),Vector2(46,46))
            draw_texture_rect_region(FACES,face,Rect2(hero*148,0,148,148))
            draw_rect(face,ink,false)
            title(pos+Vector2(23,-3),label,23,ink)
            title(pos+Vector2(23,17),summary.name+"   ·   "+summary.loop,15,PAPER,BODY)
    var hint := "Tap to choose" if DisplayServer.is_touchscreen_available() else "←  →   Select       E   Confirm"
    if not replacing and not summary.is_empty(): hint = summary.place
    if warning!="" and not replacing: hint = warning
    title(mid+Vector2(0,158),hint,16,PAPER,BODY)

func selection(size: Vector2, mid: Vector2) -> void:
    var view := Vector2(size.x,maxf(size.y,size.x*9./16.))
    picture(Rect2(mid-view*.5,view))
    draw_rect(Rect2(Vector2.ZERO,size),Color("071323aa"))
    draw_rect(Rect2(12,12,73,34),NIGHT)
    draw_rect(Rect2(12,12,73,34),GOLD,false)
    title(Vector2(48,35),"‹ Back",17,GOLD,BODY)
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

func narration(size: Vector2, mid: Vector2) -> void:
    # Leave the two friends in view between the letterbox and subtitles.
    for i in 20:
        draw_rect(Rect2(0,4*i,size.x,4),Color(.02,.05,.10,.78*(1.-i/20.)))
    draw_rect(SKIP.grow(-5),Color("0c1c2ce6"))
    draw_rect(SKIP.grow(-5),GOLD,false)
    title(SKIP.get_center()+Vector2(0,6),"Skip",18,GOLD,BODY)
    var top := size.y-108
    draw_rect(Rect2(0,top,size.x,108),Color("091728f5"))
    draw_line(Vector2(0,top),Vector2(size.x,top),Color("bb9959"))
    for side in [-1,1]:
        var end := Vector2(mid.x+side*63,top+18)
        draw_line(end,end+Vector2(side*64,0),Color("bb9959"))
        diamond(end,3,GOLD)
    title(Vector2(mid.x,top+24),"Orchard Row",18,GOLD)
    draw_multiline_string(BODY,Vector2(mid.x-286,top+49),line,HORIZONTAL_ALIGNMENT_CENTER,572,20,2,PAPER)
    for i in prologue.size():
        diamond(Vector2(mid.x+(i-(prologue.size()-1)*.5)*17,size.y-15),5 if page==i else 3,GOLD if page==i else Color("8a9392"))
    var prompt := "Continue" if page+1<prologue.size() else "Begin"
    title(Vector2(mid.x+247,size.y-10),prompt+"  ›",16,GOLD,BODY)
    if age<.22:
        draw_rect(Rect2(Vector2.ZERO,size),Color(NIGHT,(1.-age/.22)*(.95 if page==0 else .28)))

func _draw() -> void:
    if scene=="": return
    var size := get_viewport_rect().size
    var p := (size*.5).round()
    if page>=0:
        narration(size,p)
        return
    if scene in ["title","replace"]:
        menu(size,p)
        return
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
