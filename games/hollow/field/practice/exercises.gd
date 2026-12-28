extends Node2D
## One modal field activity. Hit regions and focus use the same button list
## on touch, mouse, keyboard and controller. The world clock keeps running.
const Lessons := preload("res://field/practice/lessons.gd")
const Art := preload("res://field/practice/glade.gd")
const Drill := preload("res://field/practice/drills.gd")
const Hunt := preload("res://field/practice/hunt.gd")
const Blind := preload("res://field/practice/hunt_view.gd")
const TITLE := preload("res://field/type/Almendra-Bold.ttf")
const GOLD := Color("ffda88")
const PAPER := Color("fff3cf")
const MINT := Color("9af0cb")
const DARK := Color("0d1a2bee")
const EXIT := Rect2(566,10,62,43)
const EYE := Rect2(6,84,116,47)
const WIDTH := 640.
signal closed(message: String)
var field
var floor_sprite: Sprite2D
var mode := ""
var course := ""
var focus := 0
var elapsed := 0.
var slow := false
var cooldown := 0.
var feedback := ""
var correct := false
var sample := 0.
var leave_dir := 1
var departing := {}
var hint := ""
var glade_point := Vector2(220,228)
var glade_goal := glade_point
var previous_prints := {}
var aiming_finger := -1

func setup(owner_field: Node2D) -> void:
    field = owner_field
    var backing := ColorRect.new()
    backing.color = Color("081322")
    backing.position = Vector2(-1000,-500)
    backing.size = Vector2(2640,1360)
    backing.z_index = -2
    backing.mouse_filter = Control.MOUSE_FILTER_IGNORE
    add_child(backing)
    floor_sprite = Art.backdrop()
    add_child(floor_sprite)
    hide()

func open(page: String, id := "") -> void:
    aiming_finger = -1
    course = id
    mode = page
    slow = false
    focus = 0
    elapsed = 0.
    cooldown = 0.
    feedback = ""
    hint = ""
    glade_point = field.route.journey.facts.get(Lessons.HUNT,{}).get("look",Hunt.START)
    glade_goal = glade_point
    var hud = field.hud
    hud.journal = false
    hud.book.hide()
    hud.choosing = false
    hud.stick = Vector2.ZERO
    hud.finger = -1
    hud.timeout = 0.
    hud.hide()
    field.performance.writing = 0.
    show()
    tick(0.)

func resume() -> void:
    var facts: Dictionary = field.route.journey.facts
    if Lessons.HUNT in facts:
        open("hunt")
    elif Lessons.SESSION in facts:
        open("drill",facts[Lessons.SESSION].id)

func close(note := "") -> void:
    var facts: Dictionary = field.route.journey.facts
    if facts.get(Lessons.HUNT,{}).get("phase") in Hunt.LOCKED: return
    facts.erase(Lessons.SESSION)
    facts.erase(Lessons.HUNT)
    hide()
    mode = ""
    field.hud.show()
    closed.emit(note)

# Commit the choice immediately for Continue, but let the hero finish
# walking out of the old scenery before showing the new fork.
func visible_trail() -> Dictionary:
    if mode=="hunt" and cooldown>0.: return departing
    return field.route.journey.facts.get(Lessons.HUNT,{})

func tick(dt: float) -> void:
    position = ((get_viewport_rect().size-Vector2(640,360))*.5).round()
    elapsed+=(maxf(dt-cooldown,0.) if mode=="drill" else dt)*(.43 if slow else 1.)
    cooldown = maxf(0.,cooldown-dt)
    var state := visible_trail()
    var fork: int = state.get("fork",0)
    if fork==Lessons.FORKS:
        if not state.has("phase"):
            glade_point=Hunt.observe(field.route.journey,state,glade_goal,dt)
            if state.has("phase"): field.checkpoint()
        elif dt>0.:
            if state.phase=="aim":
                var direction := Input.get_vector("ui_left","ui_right","ui_up","ui_down")
                state.aim = (state.aim+direction*dt*115.).clamp(Hunt.AIM_AREA.position,Hunt.AIM_AREA.end)
            if Hunt.tick(field.route,dt):
                focus = 0
                field.checkpoint()
            if field.route.journey.day.ending!="":
                field.end_loop()
                return
    var mat: ShaderMaterial = floor_sprite.material
    mat.set_shader_parameter("fork",mode=="hunt" and fork<Lessons.FORKS)
    mat.set_shader_parameter("bend",sin(fork*2.)*14.)
    mat.set_shader_parameter("light_time",elapsed)
    mat.set_shader_parameter("night",field.lighting.sky.night)
    queue_redraw()

