extends Node2D
## This layer stays outside the lighting and camera transforms.
signal action
signal written
signal passage(method: int)
var choosing := false
var method := 0
const UI := preload("res://field/practice/interface.gd")
const Route := preload("res://field/route.gd")
const INK := Color("102235ec")
const GOLD := Color("ffdd94")
const PAPER := Color("fff4d8")
const MINT := Color("91dbbf")
const TITLE := preload("res://field/type/Almendra-Bold.ttf")
var book := preload("res://field/journal.gd").new()
var route: Route
var journal := false
# Each portrait strip holds square cells. Pick the speaker from the
# encounter, never from the closest character after a discovery.
const FRIENDS := preload("res://field/places/friends.png")
const OUTLAWS := preload("res://field/places/outlaws.png")
const ENSEMBLE := preload("res://field/residents/dialogue.png")
const FACES := {
    "kestrel":[ENSEMBLE,0,"Kestrel"], "nell":[ENSEMBLE,2,"Nell"], "tavi":[ENSEMBLE,3,"Tavi"],
    "ada":[ENSEMBLE,4,"Ada"], "ivo":[ENSEMBLE,5,"Ivo"], "rue":[ENSEMBLE,6,"Rue"],
    "garran":[ENSEMBLE,7,"Garran"],
    "wren":[ENSEMBLE,1,"Wren"], "serah":[FRIENDS,1,"Serah Rook"], "maren":[FRIENDS,2,"Maren"],
    "captain":[OUTLAWS,0,"Bandit Captain"], "lookout_hand":[OUTLAWS,1,"Lookout"], "teamster":[OUTLAWS,2,"Teamster"]
}
const PROSE := preload("res://field/type/CrimsonText-SemiBold.ttf")
var speaker := ""
var topic := ""
var replies := []
var death_age := 0.
const Conversations := preload("res://field/dialogue/conversations.gd")
const Handcart := preload("res://field/handcart.gd")
var message := ""
var timeout := 0.0
var touch := false
var stick := Vector2.ZERO
var finger := -1
var origin := Vector2.ZERO

var save_failed := false

func _ready() -> void:
    add_child(book)
    book.hide()
    book.closed.connect(toggle_journal)

func converse(scene: String, subject := "") -> void:
    replies = Conversations.lines(route.journey,scene)
    topic = subject
    next_reply()

func return_to_oak() -> void:
    var j := route.journey
    topic = "The Hollow"
    replies = Conversations.lines(j,Conversations.waking(j))
    if j.learning.loops==1:
        replies = Conversations.lines(j,"first_return")+replies
    next_reply()

func discuss(lines: Array, note: String, site: String) -> bool:
    if lines.is_empty() or note.is_empty(): return false
    replies = lines
    # Keep instructions and narrated results intact on a separate page.
    # A free conversation already supplied the first line as its result.
    if not site.begins_with(Route.Teachers.PREFIX):
        replies.append([site,note,""])
    next_reply()
    return true

func next_reply() -> void:
    if replies.is_empty():
        timeout = 0.
        return
    var line: Array = replies.pop_front()
    speaker = line[0]
    message = line[1]
    if line.size()>2: topic = line[2]
    timeout = 6. if topic!="" else 4.5
    queue_redraw()

func tick_message(dt: float) -> void:
    if timeout<=0.: return
    timeout = maxf(0.,timeout-dt)
    if timeout==0. and not replies.is_empty(): next_reply()

func advancing(site: String) -> bool:
    if speaker in Route.Teachers.book.people and site.trim_prefix(Route.Teachers.PREFIX)==speaker:
        return timeout>0. and not replies.is_empty()
    return timeout>0. and not replies.is_empty() and (site=="" or topic=="The Hollow" or (topic=="Copper Bell" and site=="ada"))

func handle_book(event: InputEvent) -> bool:
    return book.input(event)

func confirm() -> void:
    book.confirm()

