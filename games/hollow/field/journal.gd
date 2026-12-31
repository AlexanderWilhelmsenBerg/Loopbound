extends Node2D
## A fixed-size two-page spread in the native viewport. All input methods
## select the same records. Reopening the book follows the tracked quest.
const Route := preload("res://field/route.gd")
const TITLE := preload("res://field/type/Almendra-Bold.ttf")
const BODY := preload("res://field/type/CrimsonText-SemiBold.ttf")
const PAPER := preload("res://field/parchment.gdshader")
const INK := Color("392117")
const MUTED := Color("68432b")
const RED := Color("873124")
const GREEN := Color("205249")
const GOLD := Color("efce88")
const TABS := ["Quests","Places","Notes","Skills","Amulet"]
const PENDANT := preload("res://field/story/pendant.gd")
var confirming := false
signal amulet_used(id: String, confirmed: bool)
signal train(id: String)
const Signs := preload("res://field/practice/signs.gd")
const Actor := preload("res://action_studio/actor.gd")
var writers: Array[Actor] = []
const ROWS := 5
const BUTTON := Rect2(371,235,151,31)
var route: Route
var tab := 0
var index := 0
var items: Array = []
var touch := false
var thumbnail: Texture2D
var spring: Texture2D
var trial := {}
signal closed
signal attempted(note: String)

func _ready() -> void:
    var pages := ColorRect.new()
    pages.size = Vector2(600,308)
    pages.mouse_filter = Control.MOUSE_FILTER_IGNORE
    pages.material = ShaderMaterial.new()
    pages.material.shader = PAPER
    pages.show_behind_parent = true
    add_child(pages)
    for i in 2:
        var writer := Actor.new()
        writer.pose = "Write"
        writer.person = i
        writer.heading = 3 if i==0 else 5
        writer.seconds = i*0.25
        add_child(writer)
        writer.hide()
        writers.append(writer)

func _process(_dt: float) -> void:
    if visible and tab==1 and route and route.journey.area==Route.Journey.Streets.TOWN:
        queue_redraw()
    for writer in writers:
        writer.playing = writer.is_visible_in_tree()

func open(r: Route, mobile: bool) -> void:
    route = r
    touch = mobile
    show()
    trial = {}
    change_tab(0)

func open_trial(choice: Dictionary) -> void:
    trial = choice
    items = trial.options
    select(0)

func tab_count() -> int:
    return TABS.size() if route.journey.bound() else TABS.size()-1

func change_tab(which: int) -> void:
    if not trial.is_empty(): return
    tab = posmod(which,tab_count())
    var j := route.journey
    match tab:
        0: items = j.entries()
        1:
            items = j.visited.duplicate()
            if not j.Vale.unlocked(j) and not j.Vale.pursuit(j): items.erase(j.Vale.ID)
            if route.can_walk_out() and j.Vale.ID not in items: items.append(j.Vale.ID)
        2: items = j.logbook.duplicate()
        3: items = j.learning.entries(j.facts)
        4: items = Route.Amulet.pages(route)
    var key := j.following() if tab==0 else j.area
    select(maxi(0,items.find(key)) if tab!=2 else 0)

func select(which: int) -> void:
    confirming = false
    index = clampi(which,0,maxi(0,items.size()-1))
    var pair := route.has_partner()
    for i in writers.size():
        var writer := writers[i]
        writer.person = (route.journey.player+i)%2
        writer.seek(writer.seconds)
        writer.visible = tab==2 and trial.is_empty() and (i==0 or pair)
        writer.position = Vector2(448+(i*2-1)*(28 if pair else 0),253)
    thumbnail = null
    if tab==1 and items.size():
        var key: String = items[index]
        var path := "res://field/places/"+key+(".png" if key in ["wizard_tower_inner",Route.Journey.Vale.ID] else ".webp")
        if route.journey.areas[key].has("size"): path = "res://field/places/"+key+"-map.webp"
        thumbnail = load("res://field/ground.png" if key==Route.Journey.HOLLOW else path)
    queue_redraw()

