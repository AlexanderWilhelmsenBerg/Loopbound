extends RefCounted
## Draw the same quarry in the clearing, through the bow and during a duel.
const Hunt := preload("res://field/practice/hunt.gd")
const Art := Hunt.Art
const Blade := preload("res://field/story/blades.png")
const GOLD := Color("ffdc8a")
const PALE := Color("fff2d0")
const GREEN := Color("96f9ce")
const INK := Color("140f20")
const STOPS := Hunt.STOPS

static func buttons(j: RefCounted, s: Dictionary) -> Array:
    match s.get("phase",""):
        "stalk":
            return [[Rect2(16,295,188,52),"Step  ·  1 min" if s.cover<3 else "Last hide",s.cover<3 and s.move==0.],
                [Rect2(219,295,195,52),"Draw bow" if s.cover else "Reach cover",s.cover>0 and s.move==0.],
                [Rect2(429,295,195,52),"Sneak  ✓" if s.get("quiet",true) else "Walk  ·  Louder",s.cover<3 and s.move==0.]]
        "aim": return [[Rect2(392,292,225,55),"Shoot  ·  1 min"]]
        "result": return [[Rect2(205,295,230,52),"Return to the Hollow",s.age>=.6]]
        "": return [[Rect2(12,295,135,52),"Look closer"],[Rect2(153,295,122,52),"Leave"],
            [Rect2(281,295,168,52),"Swordplay"],[Rect2(455,295,173,52),"Hunt  ·  Bow" if "weak_bow" in j.facts else "Bow needed","weak_bow" in j.facts]]
    return []

static func draw(c: Node2D, r: RefCounted, s: Dictionary) -> void:
    match s.phase:
        "stalk": stalk(c,r.journey,s)
        "aim","flight": sight(c,r.journey,s)
        "melee": melee(c,r,s)
        "result": outcome(c,r.journey,s)

static func bush(c: Node2D, p: Vector2, index: int, scale: float) -> void:
    var src := Rect2(242,209,188,111)
    Art.shade(c,p-Vector2(0,2),66.*scale)
    for k in 3:
        var size := (Vector2(106,66)*scale*(1. if k==0 else .62)).round()
        var root := p+Vector2([0,-42,42][k]*scale,(-4 if k==0 else 0)*scale)
        var tint := Color("aacf82") if (index+k)%2 else Color("99b390")
        c.draw_texture_rect_region(Art.Crown,Rect2((root-Vector2(size.x*.5,size.y)).round(),size),src,tint)

static func stalk(c: Node2D, j: RefCounted, s: Dictionary) -> void:
    var quiet := Hunt.attention(s,j.learning.memory)
    var alert := quiet<=0.
    var moving: bool = s.move>0.
    var p := Hunt.feet(s)
    var frame := int(s.age*10.)%16 if moving else 0
    var foot := Hunt.QUARRY
    var cue := "Feeding   ·   Step now" if quiet>Hunt.stride(s) else ("Watching   ·   Stay still" if alert else "Ears up   ·   Wait")
    if s.cover==3: cue="In cover   ·   Draw bow"
    elif not s.get("quiet",true) and foot.distance_to(STOPS[s.cover+1])<Hunt.sound(s,j.learning.memory): cue="Too loud   ·   Sneak"
    if Hunt.Sense.active(j):
        Hunt.Sense.draw_fan(c,Hunt.sight(foot,alert))
        for n in 5:
            var at := foot+Vector2(17+n*16,17+(n%2)*6)
            Art.print_mark(c,at,s.animal,GOLD)
            Hunt.Sense.shimmer(c,at,s.age)
    Hunt.Sense.ring(c,p,Hunt.sound(s,j.learning.memory),s.get("quiet",true),moving)
    Art.shade(c,p,16)
    c.draw_texture_rect_region(Art.Actor.ACTIONS[j.player],Rect2(p.round()-Vector2(32,56),Vector2(64,64)),Rect2(frame*64,128,64,64))
    for i in range(1,4):
        var hide_at: Vector2 = STOPS[i]
        bush(c,hide_at+Vector2(0,5),i,.48)
        if i==s.cover+1: c.label(hide_at.x,hide_at.y-43,"▼",16,GOLD,42)
    quarry(c,s,foot,alert)
    c.heading("Hunting     ·     "+Hunt.animal(s).name,"Step while it feeds. Brush hides you. Keep your sound ring clear.")
    var left := quiet if not alert else quiet+2.15
    var mark := GREEN if quiet>Hunt.STEP else GOLD
    c.panel(Rect2(375,82,158,28))
    c.label(454,101,"Watching" if alert else ("Feeding" if quiet>Hunt.stride(s) else "Ears up"),14,mark,150)
    c.draw_rect(Rect2(375,111,158,4),INK)
    c.draw_rect(Rect2(375,111,158.*clampf(left/(2.15 if alert else 2.65+Hunt.mark(j.learning.memory)*.075),0.,1.),4),mark)
    c.panel(Rect2(63,249,514,35))
    c.label(320,272,"Cover  %d / 3     ·     %d m     ·     %s"%[s.cover,Hunt.RANGE[s.cover],cue],16,mark,500)