func toggle_journal() -> void:
    if route.duel or not route.journey.day.ending.is_empty(): return
    journal = not journal
    book.visible = journal
    if journal:
        book.open(route,touch)
    elif book.tab==1:
        timeout = 0
    elif book.tab!=4 and book.trial.is_empty() and route.action.is_empty():
        written.emit()
    queue_redraw()
    stick = Vector2.ZERO
    finger = -1

func offer_pass() -> void:
    method = 0
    choosing = true
    stick = Vector2.ZERO
    finger = -1
    timeout = 0
    queue_redraw()

func method_box(i: int) -> Rect2:
    var size := get_viewport_rect().size
    return Rect2(roundf(size.x/2)-264+i*134,size.y-71,126,41)

func choose_pass(i: int) -> void:
    method = i
    if methods()[i]=="" or (route.near()=="pass" and i==1 and not route.can_cast()):
        queue_redraw()
        return
    choosing = false
    if i!=3: passage.emit(i)
    queue_redraw()

func cycle_method(direction: int) -> void:
    var choices := methods()
    for i in choices.size():
        method = posmod(method+direction,choices.size())
        if choices[method]!="": return

func pass_input(event: InputEvent) -> void:
    if event is InputEventKey and event.pressed and not event.echo:
        match event.keycode:
            KEY_LEFT, KEY_A, KEY_UP, KEY_W: cycle_method(-1)
            KEY_RIGHT, KEY_D, KEY_DOWN, KEY_S: cycle_method(1)
            KEY_E, KEY_ENTER, KEY_SPACE: choose_pass(method)
            KEY_ESCAPE, KEY_J, KEY_M: choose_pass(3)
    elif event is InputEventJoypadButton and event.pressed:
        match event.button_index:
            JOY_BUTTON_DPAD_LEFT, JOY_BUTTON_DPAD_UP: cycle_method(-1)
            JOY_BUTTON_DPAD_RIGHT, JOY_BUTTON_DPAD_DOWN: cycle_method(1)
            JOY_BUTTON_A: choose_pass(method)
            JOY_BUTTON_B: choose_pass(3)
    elif event is InputEventScreenTouch or event is InputEventMouseButton:
        if event is InputEventMouseButton and event.button_index!=MOUSE_BUTTON_LEFT: return
        if event.pressed and event.device!=InputEvent.DEVICE_ID_EMULATION:
            for i in 4:
                if method_box(i).grow(4).has_point(event.position):
                    choose_pass(i)
                    break
    queue_redraw()

func methods() -> Array:
    match route.near():
        "pass": return route.pass_step().crossing.methods+["Back"]
        "boar": return ["Fight","","","Back"]
        "pack": return ["Sword drill","Read clue","Tracking" if route.tracking()>0 else "","Back"]
        _:
            var taste := "+2 HP" if route.journey.learning.fungi==4 else "−2 HP"
            var day := route.journey.day
            return ["Inspect   %d min"%day.price("inspect"),"Ink test   %d min"%day.price("ink"),"Taste  "+taste,"Back"]