func confirm() -> void:
    if items.is_empty(): return
    if not trial.is_empty():
        attempted.emit(route.interact(index))
    elif tab==0:
        if route.journey.current(items[index]).is_empty(): return
        route.journey.tracked = items[index]
    elif tab==1:
        if items[index]==route.journey.area:
            if not route.retrace(): return
        elif not route.revisit(items[index]): return
    elif tab==3:
        if route.action=="" and Route.Lessons.eligible(route.journey,items[index]): train.emit(items[index])
        return
    elif tab==4:
        var entry: Dictionary = items[index]
        if entry.get("action","")=="" or route.action!="": return
        if entry.get("danger",false) and not confirming:
            confirming = true
            queue_redraw()
            return
        amulet_used.emit(entry.action,confirming)
        return
    else:
        return
    closed.emit()

func input(event: InputEvent) -> bool:
    if event is InputEventKey and event.pressed:
        match event.keycode:
            KEY_K:
                if not event.echo: change_tab(3)
            KEY_J,KEY_M,KEY_ESCAPE:
                if not event.echo: closed.emit()
            KEY_A,KEY_LEFT,KEY_Q: change_tab(tab-1)
            KEY_D,KEY_RIGHT,KEY_TAB: change_tab(tab+1)
            KEY_UP,KEY_W: select(index-1)
            KEY_DOWN,KEY_S: select(index+1)
            KEY_PAGEUP: select(index-ROWS)
            KEY_PAGEDOWN: select(index+ROWS)
            KEY_E,KEY_ENTER,KEY_SPACE:
                if not event.echo: confirm()
        return true
    if event is InputEventJoypadButton and event.pressed:
        match event.button_index:
            JOY_BUTTON_Y,JOY_BUTTON_B: closed.emit()
            JOY_BUTTON_A: confirm()
            JOY_BUTTON_DPAD_LEFT,JOY_BUTTON_LEFT_SHOULDER: change_tab(tab-1)
            JOY_BUTTON_DPAD_RIGHT,JOY_BUTTON_RIGHT_SHOULDER: change_tab(tab+1)
            JOY_BUTTON_DPAD_UP: select(index-1)
            JOY_BUTTON_DPAD_DOWN: select(index+1)
        return true
    if event is InputEventMouseButton or event is InputEventScreenTouch:
        if not event.pressed or event.device==InputEvent.DEVICE_ID_EMULATION: return true
        if event is InputEventMouseButton:
            if event.button_index==MOUSE_BUTTON_WHEEL_UP:
                select(index-1)
                return true
            if event.button_index==MOUSE_BUTTON_WHEEL_DOWN:
                select(index+1)
                return true
            if event.button_index!=MOUSE_BUTTON_LEFT: return true
        var p: Vector2 = event.position-position
        if Rect2(545,-16,48,50).has_point(p):
            closed.emit()
        elif p.x>=34 and p.x<34+84*tab_count() and p.y<37:
            change_tab(floori((p.x-34)/84))
        elif p.x>=27 and p.x<=282 and p.y>=82 and p.y<247:
            var row := floori((p.y-82)/33)
            var next := floori(float(index)/ROWS)*ROWS+row
            if next<items.size(): select(next)
        elif p.x<=281 and p.y>=247:
            if p.x<115: select(index-ROWS)
            elif p.x>191: select(index+ROWS)
        elif BUTTON.grow(6).has_point(p):
            confirm()
        return true
    return true

func ink(p: Vector2, text: String, font: Font, px: int, color: Color, limit := 248.0, center := false) -> void:
    var size := px
    while size>10 and font.get_string_size(text,HORIZONTAL_ALIGNMENT_LEFT,-1,size).x>limit:
        size-=1
    var off := font.get_string_size(text,HORIZONTAL_ALIGNMENT_LEFT,-1,size).x/2 if center else 0.0
    draw_string(font,(p-Vector2(off,0)).round(),text,HORIZONTAL_ALIGNMENT_LEFT,limit,size,color)