static func quarry(c: Node2D, s: Dictionary, foot: Vector2, alert: bool) -> void:
    Art.animal(c,s.animal,foot,0. if alert else s.get("age",0.),false,not alert)

static func dot(c: Node2D, p: Vector2) -> void:
    for delta in [Vector2.RIGHT,Vector2.DOWN,Vector2.LEFT,Vector2.UP]:
        c.draw_line(p+delta*7,p+delta*13,INK,3)
        c.draw_line(p+delta*7,p+delta*13,PALE,1)
    c.draw_circle(p,5,INK)
    c.draw_circle(p,4,Color("ff2929"))
    c.draw_circle(p-Vector2.ONE,1,Color("ffe0cb"))

static func bow(c: Node2D, sightline: Vector2, drawn: bool) -> void:
    var root := Hunt.ORIGIN
    var aim := (sightline-root).normalized()
    var limb := PackedVector2Array([Vector2(97,337),Vector2(130,316),Vector2(159,288),Vector2(180,277),root,Vector2(300,289),Vector2(327,308),Vector2(361,339)])
    var nock := (root-aim*76.).round() if drawn else Vector2(224,338)
    for end in [limb[0],limb[-1]]: c.draw_line(end,nock,PALE,1.)
    c.draw_polyline(limb,INK,11.)
    c.draw_polyline(limb,Color("8f492b"),7.)
    c.draw_polyline(limb,Color("ffb259"),2.)
    for i in 8:
        var x := root+Vector2(4*i-16,-3+floori(i/2.))
        c.draw_line(x+Vector2.UP*6,x+Vector2(-2,7),Color("512338") if i%2 else Color("ad6940"),5.)
    if drawn:
        var tip := (root+aim*36.).round()
        c.draw_line(nock,tip,INK,6)
        c.draw_line(nock,tip,Color("edaf60"),3)
        c.draw_colored_polygon(PackedVector2Array([tip+aim*8.,tip-aim*6.+aim.orthogonal()*6.,tip-aim*6.-aim.orthogonal()*6.]),Color("d4f6ff"))

static func sight(c: Node2D, j: RefCounted, s: Dictionary) -> void:
    var drawn: bool = s.phase=="aim"
    var t: float = s.age if drawn else s.release+s.age
    var rect := Hunt.target(s,t)
    var p: Vector2 = Hunt.dot(s,j.learning.memory) if drawn else s.shot
    var name: String = Hunt.animal(s).name
    c.heading("%s     ·     %d m     ·     Weak bow"%[name,Hunt.RANGE[s.cover]],
        "Drag to aim. Hold above the animal. Longer shots drop farther." if drawn else "Arrow in flight")
    Art.shade(c,Vector2(rect.get_center().x,rect.end.y),rect.size.x*.42)
    c.draw_texture_rect(Art.closeup(s.animal,t),rect,false)
    for side in [-1,1]:
        bush(c,Vector2(320+side*258,344),1+side,1.64)
    bow(c,p,drawn)
    dot(c,p)
    if drawn:
        c.panel(Rect2(22,294,166,50))
        c.label(105,325,j.learning.summary("hunting",j.facts),16,PALE,154)
    else:
        var tip := Hunt.arrow(s,s.age)
        for k in range(1,10):
            var from := Hunt.arrow(s,s.age-k*.024)
            var to := Hunt.arrow(s,s.age-(k-1)*.024)
            c.draw_line(from,to,Color(1.,.85,.47,1.-k*.09),2.)
        var end := Hunt.arrow(s,s.age-.095)
        c.draw_line(end,tip,INK,5.)
        c.draw_line(end,tip,GOLD,2.)
        c.draw_circle(tip,3.,PALE)