func draw_pass(size: Vector2) -> void:
    var site := route.near()
    var skill := route.journey.learning
    var labels := methods()
    box(Rect2(size.x/2-274,size.y-112,548,106))
    var taste := route.journey.day.price("taste")
    var words := "Observe both caps. Tasting takes %d min and can end the loop."%taste
    if skill.fungi==4: words = "I know which cap to eat. Taste once per patch for 2 HP in %d min."%taste
    elif site.ends_with("_caps") and route.journey.practice_left("fungi")==0:
        words = "More learning next loop. Tasting takes %d min and can still kill me."%taste
    if site=="pass":
        var price := Route.Duel.gate_price(Route.Duel.gate_span(skill.gate_form()))
        var crossing := route.price(site)
        words = "Cast for %d min. Slip past while he shields his eyes."%crossing
        if method==0: words="Wait for the creak. Move past him quietly or fight if caught.   ·   %d min"%crossing
        if method==2:
            words = "No retreat. Win his weak bow. Each cut costs %d min plus fight time."%price
            if skill.gate_form()<6: words = "Likely fatal. No retreat.   ·   Familiarity %d/100   ·   %d min per cut"%[skill.familiarity(),price]
            elif "slash" in skill.memory: words = "No retreat. Win his bow.   ·   Cut %d min   ·   Power Slash 2 min"%price
        if method==1 and not route.can_cast(): words = route.pass_step().crossing.hint
    elif site=="boar":
        words = "The boar will charge. Fight automatically until victory or defeat."
    elif site=="pack":
        words = "Practise at camp. Ask Toren at the market about animal tracks."
    if method==3: words = "Return to the Hollow."
    centered(Vector2(size.x/2,size.y-88),words,PAPER,12)
    for i in 4:
        var rect := method_box(i)
        var label: String = labels[i]
        if label.is_empty(): continue
        if site=="pass" and i==1 and not route.can_cast(): label += " (locked)"
        var color := GOLD if method==i else MINT
        draw_rect(rect,Color("35555c") if method==i else Color("162938"))
        draw_rect(rect,color,false,2 if method==i else 1)
        draw_string(TITLE,rect.position+Vector2(0,26),label,HORIZONTAL_ALIGNMENT_CENTER,126,14 if label.length()>15 else 16,color)
    if not touch:
        centered(Vector2(size.x/2,size.y-12),"←  →   Choose      E   Confirm      Esc   Leave",MINT,11)

func steps_button() -> Rect2:
    return Rect2(get_viewport_rect().size-Vector2(134,156),Vector2(116,49))

func steps_input(event: InputEvent) -> bool:
    if event is InputEventKey: return event.pressed and not event.echo and event.keycode==KEY_C
    if event is InputEventJoypadButton: return event.pressed and event.button_index==JOY_BUTTON_X
    if event is InputEventScreenTouch or event is InputEventMouseButton:
        if event is InputEventMouseButton and event.button_index!=MOUSE_BUTTON_LEFT: return false
        return event.pressed and event.device!=InputEvent.DEVICE_ID_EMULATION and steps_button().has_point(event.position)
    return false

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
    elif timeout>0. and not replies.is_empty() and pos.y>=size.y-98 and absf(pos.x-size.x/2)<minf(221,size.x/2-103):
        next_reply()
    elif pos.distance_to(size-Vector2(48,50))<40 or (pos.y>size.y-50 and absf(pos.x-size.x/2)<118):
        action.emit()
    elif pos.x<size.x*.56 and pos.y>60 and finger<0:
        finger = id
        # Pressing the visible ring gives a direction immediately. Outside
        # the pad, retain the floating stick for a thumb anywhere on the left.
        var pad := Vector2(59,size.y-58)
        origin = pad if touch and pos.distance_to(pad)<=44. else pos
        stick = ((pos-origin)/36.).limit_length()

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
    if Route.Trail.ENTRY in route.journey.facts:
        return Route.Trail.name_of(route.journey.facts[Route.Trail.ENTRY].map)
    if Route.East.ENTRY in route.journey.facts:
        return Route.East.wards[route.journey.facts[Route.East.ENTRY].ward].name
    if route.journey.area==Route.Journey.Vale.ID:
        var j := route.journey
        for key in j.Vale.plan.mouths:
            if j.Vale.accessible(j,key) and route.point.distance_to(j.Vale.gate(key))<90:
                return j.areas[j.Vale.field(key)].name
    if not route.in_hollow(): return route.journey.district(route.point)
    var p := route.point
    var clearing := route.clearings.place(route.journey,p)
    if not clearing.is_empty(): return clearing
    if Route.in_court(p): return "Lost Court"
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