func buttons() -> Array:
    var j = field.route.journey
    var result := []
    match mode:
        "course":
            var cost: int = Lessons.book.courses[course].fee
            result.append([Rect2(113,283,199,52),"Practise  ·  %d min"%cost])
            var mastered := Lessons.wins(j.learning.memory,course)>=2
            var cap := Lessons.at_limit(j,course)
            result.append([Rect2(328,283,199,52),("Auto  ·  %d min"%cost) if mastered and not cap else ("At limit" if cap else "Auto locked"),mastered and not cap])
        "drill":
            if course in ["tracking","sneaking"]:
                var state: Dictionary = previous_prints if cooldown>0. else j.facts[Lessons.SESSION]
                for i in 3:
                    var name: String = Drill.GROUND[Drill.surface(state,i)] if course=="sneaking" else Lessons.DIRECTIONS[i]
                    result.append([Rect2(207+132*i,235,116,46),name])
                if course=="sneaking":
                    result.append([Rect2(14,292,174,48),"Normal speed" if slow else "Slow down"])
            else:
                result.append([Rect2(213,292,214,51),Lessons.book.courses[course].action])
                result.append([Rect2(458,292,149,51),"Normal speed" if slow else "Slow down"])
        "quarry":
            for i in 3:
                var taken := Hunt.taken(j,i)
                result.append([Rect2(27+i*199,247,185,52),"Taken this loop" if taken else Lessons.book.animals[i].name,not taken])
        "hunt":
            var s := visible_trail()
            if s.fork==Lessons.FORKS:
                return Blind.buttons(j,s)
            else:
                for i in 3: result.append([Rect2(13+154*i,295,146,50),Lessons.DIRECTIONS[i]+"  ·  4 min"])
                result.append([Rect2(477,295,150,50),"Track  ·  2 min" if s.hint=="" else "Read",s.hint==""])
        "result": result.append([Rect2(208,269,224,52),"Finish lesson"])
    return result

func handle(event: InputEvent) -> void:
    if not visible: return
    var trail := visible_trail()
    if trail.get("phase") in Hunt.LOCKED: return
    if mode=="hunt" and trail.get("phase","") in ["","stalk"]:
        if Hunt.Sense.pressed(event,Rect2(position+EYE.position,EYE.size)):
            if Hunt.Sense.use(field.route.journey):
                queue_redraw()
                field.checkpoint()
            return
        if trail.get("phase")=="stalk" and field.hud.steps_input(event) and (event is InputEventKey or event is InputEventJoypadButton):
            clearing_action(field.route.journey,trail,2)
            field.checkpoint()
            queue_redraw()
            return
    if trail.get("phase")=="aim" and aim_input(event,trail): return
    var options := buttons()
    var index := -1
    var direction := 0
    if event is InputEventScreenTouch or event is InputEventMouseButton:
        if not event.pressed or event.device==InputEvent.DEVICE_ID_EMULATION: return
        if event is InputEventMouseButton and event.button_index!=MOUSE_BUTTON_LEFT: return
        var p: Vector2 = event.position-position
        if EXIT.has_point(p):
            close()
            return
        for i in options.size():
            if options[i][0].has_point(p): index=i
        if mode=="drill" and p.y>83 and p.y<233:
            if course in ["tracking","sneaking"]:
                for i in 3:
                    if p.distance_to(Vector2(265+i*132,172))<=58.: index=i
            else: index=0
        if mode=="quarry" and p.y>105 and p.y<246:
            for i in 3:
                if absf(p.x-119-199*i)<90.: index=i
        if mode=="hunt":
            if trail.get("phase")=="stalk" and trail.cover<3:
                if p.distance_to(Hunt.STOPS[trail.cover+1])<34.: index=0
            elif trail.fork<Lessons.FORKS:
                for i in 3:
                    if p.distance_to(Art.EXITS[i])<50.: index=i
            elif not trail.has("phase") and p.y>90 and p.y<248:
                glade_goal = p.clamp(Vector2(156,157),Vector2(347,237))
                return
    elif event is InputEventKey or event is InputEventJoypadButton:
        if not event.pressed or (event is InputEventKey and event.echo): return
        var code: int = event.keycode if event is InputEventKey else event.button_index
        match code:
            KEY_ESCAPE,JOY_BUTTON_B:
                close()
                return
            KEY_LEFT,KEY_UP,KEY_A,JOY_BUTTON_DPAD_LEFT,JOY_BUTTON_DPAD_UP: direction=-1
            KEY_RIGHT,KEY_DOWN,KEY_D,JOY_BUTTON_DPAD_RIGHT,JOY_BUTTON_DPAD_DOWN: direction=1
            KEY_ENTER,KEY_SPACE,KEY_E,JOY_BUTTON_A: index=focus
    if direction!=0:
        if mode=="drill" and cooldown>0.: return
        focus = posmod(focus+direction,options.size())
        queue_redraw()
        return
    if index<0 or (options[index].size()>2 and not options[index][2]): return
    if mode=="hunt" and cooldown>0.: return
    if mode=="drill" and cooldown>0.: return
    focus=index
    choose(index)
    if not visible: return # The closed signal already saved this transition.
    if field.route.journey.day.ending!="": field.end_loop()
    else: tick(0.)
    field.checkpoint()