func paragraph(y: int, text: String, color := INK, max_height := 63) -> void:
    var size := 16
    while size>11 and BODY.get_multiline_string_size(text,HORIZONTAL_ALIGNMENT_LEFT,224,size).y>max_height:
        size-=1
    draw_multiline_string(BODY,Vector2(337,y),text,HORIZONTAL_ALIGNMENT_LEFT,224,size,-1,color)

func rule(x: int,y: int,w: int) -> void:
    var c := Color("86522c99")
    draw_line(Vector2(x,y),Vector2(x+w,y),c)
    for X in [x,x+w]:
        draw_colored_polygon(PackedVector2Array([Vector2(X-3,y),Vector2(X,y-2),Vector2(X+3,y),Vector2(X,y+2)]),c)

func sprig(x: int,y: int,dx: int,dy: int) -> void:
    var origin := Vector2(x,y)
    var c := Color("834526b0")
    for step in 2:
        var d := Vector2(dx,0) if step==0 else Vector2(0,dy)
        var n := Vector2(0,dy) if step==0 else Vector2(dx,0)
        draw_line(origin,origin+d*28,c)
        for i in 3:
            var p := origin+d*(3+i*6)
            draw_colored_polygon(PackedVector2Array([p,p+n*3+d*2,p+d*7+n*5,p+d*5+n*2]),c)
    draw_circle(origin+Vector2(dx,dy)*7,2,RED)

# A small engraving in the space left below short lists.
func landscape() -> void:
    var ink_wash := Color("70432563")
    var fine := Color("70432541")
    draw_arc(Vector2(180,191),16,PI,TAU,32,fine)
    for ridge in 2:
        var last := Vector2(43,227)
        for x in range(44,265,2):
            var y := 214.+ridge*7-14.*sin((x-44)*PI/222.)+sin(x*.057+ridge*3)*8+sin(x*.13+ridge)*1.5
            var p := Vector2(x,roundf(y))
            draw_line(last,p,fine)
            if x%4==0: draw_line(p,p+Vector2(-4,4),fine)
            last = p
    for tree in [Vector3(69,232,28),Vector3(86,233,54),Vector3(101,230,35),Vector3(119,228,22),
            Vector3(206,227,28),Vector3(221,232,45),Vector3(237,230,29)]:
        var base := Vector2(tree.x,tree.y)
        draw_line(base,base-Vector2(0,tree.z),ink_wash)
        for n in range(4,int(tree.z)-3,2):
            var branch := base-Vector2(0,tree.z-n)
            for side in [-1,1]:
                var length := n*(.18+.1*sin(n*3.8+tree.x+side))
                draw_line(branch,branch+Vector2(side*length,length*.6+1),ink_wash)
    for i in 11:
        var x := 54+i*17
        var y := 233+int(3*sin(i*1.3))
        draw_line(Vector2(x,y),Vector2(x+21,y-2),fine)
    for i in 3:
        var p := Vector2(126+i*11,176+sin(i*2.)*5)
        draw_polyline(PackedVector2Array([p+Vector2(-4,-2),p,p+Vector2(4,-3)]),ink_wash)

func button(text: String, enabled: bool) -> void:
    if enabled:
        draw_rect(BUTTON.grow(1),Color("603923"))
        draw_rect(BUTTON,GREEN)
        draw_rect(BUTTON.grow(-2),Color("d2b271"),false,1)
    ink(Vector2(446,256),text,TITLE,17,GOLD if enabled else MUTED,142,true)

func title_of(entry: Variant) -> String:
    if not trial.is_empty(): return entry
    if tab==0: return route.journey.quests[entry].title
    if tab==1: return route.journey.areas[entry].name
    if tab==3: return route.journey.learning.skill(entry).get_entity_name()
    return entry.title