# MP becomes visible when the witch teaches Magic Sense.
const METERS := [
    ["HP",6,Color("e55259"),Color("ffae87"),["0110110","1111111","1111111","1111111","0111110","0011100","0001000"]],
    ["MP",0,Color("5499ef"),Color("9de9ff"),["0001000","0011100","0111110","0111110","1111111","0111110","0011100"]],
    ["Stamina",10,Color("51bf91"),Color("bef386"),["0001111","0011110","0111100","1111110","0001100","0011000","0110000"]]
]

func draw_status() -> void:
    var mp := route.journey.learning.mana()
    box(Rect2(12,12,174,83 if mp>0 else 69))
    draw_string(TITLE,Vector2(22,30),location(),HORIZONTAL_ALIGNMENT_LEFT,154,18,GOLD)
    var learn := route.journey.learning
    text_at(Vector2(22,43),"Tracking %d/100    Water %d" % [learn.points("tracking",route.discoveries),2 if "spring" in route.discoveries else 0],PAPER,10)
    draw_rect(Rect2(21,48,156,1),Color("527278"))
    for i in METERS.size():
        var stat: Array = METERS[i]
        var maximum: int = mp if i==1 else stat[1]
        if maximum==0: continue
        var y := 57+(i-int(i==2 and mp==0))*14
        var glyph: Array = stat[4]
        for row in glyph.size():
            for col in 7:
                if glyph[row][col]=="1":
                    draw_rect(Rect2(22+col,y-3+row,1,1),stat[3] if row<3 else stat[2])
        text_at(Vector2(34,y+4),stat[0],PAPER,10)
        draw_rect(Rect2(79,y-4,64,9),Color("091224"))
        var value: int = route.journey.day.hp if i==0 else maximum
        var width := roundi(62.*value/maximum)
        draw_rect(Rect2(80,y-3,width,7),stat[2].darkened(.4))
        draw_rect(Rect2(80,y-3,width,5),stat[2])
        draw_rect(Rect2(80,y-3,width,1),stat[3])
        for x in [95,111,126]:
            draw_rect(Rect2(x,y-3,1,7),Color("0d183951"))
        centered(Vector2(162,y+4),"%d/%d" % [value,maximum],PAPER,10)

func time_label(site: String) -> String:
    var fee := route.price(site)
    var step: Dictionary = route.journey.offers().get(site,{})
    var key: String = step.get("key",step.get("id",site))
    var live := Route.Day.duration(key)
    # The world advances one minute per real second. A walk to the pack,
    # opening the journal or a slow frame can take longer than this estimate.
    if live>0. and site not in route.discoveries:
        return "~%s min"%str(snappedf(fee+live,.1))
    return "%d min"%fee

func draw_search(mid: Vector2) -> void:
    var ratio := route.search_progress()
    var width := 224
    var x := roundi(mid.x-width*.5)
    var y := roundi(mid.y+85)
    box(Rect2(x-10,y-21,width+20,37))
    var label: String = route.pending.get("verb","")
    if label.is_empty(): label = "Searching the pack" if route.action=="pack" else route.verb(route.action)
    text_at(Vector2(x,y-6),label,GOLD,12)
    var left := ceili((1.-ratio)*route.search_duration()*10.)/10.0
    centered(Vector2(x+width-14,y-6),"%.1f s"%left,PAPER,11)
    draw_rect(Rect2(x-1,y-1,width+2,9),Color("071422"))
    var fill := roundi(width*ratio)
    draw_rect(Rect2(x,y,fill,7),Color("bf7539"))
    draw_rect(Rect2(x,y,fill,5),Color("efb95f"))
    draw_rect(Rect2(x,y,fill,2),GOLD)
    draw_rect(Rect2(x+fill-1,y-1,2,9),PAPER)