func aim_input(event: InputEvent, state: Dictionary) -> bool:
    # Relative movement lets the thumb stay beside the animal. A different
    # finger can release the arrow without pulling the sight onto the button.
    if event.device==InputEvent.DEVICE_ID_EMULATION: return false
    if event is InputEventScreenTouch or event is InputEventMouseButton:
        if event is InputEventMouseButton and event.button_index!=MOUSE_BUTTON_LEFT: return false
        var finger: int = event.index if event is InputEventScreenTouch else 99
        if not event.pressed and finger==aiming_finger: aiming_finger=-1
        if event.pressed and Rect2(0,75,640,211).has_point(event.position-position):
            aiming_finger=finger
            return true
    if event is InputEventScreenDrag or event is InputEventMouseMotion:
        if aiming_finger==(event.index if event is InputEventScreenDrag else 99):
            state.aim=(state.aim+event.relative).clamp(Hunt.AIM_AREA.position,Hunt.AIM_AREA.end)
            queue_redraw()
        return true
    if event is InputEventKey and event.keycode in [KEY_UP,KEY_DOWN,KEY_LEFT,KEY_RIGHT]: return true
    if event is InputEventJoypadButton and event.button_index in [JOY_BUTTON_DPAD_LEFT,JOY_BUTTON_DPAD_RIGHT,JOY_BUTTON_DPAD_UP,JOY_BUTTON_DPAD_DOWN]: return true
    return false

func clearing_action(j: RefCounted, s: Dictionary, index: int) -> void:
    focus = 0
    match s.get("phase",""):
        "":
            if index==0:
                glade_goal = Vector2(347,206)
                focus = 1
            elif index==1: close("I can tell Toren what I saw in Hazel Glade.")
            else: Hunt.start(field.route,index==2)
        "stalk":
            if index==0: Hunt.move(j)
            elif index==1: Hunt.draw_bow(j)
            elif s.move==0. and s.cover<3: s.quiet=not s.get("quiet",true)
            if s.phase=="stalk" and s.cover==3: focus=1
        "aim":
            aiming_finger=-1
            Hunt.loose(j)
        "result": close()

func choose(index: int) -> void:
    var j = field.route.journey
    match mode:
        "course":
            if not Lessons.begin(j,course,index==1): return
            if index==1:
                open("result",course)
                feedback = Lessons.finish(j,true)
            else: open("drill",course)
        "drill":
            if course!="tracking" and index==(3 if course=="sneaking" else 1):
                slow = not slow
                focus = 0
                return
            if cooldown>0.: return
            var s: Dictionary = j.facts[Lessons.SESSION]
            if course in ["tracking","sneaking"]: previous_prints = s.duplicate()
            correct = Drill.good(s,elapsed,index)
            sample = Drill.phase(s,elapsed)
            if correct: s.hits+=1
            feedback = "Good  ·  "+("A match" if course=="tracking" else "In time") if correct else "Try the next one"
            if course=="sneaking": feedback = "Quiet step" if correct else "Too loud   ·   "+Drill.GROUND[Drill.surface(s,index)]
            if not correct:
                if course=="tracking": feedback = "Check the chip   ·   "+Lessons.DIRECTIONS[Drill.target(s)]+" matched"
                elif course=="sneaking":
                    if index!=Drill.target(s): feedback+=" carries"
                    else: feedback="Hard landing   ·   Wait for the centre"
                elif course=="magic_sense": feedback = "The green ring was too "+("large" if sample>0. else "small")
                elif course=="mana_control": feedback = "The drop passed the gate" if sample>0. else "Wait for the gold arc"
                else: feedback = "The marker was "+("right" if sample>0. else "left")+" of the stakes"
            s.round+=1
            if s.round==3:
                var score := "%d / 3"%s.hits
                var result := Lessons.finish(j)
                open("result",course)
                feedback = result
                hint = score
            else:
                elapsed = 0.
                cooldown = .82
        "quarry":
            if Lessons.begin_hunt(j,index): open("hunt")
        "hunt":
            var s: Dictionary = j.facts[Lessons.HUNT]
            if s.fork==Lessons.FORKS:
                clearing_action(j,s,index)
            elif index==3:
                Lessons.read_tracks(j)
                focus = 1
            else:
                departing = s.duplicate()
                var note := Lessons.choose_path(j,index)
                if note!="":
                    close(note)
                    return
                leave_dir=index
                departing.last=s.last
                focus=1
                cooldown=.52
        "result": close()

