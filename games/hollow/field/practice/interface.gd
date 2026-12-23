extends RefCounted
## Draw in the same 640 x 360 coordinate system as the field HUD.
const GOLD := Color("ffda89")
const SEA := Color("93e9d6")
const RED := Color("ff7766")
const PALE := Color("fff5df")
const NIGHT := Color("14223b")
const TITLE := preload("res://field/type/Almendra-Bold.ttf")
const Duel := preload("res://field/practice/duel.gd")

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

static func ending(c: Node2D, size: Vector2) -> void:
    var j = c.route.journey
    var p := (size*.5).round()
    c.draw_rect(Rect2(Vector2.ZERO,size),Color("0b1122c8"))
    c.box(Rect2(p-Vector2(205,96),Vector2(410,192)))
    c.centered(p-Vector2(0,67),"L O O P    %d"%(j.learning.loops+1),SEA,12)
    c.draw_string(TITLE,p-Vector2(195,32),j.day.ending,HORIZONTAL_ALIGNMENT_CENTER,390,26,GOLD)
    c.centered(p-Vector2(0,4),"Lessons remembered",PALE,13)
    c.centered(p+Vector2(0,18),"Sword  %d      Tracking  %d      Mycology  %d"%[j.learning.sword,j.tracking(),j.learning.fungi],SEA,14)
    var hint := "I can read the hours now." if j.learning.loops+1==j.day.REVEAL else "The orchard waits. My wounds and belongings fade."
    c.centered(p+Vector2(0,40),hint,PALE,12)
    c.centered(p+Vector2(0,73),"Tap to wake" if c.touch else "E   ·   Wake in the orchard",GOLD,15)

static func meter(c: Node2D, p: Vector2, amount: float, color: Color, width := 155) -> void:
    var n := roundi(width*clampf(amount,0.,1.))
    c.draw_rect(Rect2(p-Vector2.ONE,Vector2(width+2,8)),Color("070e21"))
    c.draw_rect(Rect2(p,Vector2(n,6)),color.darkened(.32))
    c.draw_rect(Rect2(p,Vector2(n,4)),color)
    c.draw_rect(Rect2(p,Vector2(n,1)),color.lightened(.5))

static func combat(c: Node2D, size: Vector2) -> void:
    var d: Duel = c.route.duel
    var j = c.route.journey
    var x := size.x-188
    var mid := size.x*.5
    for base in [12,x]:
        c.box(Rect2(base,11,176,73))
    c.draw_string(TITLE,Vector2(22,32),"Kestrel",HORIZONTAL_ALIGNMENT_LEFT,112,20,GOLD)
    c.text_at(Vector2(132,31),"%d / 6"%j.day.hp,PALE,12)
    meter(c,Vector2(22,39),j.day.hp/6.,RED)
    c.text_at(Vector2(22,61),"Stamina    %d / 10"%floori(d.stamina),SEA,11)
    meter(c,Vector2(22,68),d.stamina/10.,SEA)
    var danger := d.incoming<.68
    c.draw_string(TITLE,Vector2(x+10,32),"Sentry" if d.foe==Duel.SENTRY else "Wild boar",HORIZONTAL_ALIGNMENT_LEFT,112,20,GOLD)
    c.text_at(Vector2(x+121,31),"%d / %d"%[d.health,d.maximum],PALE,12)
    meter(c,Vector2(x+10,39),float(d.health)/d.maximum,RED)
    var cue := ("Spear thrust" if d.foe==Duel.SENTRY else "Charge")+"     %.1f s"%d.incoming
    c.text_at(Vector2(x+10,61),"Guard now!" if danger else cue,RED if danger else PALE,11)
    meter(c,Vector2(x+10,68),1.-d.incoming/d.interval,RED if danger else GOLD)
    if d.linger>0:
        var w := 110 if d.feedback.length()>17 else 61
        c.box(Rect2(mid-w,64,2*w,26))
        c.centered(Vector2(mid,82),d.feedback,PALE,13)
    var y := size.y-91
    c.box(Rect2(mid-274,y,548,82))
    var skill: int = j.learning.sword
    c.text_at(Vector2(mid-259,y+18),"Swordsmanship    %d / 12"%skill,GOLD,12)
    var state := "Ready"
    if d.move==Duel.GUARD: state = "Guarding"
    elif d.move!=-1: state = "Recover" if d.landed else "Wind-up"
    c.text_at(Vector2(mid+29,y+18),state,PALE,11)
    meter(c,Vector2(mid+103,y+11),d.age/d.span if d.move>=0 else 1.,SEA)
    var unlock: bool = "slash" in j.learning.memory
    var keys := ["E","Q","R","Esc"]
    var names := ["Cut","Guard","Power Slash","Retreat"]
    var details := ["1 min","1 min","2 min" if unlock else "Locked","3 min"]
    for i in 4:
        var b: Rect2 = c.method_box(i)
        b.position.y+=7
        var active := d.move==i
        var tint := SEA if i==1 and danger else (GOLD if active else PALE)
        if i==2 and not unlock: tint = Color("8798a8")
        c.draw_rect(b,Color("305259") if active else Color("132636"))
        c.draw_rect(b,tint,false,1)
        var label: String = names[i] if c.touch else keys[i]+"   "+names[i]
        c.draw_string(TITLE,b.position+Vector2(0,19),label,HORIZONTAL_ALIGNMENT_CENTER,b.size.x,16,tint)
        c.centered(b.get_center()+Vector2(0,13),details[i],tint,10)