func draw_guide(size: Vector2) -> void:
    var j := route.journey
    if j.visited.is_empty() or not route.action.is_empty(): return
    var goal := j.target()
    if goal.is_empty(): return
    var area := j.aim_area(goal)
    var here := area==j.area
    var label: String = goal.verb if here else ("Places  ·  "+j.areas[area].name)
    var destination := j.spot(goal.site)
    if here and route.in_hollow():
        var in_court := Route.in_court(route.point)
        if in_court != Route.in_court(destination):
            var gate := "return" if in_court else "thorns"
            destination = Route.SITES[gate][0]
            label = route.verb(gate)
    if not j.has_all(goal.get("needs",[])):
        label = "Open journal for clues"
        here = false
    var w := clampf(TITLE.get_string_size(label,HORIZONTAL_ALIGNMENT_LEFT,-1,16).x+40,117,size.x-275)
    var x := roundf(size.x-67-w)
    box(Rect2(x,15,w,28))
    draw_string(TITLE,Vector2(x+27,34),label,HORIZONTAL_ALIGNMENT_LEFT,w-28,16,GOLD)
    var center := Vector2(x+14,29)
    if here:
        var waypoint := route.clearings.bearing(route,destination) if route.in_hollow() else destination
        var delta := j.guide.update(route.point,waypoint)-route.point
        if destination.distance_to(route.point)>47 and not delta.is_zero_approx():
            var a := delta.normalized()
            var b := a.orthogonal()
            draw_colored_polygon(PackedVector2Array([center+a*8,center-a*6+b*5,center-a*3,center-a*6-b*5]),GOLD)
            return
    draw_circle(center,4,MINT)

func conversation_visible() -> bool:
    return speaker in FACES or (speaker in Route.Teachers.book.people and topic!="")

func draw_conversation(size: Vector2) -> void:
    var width := minf(442,size.x-206)
    var x := roundf((size.x-width)*.5)
    var y := size.y-98
    box(Rect2(x,y,width,86))
    var margin := 12
    var heading: String
    if speaker in FACES:
        var face: Array = FACES[speaker]
        var atlas: Texture2D = face[0]
        var source := atlas.get_height()
        draw_rect(Rect2(x+5,y+5,76,76),GOLD)
        draw_texture_rect_region(atlas,Rect2(x+6,y+6,74,74),Rect2(face[1]*source,0,source,source))
        margin = 92
        heading = face[2]
    else:
        heading = Route.Teachers.book.people[speaker].name
    if topic!="": heading += "   ·   "+topic
    draw_string(TITLE,Vector2(x+margin,y+21),heading,HORIZONTAL_ALIGNMENT_LEFT,width-margin-24,17,GOLD)
    if not replies.is_empty():
        draw_string(TITLE,Vector2(x+width-26,y+21),"»",HORIZONTAL_ALIGNMENT_LEFT,20,18,GOLD)
    draw_multiline_string(PROSE,Vector2(x+margin,y+39),message,HORIZONTAL_ALIGNMENT_LEFT,width-margin-11,14,3,PAPER)