static func melee(c: Node2D, r: RefCounted, s: Dictionary) -> void:
    var d = r.duel
    var t: float = d.blade_time()
    var push := smoothstep(-.28,0.,t)*(1.-smoothstep(.08,.41,t))
    var charge := smoothstep(.30,0.,d.incoming) if d.incoming<.30 else 1.-smoothstep(0.,.32,d.interval-d.incoming)
    var foot := Vector2(226.+push*((71. if s.animal==0 else 89.)-charge*69.)-d.hurt*24.,224).round()
    var quarry := Vector2(386.-charge*93.+d.flash*34.,221).round()
    c.heading("Swordplay     ·     "+Hunt.animal(s).name,
        "%s    %d HP       ·       %s    %d / %d HP"%[r.journey.hero,r.journey.day.hp,Hunt.animal(s).name,d.health,d.maximum])
    Art.shade(c,foot,32.)
    c.draw_texture_rect_region(Blade,Rect2(foot-Vector2(52,114),Vector2(128,128)),Rect2(d.blade_frame()*64,r.journey.player*64,64,64))
    if d.finish<.55:
        Art.animal(c,s.animal,quarry+Vector2.RIGHT*roundf(d.finish*72.),s.age)
    if d.flash>0.:
        var pos := quarry+Vector2(-25,-31)
        for i in 9:
            var ray := Vector2.from_angle(TAU*i/9.)
            c.draw_line(pos+ray*(.24-d.flash)*67.,pos+ray*21.,GOLD,2.)
    c.panel(Rect2(174,250,292,40))
    c.label(320,276,d.feedback if d.linger>0. else ("Power Slash" if d.power else "Cut"),18,GOLD,280)

static func outcome(c: Node2D, j: RefCounted, s: Dictionary) -> void:
    if s.reason in ["hit","miss"] and s.age<.32:
        var last := s.duplicate()
        last.age = Hunt.flight(s)
        sight(c,j,last)
        var end := Hunt.arrow(s,last.age)
        c.draw_arc(end,4.+s.age*75.,0.,TAU,24,GREEN if s.reason=="hit" else GOLD,2.)
        return
    var caught: bool = s.reason in ["hit","sword"]
    var title: String = {"sword":"Sword victory","hit":"Clean shot","seen":"Spotted","heard":"Heard","miss":"Missed"}[s.reason]
    var tip := "Hunt recorded in your notes." if caught else "It fled. Pick up the trail again in the Hollow."
    if s.reason=="heard": tip="It heard a footfall and fled. Sneak to keep the sound ring clear."
    if s.reason=="seen": tip="It saw you and fled. Wait behind brush until it turns away."
    if s.reason=="miss":
        var hit := Hunt.arrow(s,Hunt.flight(s))
        var rect := Hunt.target(s,s.release+Hunt.flight(s))
        tip = "The arrow went wide. The animal fled."
        if hit.y>=rect.end.y: tip="Too low. Aim higher at this distance. The animal fled."
        elif hit.y<rect.position.y: tip="Too high. Allow less for the drop. The animal fled."
    c.heading(title+"     ·     "+Hunt.animal(s).name,tip)
    Art.hero(c,j.player,Vector2(210,211),2,false,s.age)
    if caught:
        if s.reason=="hit" and s.age<.4:
            Art.animal(c,s.animal,Vector2(393,201),s.age)
            c.draw_arc(Vector2(375,178),6.+s.age*92.,0.,TAU,28,Color(1.,.89,.54,1.-s.age*2.5),3)
        else:
            Art.print_mark(c,Vector2(388,196),s.animal,GOLD)
            c.label(388,162,"✓",29,GOLD,58)
    elif s.age<1.25:
        var fleeing: float = s.age-(.32 if s.reason=="miss" else 0.)
        var p := Vector2(416.+fleeing*350.,215.-absf(sin(fleeing*14.))*16.)
        c.draw_set_transform(p.round(),0.,Vector2(-1.,1.))
        var tex := Art.texture(s.animal)
        var size := tex.get_size()*3
        c.draw_texture_rect(tex,Rect2(-Vector2(size.x*.5,size.y),size),false)
        c.draw_set_transform(Vector2.ZERO)
    var m: Dictionary = j.learning.memory
    var line: String = j.learning.summary("sword" if s.reason=="sword" else "hunting",j.facts)
    if s.reason!="sword" and s.credit>0:
        line+="   (+%d)"%(j.learning.points("hunting",j.facts)-j.learning.threshold("hunting",Hunt.mark(m)-s.credit))
    if s.reason!="sword" and Hunt.mark(m)==6 and Hunt.limit(m)==6: line+="     ·     Return to Toren"
    c.panel(Rect2(80,238,480,46))
    c.label(320,267,line,16,GREEN,468)