func hollow_center() -> Vector2:
    if not route.in_hollow(): return Route.SPAWN
    var padding := Vector2(309,186)
    return route.point.clamp(padding,Route.SIZE-padding)

func map_frame(area: String) -> Rect2:
    var rect := Rect2(345,98,206,124)
    if area=="village_bellhollow" or route.journey.areas[area].has("survey_size"):
        var data: Dictionary = route.journey.areas[area]
        var dims: Array = data.get("survey_size",data.get("size",[]))
        var width := roundf(rect.size.y*dims[0]/dims[1])
        rect.position.x += floorf((rect.size.x-width)*.5)
        rect.size.x = width
    return rect

func draw_map_marks(area: String, here: bool) -> void:
    var frame := map_frame(area)
    var j := route.journey
    var hollow := area==Route.Journey.HOLLOW
    var world := Rect2(hollow_center()-Vector2(309,186),Vector2(618,372)) if hollow else Rect2(0,35,1080,650)
    if area==j.Vale.ID: world = Rect2(Vector2.ZERO,j.Vale.at(j.Vale.plan.extent))
    if j.areas[area].has("survey_size"): world = Rect2(Vector2.ZERO,j.painted_extent(area))
    if j.areas[area].has("size"):
        var dims: Array = j.areas[area].size
        world = Rect2(0,0,dims[0],dims[1])
    var goal := j.target()
    var marks := {}
    if not goal.is_empty() and j.aim_area(goal)==area:
        var destination := j.spot(goal.site)
        marks[goal.site] = destination
        if here and (j.ground or j.floor_mask) and route.point.distance_to(destination)>47:
            j.guide.update(route.point,destination)
            for i in range(0,j.guide.leg.size(),4):
                var waypoint := j.guide.leg[i]
                if not world.has_point(waypoint) or not j.open_trail(waypoint): continue
                var dot := (frame.position+(waypoint-world.position)/world.size*frame.size).round()
                draw_circle(dot,1.2,INK)
                draw_circle(dot,.75,GOLD)
    if here:
        for road in j.roads_home:
            var gate: Vector2 = j.roads_home[road]
            if not world.has_point(gate) or not j.open_trail(gate): continue
            var exit_pos := (frame.position+(gate-world.position)/world.size*frame.size).round()
            draw_circle(exit_pos,5,INK)
            draw_circle(exit_pos,4,GREEN)
            draw_polyline(PackedVector2Array([exit_pos+Vector2(1,-2),exit_pos+Vector2(-2,0),exit_pos+Vector2(1,2)]),GOLD,1.5)
        for site in j.offers(true):
            var at := j.spot(site)
            if j.open_trail(at): marks[site] = at
        marks["hero"] = route.point
    for key in marks:
        var p: Vector2 = marks[key]
        if not world.has_point(p): continue
        var pos := (frame.position+(p-world.position)/world.size*frame.size).round()
        if key=="hero":
            draw_circle(pos,5,INK)
            draw_circle(pos,4,Color("fff6d2"))
            draw_circle(pos,3,RED)
        else:
            for w in [5,3]:
                draw_colored_polygon(PackedVector2Array([pos+Vector2.UP*w,pos+Vector2.LEFT*w,
                    pos+Vector2.DOWN*w,pos+Vector2.RIGHT*w]),INK if w==5 else Color("ffe385"))

func progress_bar(at: Vector2, width: int, id: String) -> void:
    var j := route.journey
    var full := 100
    var value := j.learning.points(id,j.facts)
    draw_rect(Rect2(at-Vector2.ONE,Vector2(width+2,9)),INK)
    draw_rect(Rect2(at,Vector2(width,7)),Color("b89568"))
    var fill := width if value>=full else mini(width-1,roundi(width*value/full))
    if fill>0:
        draw_rect(Rect2(at,Vector2(fill,7)),GREEN)
        draw_rect(Rect2(at,Vector2(fill,2)),Color("699765"))
        draw_rect(Rect2(at+Vector2(fill-1,0),Vector2(1,7)),GOLD)