func _draw() -> void:
    if route==null: return
    var size := get_viewport_rect().size
    var right := size.x
    var bottom := size.y
    var mid := size/2
    if not route.journey.day.ending.is_empty():
        UI.ending(self,size)
        return
    if journal:
        draw_rect(Rect2(Vector2.ZERO,size),Color("080f1cd6"))
        UI.clock(self,size,true)
        book.position = (mid-Vector2(300,149)).round()
        draw_rect(Rect2(book.position+Vector2(-4,4),Vector2(608,311)),Color("160c09a6"))
        return
    if route.ritual()!="":
        if route.search_duration()>0.: draw_search(mid+Vector2(0,36))
        return
    UI.clock(self,size)
    if route.duel:
        UI.combat(self,size)
        return
    if choosing:
        draw_pass(size)
        return
    if route.action=="" or route.manual_gate():
        if Route.Sense.active(route.journey): Route.Sense.edges(self,size)
        if Route.Sense.learned(route.journey): Route.Sense.badge(self,route.journey,Route.Sense.button(size),touch)
    if route.manual_gate():
        box(Rect2(mid.x-154,bottom-42,308,33))
        centered(Vector2(mid.x,bottom-20),route.gate.cue(route.action_time),GOLD,15)
        draw_stance(route.gate.steps.quiet,"West gate")
        if touch: draw_stick(bottom)
        return
    if route.performing() and route.gate:
        return
    draw_status()
    if save_failed:
        box(Rect2(mid.x-106,114,212,26))
        centered(mid+Vector2(0,132-mid.y),"Autosave failed · Check storage",Color("ffd398"),12)
    draw_guide(size)
    if route.journey.learning.notice>0:
        box(Rect2(12,104,174,26))
        centered(Vector2(99,122),route.journey.learning.change,GOLD,12)
    elif timeout<=0 and route.action.is_empty():
        var cue := Route.Journey.Life.nearby(route.journey,route.point)
        var contact := Route.Amulet.contact(route)
        if contact!="" and "amulet_"+contact not in route.discoveries:
            cue = "Journal  ·  Amulet"
        elif Route.Amulet.signal_site(route)!="":
            cue = "Amulet  ·  A pulse"
        if not cue.is_empty():
            box(Rect2(12,100,174,24))
            centered(Vector2(99,116),cue,PAPER,12)
    var b := Vector2(right-31,31)
    circle(b,18,INK)
    for side in [-1,1]:
        var dx := 1 if side == 1 else -10
        draw_rect(Rect2(b+Vector2(dx,-7),Vector2(9,14)),PAPER,false,2)
        for y in [-3,1]:
            draw_rect(Rect2(b+Vector2(dx+2,y),Vector2(5,1)),GOLD)
    var site := route.near() if route.action.is_empty() else ""
    if route.watch and route.action=="":
        draw_stance(route.crouched(),"Loose ground" if route.watch.gravel else "Soft ground")
    if touch or finger>=0:
        draw_stick(bottom)
        circle(size-Vector2(48,50),25,INK)
        centered(size-Vector2(48,43),"A",PAPER if not site.is_empty() else MINT,19)
    if route.search_duration()>0.:
        draw_search(mid)
    elif timeout>0 and conversation_visible():
        draw_conversation(size)
    elif timeout>0:
        var x := minf(195,mid.x-97)
        if topic=="transport":
            Handcart.draw(self,Vector2(mid.x,bottom-72),5.5-timeout,"road_signal" in route.discoveries)
        box(Rect2(mid.x-x,bottom-68,x*2,56))
        draw_multiline_string(ThemeDB.fallback_font,Vector2(mid.x-x+10,bottom-50),message,HORIZONTAL_ALIGNMENT_LEFT,x*2-20,12,3,PAPER)
    if not site.is_empty() and not advancing(site) and (timeout<=0 or site in route.journey.offers()):
        var baseline := bottom
        if timeout>0: baseline -= 94 if conversation_visible() else 64
        var caption := ("A   " if touch else "E   ")+route.verb(site)
        if not route.choice(site) and route.price(site)>0: caption += "   ·   "+time_label(site)
        var w := ceilf(ThemeDB.fallback_font.get_string_size(caption,HORIZONTAL_ALIGNMENT_LEFT,-1,13).x*.5)+13
        box(Rect2(mid.x-w,baseline-42,2*w,28))
        centered(Vector2(mid.x,baseline-23),caption,GOLD,13)

func draw_stance(quiet: bool, terrain: String) -> void:
    var rect := steps_button()
    box(rect)
    var pos := rect.get_center()
    centered(pos-Vector2(0,3),("C  " if not touch else "")+("Sneak  ✓" if quiet else "Sneak  ○"),MINT if quiet else PAPER,14)
    centered(pos+Vector2(0,15),terrain,GOLD,11)

func draw_stick(bottom: float) -> void:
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