func label(x: float, y: float, words: String, px := 15, tint := PAPER, width := 568., title := false) -> void:
    var font := TITLE if title else ThemeDB.fallback_font
    while px>10 and font.get_string_size(words,HORIZONTAL_ALIGNMENT_LEFT,-1,px).x>width: px-=1
    draw_string(font,Vector2(roundf(x-width*.5),y),words,HORIZONTAL_ALIGNMENT_CENTER,width,px,tint)

func panel(rect: Rect2, edge := Color("b99458"), fill := DARK) -> void:
    draw_rect(rect.grow(2),Color("0b1220"))
    draw_rect(rect,fill)
    draw_rect(rect,edge,false,1.)

func heading(name: String, tip: String) -> void:
    panel(Rect2(12,10,542,64))
    label(283,36,name,23,GOLD,514,true)
    label(283,61,tip,14,PAPER,514)

func draw_course(j: RefCounted, t: float) -> void:
    var def: Dictionary = Lessons.book.courses[course]
    var m: Dictionary = j.learning.memory
    if mode=="result":
        panel(Rect2(72,80,496,164))
        label(320,123,def.name+"   ·   "+("Automatic" if hint=="" else hint),27,GOLD,458,true)
        label(320,165,feedback,16,MINT,468)
        label(320,209,Lessons.advice(j,course),13,PAPER,460)
        return
    if mode=="course":
        var goal := "Two quiet steps in three" if course=="sneaking" else "Two hits in three"
        heading(def.name,goal+"   ·   Two successful lessons unlock automatic training")
        panel(Rect2(46,105,548,142))
        label(320,141,def.guide,17,PAPER,518)
        label(320,177,Lessons.advice(j,course),15,MINT,506)
        var status := "Exercise mastery   %d / 2"%Lessons.wins(m,course)
        if Lessons.at_limit(j,course): status = "At practice limit   ·   Replay for technique only"
        label(320,220,status,15,GOLD)
        return
    var s: Dictionary = j.facts[Lessons.SESSION]
    var count := "quiet" if course=="sneaking" else "hits"
    heading("%s    ·    %d / 3    ·    %d %s"%[def.name,s.round+int(cooldown==0.),s.hits,count],def.guide)
    var phase := sample if cooldown>0. else Drill.phase(s,elapsed)
    if course=="tracking":
        Drill.prints(self,previous_prints if cooldown>0. else s)
        label(97,256,"Match this",16,PAPER,130,true)
    elif course=="sneaking":
        Drill.footwork(self,previous_prints if cooldown>0. else s,j.player,cooldown,focus,phase)
    elif course=="magic_sense":
        Drill.pulse(self,j.player,t,phase)
    elif course=="mana_control":
        Drill.wheel(self,j.player,t,phase,s.round-int(cooldown>0.))
    else:
        Drill.draw_blade(self,j.player,t,phase,course=="parry",.82-cooldown if cooldown>0. else -1.,correct)
    var y := 315 if course in ["tracking","sneaking"] else 275
    var cue_x := 395 if course=="sneaking" else 320
    panel(Rect2(cue_x-185,y-15,370,27))
    var line := "Choose the matching print" if course=="tracking" else ("Now!" if absf(phase)<=.33 else "Wait for the mark")
    if course=="sneaking": line="Step now" if Drill.planted(phase) else "Wait for the centre"
    if course=="mana_control": line="Release now" if absf(phase)<=.33 else "Follow the drop"
    label(cue_x,y+4,feedback if cooldown>0. else line,14,MINT if cooldown<=0. or correct else GOLD,360)