func skill_page(id: String) -> void:
    var j := route.journey
    var learning := j.learning
    var count := learning.score(id,j.facts)
    var total: int = learning.limit(id)
    var skill := learning.skill(id)
    var stage := count
    var next: String = skill.get_string("training")
    if id=="hunting":
        var bow := "Weak bow   ·   Equipped" if "weak_bow" in j.facts else "No bow this loop"
        ink(Vector2(449,123),bow,TITLE,21,GREEN,224,true)
        paragraph(144,skill.get_string("stage_%d"%floori(count/3.)),INK,47)
        if count==total: next = skill.get_string("mastered")
        elif count>=Route.Hunt.limit(learning.memory): next = "Tell Toren about the glade to learn a steadier draw."
        elif "weak_bow" not in j.facts: next = "The sentry carries a short bow. Defeat him to claim it."
        elif "quarry_seen" not in learning.memory: next = Route.Lessons.advice(j,"tracking")
        paragraph(201,next,MUTED,74)
        return
    if id=="parry":
        var m := learning.memory
        ink(Vector2(449,123),"%.2f%%  ·  Auto parry"%(Route.Lessons.chance(count)*100.),TITLE,22,GREEN,215,true)
        var foes := []
        if "won_sentry" in m: foes.append("sentry")
        if "won_boar" in m: foes.append("boar")
        if "won_fox" in m: foes.append("fox")
        if "won_bandit" in m: foes.append("bandit")
        paragraph(151,"Only against foes I have beaten  ·  "+", ".join(foes)+".",INK,36)
        paragraph(198,Route.Lessons.advice(j,id),MUTED,32)
        return
    elif id=="sneaking":
        stage=floori(count/3.)
        ink(Vector2(449,123),"Quiet steps",TITLE,22,GREEN,218,true)
        next = Route.Lessons.advice(j,id)
    elif id=="mana_control":
        ink(Vector2(448,126),"%d MP   ·   +2 each rank"%learning.mana(),TITLE,20,GREEN,218,true)
        if count>0: next = Route.Lessons.advice(j,id)
    elif id=="magic_sense":
        seal(Vector2(448,119))
        next = Route.Lessons.advice(j,id)
    elif id=="fungi":
        Signs.mushroom(self,Vector2(407,140),false,count,3)
        Signs.mushroom(self,Vector2(487,140),true,count,3)
    elif id=="tracking":
        stage = j.tracking()
        var pursuit := "old_stile" in j.facts and "hide" not in j.facts and stage==1
        for i in 4:
            var pos := Vector2(397+i*30,126-(i%2)*13)
            if pursuit: Signs.horseshoe(self,Transform2D(1.1,pos),i==1,2.)
            else: Signs.footprint(self,pos,1.1,2.)
        if pursuit:
            stage = 0
            if "read_creek_trail" not in j.facts: next = "Look for the same chipped rim in fresh mud."
        else:
            for site in j.areas[j.HOLLOW].print_order:
                if not learning.knows(site,j.facts):
                    next = j.areas[j.HOLLOW].clues[site].goal
                    break
    else:
        var tier := learning.blade_tier()
        if learning.familiarity()>0:
            ink(Vector2(448,112),"Sentry familiarity   %d / 100"%learning.familiarity(),TITLE,18,GREEN,222,true)
            var pace := Route.Duel.gate_span(learning.gate_form())
            ink(Vector2(448,132),"At his gate   ·   %.2f s per cut"%pace,BODY,15,MUTED,222,true)
        else:
            for width in [7,4,2]:
                draw_line(Vector2(421,130),Vector2(483,99),[INK,GREEN,GOLD][[7,4,2].find(width)],width)
            draw_line(Vector2(426,115),Vector2(437,135),RED,5)
            draw_circle(Vector2(418,132),4,RED)
        stage = 3 if "slash" in learning.memory and count>=6 else tier
        next = Route.Lessons.advice(j,id)
    if count==total and id!="tracking": next = skill.get_string("mastered")
    if id=="tracking" and j.revealed("chalk_gap"): next = skill.get_string("mastered")
    if Route.Lessons.eligible(j,id):
        if id=="tracking":
            var m := learning.memory
            ink(Vector2(448,160),"Signs %d/4   ·   Trail %d/72"%[j.tracking(),Route.Lessons.trail_xp(m)],TITLE,17,GREEN,221,true)
            if Route.Sense.learned(j):
                var span := Route.Sense.duration(j)
                var timing := "%ds   ·   %ds rest"%[span.x,span.y]
                ink(Vector2(448,185),"Focus   "+timing,TITLE,15,GREEN,225,true)
            next = Route.Lessons.advice(j,id) if j.tracking()>=2 else next
        else:
            paragraph(155,skill.get_string("stage_%d"%stage),INK,35)
        paragraph(199,next,MUTED,34)
        return
    paragraph(161,skill.get_string("stage_%d"%stage),INK,52)
    ink(Vector2(337,215),"Field advice" if count>=total else "How to improve",TITLE,18,GREEN)
    paragraph(234,next,MUTED,53)

