extends RefCounted
## Draw in the same 640 x 360 coordinate system as the field HUD.
const GOLD := Color("ffda89")
const SEA := Color("93e9d6")
const RED := Color("ff7766")
const PALE := Color("fff5df")
const NIGHT := Color("14223b")
const TITLE := preload("res://field/type/Almendra-Bold.ttf")
const Duel := preload("res://field/practice/duel.gd")
const Pendant := preload("res://field/story/pendant.gd")
const Amulet := preload("res://field/story/amulet.gd")

static func clock(c: Node2D, size: Vector2, compact := false) -> void:
    var j = c.route.journey
    var day = j.day
    if j.learning.loops<day.REVEAL:
        if day.LIMIT-day.minutes<=60 and not compact:
            c.box(Rect2(size.x/2-78,11,156,26))
            c.centered(Vector2(size.x/2,29),"The final hour",RED,13)
        return
    var x := roundi(size.x*.5)
    var y := 12 if compact else (29 if c.route.duel or c.choosing else 73)
    var left := ceili(day.LIMIT-day.minutes)
    var label := "%02dh %02dm left"%[floori(left/60.),left%60]
    if not compact:
        c.box(Rect2(x-99,y-18,198,39))
        c.centered(Vector2(x,y+15),"Loop %d    ·    "%(j.learning.loops+1)+label,RED if left<=60 else PALE,11)
        y-=6
    else:
        c.text_at(Vector2(x+102,y+4),label,PALE,10)
    for i in 2:
        var start := x-88+i*88
        c.draw_rect(Rect2(start,y-2,88,5),Color("455a7d"))
        c.draw_rect(Rect2(start,y-2,29,5),Color("d9944f"))
        c.draw_rect(Rect2(start+73,y-2,15,5),Color("d9944f"))
    for i in 9: c.draw_rect(Rect2(x-88+i*22,y-3,1,7),PALE)
    var p := Vector2(x-88+roundf(day.minutes/day.LIMIT*176),y)
    c.draw_circle(p,8,NIGHT)
    if day.phase()<.25 or day.phase()>=.75:
        c.draw_circle(p,6,Color("afe5ff"))
        c.draw_circle(p+Vector2(3,-2),5,NIGHT)
    else:
        for i in 8:
            var a := Vector2.from_angle(i*PI/4.)
            c.draw_line(p+(a*6).round(),p+(a*8).round(),GOLD,1.)
        c.draw_circle(p,5,GOLD)
        c.draw_circle(p,3,PALE)

static func skip_box(size: Vector2) -> Rect2:
    return Rect2(size.x-144,12,132,40)

static func ending(c: Node2D, size: Vector2) -> void:
    var j = c.route.journey
    var p := (size*.5).round()
    if j.bound() and c.death_age<Pendant.RETURN_TIME:
        # Show the exact fatal pose briefly before the stone takes over.
        # The clock has stopped and there are no more simulation steps.
        var fatal: bool = c.route.field_battle() and j.day.hp==0
        if not fatal or c.death_age>=.14: Pendant.parting(c,size,j.player,c.death_age)
        var skip := skip_box(size)
        c.box(skip)
        c.centered(skip.get_center()+Vector2(0,5),"Skip & wake" if c.touch else "E / A   Skip & wake",GOLD,13)
        var last: String = j.day.ending
        if "amulet_remove" in j.facts: last = Amulet.book.remove.last
        if "amulet_vane" in j.facts: last = Amulet.book.contacts.vane.last
        c.centered(p+Vector2(0,119),last,PALE,13)
        return
    c.draw_rect(Rect2(Vector2.ZERO,size),Color("0b1122c8"))
    c.box(Rect2(p-Vector2(205,96),Vector2(410,192)))
    c.centered(p-Vector2(0,67),"L O O P    %d"%(j.learning.loops+1),SEA,12)
    c.draw_string(TITLE,p-Vector2(195,32),j.day.ending,HORIZONTAL_ALIGNMENT_CENTER,390,26,GOLD)
    c.centered(p-Vector2(0,4),"Lessons remembered",PALE,13)
    var lessons := "Swordplay %d   ·   Tracking %d   ·   Mycology %d"%[j.learning.points("sword",j.facts),j.learning.points("tracking",j.facts),j.learning.points("fungi",j.facts)]
    if Amulet.sense(j.learning.memory)>0: lessons+="   ·   Sense %d"%j.learning.points("magic_sense",j.facts)
    if c.route.duel and c.route.duel.foe==Duel.SENTRY:
        lessons = "Swordplay  %d/100     ·     Sentry familiarity  %d/100"%[j.learning.points("sword",j.facts),j.learning.familiarity()]
    c.centered(p+Vector2(0,18),lessons,SEA,12)
    var hint := "I can read the hours now." if j.learning.loops+1==j.day.REVEAL else ("The amulet calls me back to the oak." if j.bound() else "I will wake in the orchard.")
    if c.route.duel and c.route.duel.foe==Duel.BANDIT:
        hint = "Their opening   %d / 4   ·   I need a quiet way in."%int(j.learning.memory.get("bandit_reads",0))
    c.centered(p+Vector2(0,40),hint,PALE,12)
    c.centered(p+Vector2(0,73),"Tap to wake" if c.touch else ("E   ·   Wake at the oak" if j.bound() else "E   ·   Wake in the orchard"),GOLD,15)