func draw_hunt(j: RefCounted, t: float) -> void:
    if mode=="quarry":
        heading("The bent hazel","Choose a trail. A wrong turn leads back to the Hollow.")
        for i in 3:
            Art.animal(self,i,Vector2(119+i*199,203),t)
            panel(Rect2(26+i*199,211,185,28))
            label(119+i*199,231,Lessons.book.animals[i].sign,13,PAPER,175)
        return
    var s := visible_trail()
    var m: Dictionary = j.learning.memory
    var beast: Dictionary = Lessons.book.animals[s.animal]
    if s.fork==Lessons.FORKS:
        if s.has("phase"):
            Blind.draw(self,field.route,s)
            return
        var moving := glade_point!=glade_goal
        var direction := posmod(roundi((glade_goal-glade_point).angle()/(PI/4.))+2,8) if moving else 2
        var close_up := glade_point.distance_to(Vector2(408,202))<88.
        var equipment := "Weak bow ready   ·   Stalk from cover" if "weak_bow" in j.facts else "Defeat the sentry to take his weak bow"
        var alert := Hunt.attention(s,m)<=0.
        if glade_point.x>248.: equipment="Exposed   ·   Return to the brush before it turns"
        if Hunt.Sense.active(j):
            Hunt.Sense.draw_fan(self,Hunt.sight(Hunt.LOOK,alert))
            Hunt.Sense.ring(self,glade_point,Hunt.sound(s,m)*.49,true,moving)
        Art.hero(self,j.player,glade_point,direction,moving,t)
        Blind.quarry(self,s,Hunt.LOOK,alert)
        heading("Hazel Glade     ·     "+beast.name,equipment)
        panel(Rect2(346,85,124,28))
        label(408,104,"Watching" if alert else ("Ears up" if Hunt.attention(s,m)<.65 else "Feeding"),14,GOLD if alert else MINT,120)
        panel(Rect2(36,241,568,46))
        if close_up:
            draw_multiline_string(ThemeDB.fallback_font,Vector2(49,260),beast.note,HORIZONTAL_ALIGNMENT_CENTER,542,14,2,PAPER)
        else:
            label(320,270,"+%d Tracking   ·   %s"%[s.last,"Return to Toren for a lesson" if "toren_master" not in m else "The trail is yours"],15,MINT)
        return
    Art.trail(self,s,m,Hunt.Sense.active(j))
    var pos: Vector2 = Art.START
    if cooldown>0.:
        pos=pos.lerp(Art.EXITS[leave_dir],1.-cooldown/.52)
    Art.hero(self,j.player,pos,[7,0,1][leave_dir] if cooldown>0. else 0,cooldown>0.,t)
    var marks := "Tracking   %d / %d  (+%d)    ·    %s"%[Lessons.trail_xp(m),Lessons.trail_limit(m),s.last,beast.sign]
    heading("%d / 8    ·    %s    ·    %s"%[s.fork+1,Lessons.book.forks[s.fork],beast.name],marks)
    panel(Rect2(77,250,486,34))
    label(320,273,s.hint if s.hint!="" else "Track for a clue. Faint tracks can mislead.",15,MINT)

func _draw() -> void:
    if not visible or mode=="": return
    var j = field.route.journey
    var index: int = visible_trail().get("fork",0)
    Art.forest(self,mode=="hunt" and index<Lessons.FORKS,index,elapsed,field.lighting.sky.night)
    Art.foreground(self,index)
    if mode in ["hunt","quarry"]: draw_hunt(j,elapsed)
    else: draw_course(j,elapsed)
    var options := buttons()
    for i in options.size():
        var b: Array = options[i]
        var rect: Rect2 = b[0]
        var disabled: bool = b.size()>2 and not b[2]
        panel(rect,GOLD if focus==i else Color("8b8776"),Color("184d4a") if focus==i and not disabled else DARK)
        label(rect.get_center().x,rect.get_center().y+6,b[1],16,Color("b2b9bc") if disabled else PAPER,rect.size.x-8)
    if visible_trail().get("phase") not in Hunt.LOCKED:
        panel(EXIT)
        label(EXIT.get_center().x,37,"Exit",15,GOLD,55)
    if mode=="hunt" and visible_trail().get("phase","") in ["","stalk"] and Hunt.Sense.learned(j):
        if Hunt.Sense.active(j): Hunt.Sense.edges(self,get_viewport_rect().size,-position)
        Hunt.Sense.badge(self,j,EYE,field.hud.touch)