func seal(p: Vector2) -> void:
    for radius in [18,21]:
        draw_arc(p,radius,0,TAU,36,MUTED,1)
    for i in 8:
        var ray := Vector2.from_angle(i*PI/4)
        draw_line(p+ray*15,p+ray*25,GREEN,2)
    draw_circle(p,13,INK)
    draw_circle(p,11,GOLD)
    draw_circle(p,9,GREEN)
    PENDANT.jewel(self,p,1.)

func _draw() -> void:
    if route==null: return
    var j := route.journey
    for i in (tab_count() if trial.is_empty() else 0):
        var patch := Rect2(34+i*84,-10,81,41)
        draw_rect(patch.grow(1),INK)
        draw_rect(patch,RED if i==tab else Color("503528"))
        draw_rect(patch.grow(-3),Color("c59359"),false,1)
        ink(Vector2(patch.get_center().x,17),TABS[i],TITLE,18,GOLD,74,true)
        if i==tab:
            draw_colored_polygon(PackedVector2Array([Vector2(patch.position.x+32,28),Vector2(patch.end.x-32,28),Vector2(patch.get_center().x,38)]),RED)
    for x in [24,575]:
        for y in [23,284]:
            sprig(x,y,1 if x<300 else -1,1 if y<100 else -1)
    for y in [47,119,189,260]:
        draw_line(Vector2(294,y+2),Vector2(305,y-2),Color("4c281b"),3)
        draw_line(Vector2(294,y+1),Vector2(305,y-3),Color("cb9255"),1)
    draw_circle(Vector2(569,9),18,Color("502018"))
    draw_circle(Vector2(569,8),16,RED)
    draw_arc(Vector2(569,8),13,0,TAU,32,GOLD,1.0)
    for dir in [-1,1]: draw_line(Vector2(564,8+dir*5),Vector2(574,8-dir*5),GOLD,2)
    ink(Vector2(152,66),["Quest journal","Travel ledger","Field notes","Skills","The green stone"][tab] if trial.is_empty() else "Choose a method",TITLE,28,RED,235,true)
    rule(45,75,218)
    var first := floori(float(index)/ROWS)*ROWS
    for i in range(first,mini(items.size(),first+ROWS)):
        var y := 82+33*(i-first)
        var selected := i==index
        var name := title_of(items[i])
        var checked := trial.is_empty() and tab==0 and j.current(items[i]).is_empty()
        if selected:
            draw_rect(Rect2(35,y,239,31),Color("ac5c262b"))
            draw_rect(Rect2(35,y,3,31),RED)
        if checked:
            draw_polyline(PackedVector2Array([Vector2(44,y+15),Vector2(48,y+19),Vector2(55,y+10)]),GREEN,2)
        else:
            draw_circle(Vector2(49,y+15),4,RED if selected else MUTED,selected)
        ink(Vector2(61,y+21),name,BODY,17,RED if selected else INK,210)
        if tab==3:
            var id: String = items[i]
            progress_bar(Vector2(193,y+11),70,id)
        if i!=first+ROWS-1: draw_line(Vector2(41,y+32),Vector2(268,y+32),Color("86492655"))
    if tab==4:
        if items.size()<=4:
            var drop := 214 if items.size()==3 else 229
            for side in [-1,1]:
                for link in 17:
                    var f := float(link)/16.
                    var point := Vector2(155+side*(16+f*70),drop-5-(18 if items.size()==3 else 6)*f*f)
                    draw_circle(point.round(),2.3,MUTED)
                    draw_circle(point.round(),1.2,GOLD)
            if items.size()==3: seal(Vector2(155,drop))
            else: PENDANT.jewel(self,Vector2(155,drop),1.)
    elif tab==3 and items.size()<=3:
        ink(Vector2(154,213),"Practice survives a reset.",TITLE,18,GREEN,220,true)
        ink(Vector2(154,234),"Time still passes as I read.",BODY,15,MUTED,220,true)
    elif items.size()-first<=2:
        landscape()
    rule(45,251,218)
    if first>0: ink(Vector2(47,275),"‹ Prev",TITLE,16,RED)
    if first+ROWS<items.size(): ink(Vector2(211,275),"Next ›",TITLE,16,RED)
    ink(Vector2(154,275),"%d / %d" % [1+floori(float(first)/ROWS),maxi(1,ceili(float(items.size())/ROWS))],BODY,16,MUTED,80,true)
    if items.is_empty():
        if tab==3: paragraph(162,"My first lesson begins in the field. Study a trail or an unfamiliar plant.")
        ink(Vector2(448,125),"No entries yet",TITLE,25,RED,220,true)
        return
    var item: Variant = items[index]
    var label := ""
    if not trial.is_empty():
        label = "FIELD TRIAL"
        ink(Vector2(337,111),"From my notes",TITLE,18,GREEN)
        for record in j.logbook:
            if record.id==trial.clue:
                paragraph(134,record.note,INK,88)
                break
        button("Try this method",true)
    elif tab==0:
        var step := j.current(item)
        var steps: Array = j.quests[item].steps
        var done := step.is_empty()
        var cursor := steps.size() if done else steps.find(step)
        label = "COMPLETED" if done else ("MAIN QUEST" if item in ["rescue","orchard"] else "SIDE QUEST")
        if not done:
            ink(Vector2(337,109),j.areas[j.aim_area(step)].name,TITLE,18,GREEN,225)
            paragraph(130,j.instruction(step),INK,61)
        else:
            ink(Vector2(337,109),"Last entry",TITLE,18,GREEN)
        if cursor>0:
            var previous: Dictionary = steps[cursor-1]
            var note: String = previous.note
            if previous.has("crossing") or previous.id in j.Life.book.outcomes:
                for record in j.logbook:
                    if record.id==previous.id:
                        note = record.note
                        break
            paragraph(133 if done else 190,note,MUTED,82 if done else 51)
        elif not done:
            paragraph(195,"Look for the gold mark in the field.",MUTED,47)
        button("Quest complete" if done else ("Following" if j.following()==item else "Follow quest"),not done)
    elif tab==1:
        label = "KNOWN ROAD"
        draw_rect(Rect2(343,96,210,128),MUTED)
        var texture_size := thumbnail.get_size()
        var crop := map_frame(item).size if route.journey.areas[item].has("survey_size") else Vector2(206,124)
        var center := texture_size*.5 if item!=Route.Journey.HOLLOW else hollow_center()
        var zoom := 3.0 if item==Route.Journey.HOLLOW else texture_size.x/crop.x
        var window := Rect2(center-crop*zoom*.5,crop*zoom)
        draw_texture_rect_region(thumbnail,map_frame(item),window)
        if item==Route.Journey.HOLLOW:
            if spring:
                var corner := preload("res://field/water/spring_spray.gd").TOP_LEFT
                var patch := window.intersection(Rect2(corner,spring.get_size()))
                if patch.has_area():
                    var origin := map_frame(item).position+(patch.position-window.position)/zoom
                    draw_texture_rect_region(spring,Rect2(origin,patch.size/zoom),Rect2(patch.position-corner,patch.size))
            route.clearings.draw_map(self,j,window,map_frame(item))
        if item=="orchard_row":
            # Keep the unvisited end of the chase out of the ledger.
            var reveal := 0.38
            for mark in [["briar",.54],["creek",.64],["read_creek_trail",.78],["oak_path",.88],["drop",1.]]:
                if mark[0] in j.facts: reveal = mark[1]
            if reveal<1.0: draw_rect(Rect2(345+206*reveal,98,206*(1.-reveal),124),Color("533927"))
        var here: bool = item==j.area
        draw_map_marks(item,here)
        var back := j.back_area()
        var fee := j.day.price("revisit")
        if route.action!="":
            button("Finish the action",false)
        elif here and back==j.Vale.ID: button("Walk into Alder Vale",true)
        elif here and back!="":
            label = "RETURN ROAD   ·   %d MIN"%fee
            button("Back to "+j.areas[back].name,true)
        elif here: button("You are here",false)
        elif item==j.Vale.ID and j.area in j.Vale.plan.gates: button("Walk into Alder Vale",true)
        else: button("Travel   %d min"%fee,true)
    elif tab==3:
        label = "%s    •    %d / 100" % [j.learning.rank(item,j.facts),j.learning.points(item,j.facts)]
        skill_page(item)
        progress_bar(Vector2(338,84),221,item)
        if Route.Lessons.eligible(j,item): button("Train" if route.action=="" else "Finish action",route.action=="")
    elif tab==4:
        label = item.label
        paragraph(111,item.note,INK,104)
        if item.get("action","")!="":
            var caption := "Listen" if item.action=="focus" else "Ask"
            if item.get("danger",false):
                caption = "Confirm" if confirming else "Consider"
                ink(Vector2(448,222),"Confirm to end this life" if confirming else "Risk of death",TITLE,16,RED,215,true)
            button("Finish the action" if route.action!="" else "%s   ·   %d min"%[caption,item.price],route.action=="")
        elif index==0:
            ink(Vector2(448,243),"Worn  ·  Silver and green stone",BODY,15,MUTED,219,true)
    else:
        label = item.place.to_upper()
        paragraph(119,item.note,INK,82)
    ink(Vector2(448,43),label,BODY,13,MUTED,213,true)
    ink(Vector2(448,74),title_of(item) if trial.is_empty() else trial.prompt,TITLE,25,RED,231,true)
    if tab!=3: rule(336,85,225)
    var controls := "Tap a tab or entry" if touch else "← →  Tabs     ↑ ↓  Select     E  Choose"
    if tab==3 and not items.is_empty() and trial.is_empty():
        var quota: int = Route.Lessons.book.per_loop[item]
        var unit := "trail marks" if item=="tracking" else "practice"
        controls = "%d/%d %s this loop"%[quota-j.practice_left(item),quota,unit]
        if not touch: controls += "  ·  E Choose"
    if tab==4 and confirming: controls = "Close the book to cancel" if touch else "Esc  Cancel      E  Confirm"
    if not trial.is_empty(): controls = "Tap a method, then try it" if touch else "↑ ↓  Select      E  Try      Esc  Leave"
    ink(Vector2(449,283),controls,BODY,13,MUTED,216,true)