static func meter(c: Node2D, p: Vector2, amount: float, color: Color, width := 155) -> void:
    var n := roundi(width*clampf(amount,0.,1.))
    c.draw_rect(Rect2(p-Vector2.ONE,Vector2(width+2,8)),Color("070e21"))
    c.draw_rect(Rect2(p,Vector2(n,6)),color.darkened(.32))
    c.draw_rect(Rect2(p,Vector2(n,4)),color)
    c.draw_rect(Rect2(p,Vector2(n,1)),color.lightened(.5))

# Keep speech below the weapons and above the progression meters.
# The centre of the screen stays available for damage and detection cues.
const SPEECH_SIZE := 15
const SPEECH_WIDTH := 398

static func sentry_caption(c: Node2D, size: Vector2, key: String) -> void:
    if key.is_empty(): return
    var words: String = Duel.Lessons.book.sentry[key].text
    var width := ceili(ThemeDB.fallback_font.get_string_size(words,HORIZONTAL_ALIGNMENT_LEFT,-1,SPEECH_SIZE).x)
    var half := ceili((width+100)*.5)
    var left := roundf(size.x*.5)-half
    var y := size.y-98.
    c.box(Rect2(left,y,half*2,36))
    c.draw_string(TITLE,Vector2(left+13,y+24),"Sentry",HORIZONTAL_ALIGNMENT_LEFT,61,19,GOLD)
    c.draw_rect(Rect2(left+73,y+8,1,20),Color("ae8758"))
    c.text_at(Vector2(left+85,y+23),words,PALE,SPEECH_SIZE)

static func combat(c: Node2D, size: Vector2) -> void:
    var d: Duel = c.route.duel
    var j = c.route.journey
    var curtain := roundf((1.-smoothstep(0.,d.INTRO,d.time))*size.y*.5)
    for y in [0.,size.y-curtain]:
        c.draw_rect(Rect2(0,y,size.x,curtain),NIGHT)
    var x := size.x-188
    var mid := size.x*.5
    for base in [12,x]:
        c.box(Rect2(base,11,176,73))
    c.draw_string(TITLE,Vector2(22,32),j.hero,HORIZONTAL_ALIGNMENT_LEFT,112,20,GOLD)
    c.text_at(Vector2(132,31),"%d / 6"%j.day.hp,PALE,12)
    meter(c,Vector2(22,39),j.day.hp/6.,RED)
    c.text_at(Vector2(22,61),"Stamina    %d / 10"%floori(d.stamina),SEA,11)
    meter(c,Vector2(22,68),d.stamina/10.,SEA)
    var danger := d.incoming<.68 and d.health>0
    var enemy := "Bandit" if d.foe==Duel.BANDIT else ("Sentry" if d.foe==Duel.SENTRY else "Wild boar")
    c.draw_string(TITLE,Vector2(x+10,32),enemy,HORIZONTAL_ALIGNMENT_LEFT,112,20,GOLD)
    c.text_at(Vector2(x+121,31),"%d / %d"%[d.health,d.maximum],PALE,12)
    meter(c,Vector2(x+10,39),float(d.health)/d.maximum,RED)
    var cue := ("Charge" if d.foe==Duel.BOAR else "Spear thrust")+"     %.1f s"%d.incoming
    c.text_at(Vector2(x+10,61),"Defeated" if d.health==0 else cue,RED if danger else PALE,11)
    meter(c,Vector2(x+10,68),1.-d.incoming/d.interval,RED if danger else GOLD)
    if d.linger>0:
        var w := 110 if d.feedback.length()>17 else 61
        c.box(Rect2(mid-w,64,2*w,26))
        c.centered(Vector2(mid,82),d.feedback,PALE,13)
    sentry_caption(c,size,d.sentry_line())
    var y := size.y-49
    var half := 254 if d.foe==Duel.SENTRY else 162
    var left := mid-half+14
    c.box(Rect2(mid-half,y,half*2,37))
    c.text_at(Vector2(left,y+16),j.learning.summary("sword",j.facts),GOLD,12)
    meter(c,Vector2(left,y+23),j.learning.points("sword",j.facts)/100.,GOLD,140)
    if d.foe==Duel.SENTRY:
        var right := mid+71
        c.text_at(Vector2(right,y+16),"Sentry familiarity   %d / 100"%j.learning.familiarity(),SEA,12)
        meter(c,Vector2(right,y+23),j.learning.familiarity()/100.,SEA,169)
    var move := "Ready"
    if d.result!="": move = "More guards!" if d.foe==Duel.BANDIT else "Victory"
    elif d.counter>0.: move = "Riposte"
    elif d.guarding: move = "Parry"
    elif d.swinging:
        if d.landed: move = "Recovering"
        else:
            var name := "Power Slash" if d.power else "Cut"
            move = "%s   ·   %.1f s"%[name,maxf(0.,d.span*d.CONTACT-d.age)]
    c.centered(Vector2(left+208,y+23),move,PALE,12)
