extends Node2D
## Pixel choreography in the actual clearing. Positions are heel anchors.
## Contact, recoil and the sword trail use the simulation's impact frame.
const Route := preload("res://field/route.gd")
const Duel := Route.Duel
const Signs := preload("res://field/practice/signs.gd")
const Spear := preload("res://field/practice/spear.gd")
const HERO := preload("res://field/story/blades.png")
const GOLD := Color("ffbf54")
const LIGHT := Color("fff8cb")
const STEEL := Color("9ccee2")
var route: Route
var lighting: Node2D
var enemy: Texture2D

func setup(r: Route, light: Node2D) -> void:
    route = r
    lighting = light
    enemy = Spear.sheet()
    texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
    z_index = 7

func stroke(a: Vector2, b: Vector2, width: int, color: Color) -> void:
    draw_line(a.round(),b.round(),color,width,false)

func shadow(foot: Vector2, sheet: Texture2D, src: Rect2, pivot: Vector2) -> void:
    draw_set_transform(foot,0,Vector2(1,.28))
    draw_circle(Vector2.ZERO,16,Color("180e28a1"))
    draw_set_transform(Vector2.ZERO)
    lighting.cast_shadows(self,foot,foot,sheet,src,pivot)

func burst(p: Vector2, left: float, color: Color) -> void:
    if left<=0.: return
    for i in 10:
        var ray := Vector2.from_angle(TAU*i/10.+.23)
        var l := (1.-left)*(18+i%3*5)
        stroke(p+ray*l,p+ray*(l+11*left),2 if i%2 else 1,LIGHT if i%3 else color)

func scuff(foot: Vector2, age: float, side: float) -> void:
    if age<0 or age>=.26: return
    var f := age/.26
    for i in 6:
        var p := foot+Vector2(side*(i*2+f*(11+i*2)),-sin(PI*f)*(3+i%3*3))
        draw_rect(Rect2(p.round(),Vector2(2 if i%2 else 1,1)),Color(1.,.79,.5,.85*(1.-f)))

func fighter(d: Duel, feet: Vector2, distance: float) -> void:
    var body := d.blade_frame()
    var t := d.blade_time()
    var drive := smoothstep(-.27,0.,t)*(1.-smoothstep(.085,.39,t))
    # Let the spear clear the face before stepping inside its reach.
    if d.guarding: drive = smoothstep(-.125,0.,t)
    var wind := smoothstep(-.67,-.36,t)*(1.-smoothstep(-.32,-.1,t))
    var recoil := sin(PI*d.hurt/.32)
    var step := 0.
    if d.swinging and d.span>=3.:
        step = smoothstep(-1.5,-1.18,t)*(1.-smoothstep(-.81,-.55,t))
    # In a simultaneous exchange a recoil must not cancel the sword's reach.
    feet.x+=roundf(distance*drive+5.*step-5.*wind-8.*recoil*(1.-drive))
    feet.y+=roundf(wind+2.*recoil-sin(step*PI)*2.)
    var src := Rect2(body*64,route.journey.player*64,64,64)
    var pivot := Vector2(26,57)
    shadow(feet,HERO,src,pivot)
    scuff(feet+Vector2(-10,0),t,-1.)
    if d.power and d.swinging and body in [9,10,11,12]:
        for k in 3:
            draw_arc(feet+Vector2(10,-35),25+k*2,-1.33,.62,16,Color(1,.75,.25,.85-k*.19),2)
    draw_texture_rect_region(HERO,Rect2(feet-pivot,src.size),src)
    burst(feet+Vector2(7,-23),d.hurt/.32,Color("ff5436"))
    burst(feet+Vector2(24,-30),d.counter/.36,STEEL)

func arrival(d: Duel) -> float:
    var ago := d.interval-d.incoming
    if ago<.37 and d.time>d.INTRO+.37: return 1.-smoothstep(.04,.37,ago)
    return smoothstep(.20,0.,d.incoming)

func opponent(d: Duel, feet: Vector2, pose: int) -> void:
    var prep := smoothstep(.85,.12,d.incoming)*(1.-smoothstep(.23,0.,d.incoming))
    var attack := arrival(d)
    var kick := sin(PI*d.flash/.24)
    var boar := d.foe==Duel.BOAR
    if boar:
        if d.finish>.55: return
        feet.x+=roundf(8*prep+kick*6-attack*61+smoothstep(0.,.55,d.finish)*53.)
        var tex := Signs.boar()
        shadow(feet,tex,Rect2(Vector2.ZERO,tex.get_size()),Vector2(19,22))
        var h := 31+roundf(sin(d.time*6)*1.1-3*prep)
        draw_texture_rect(tex,Rect2(feet.x-27,feet.y-h,54,h),false)
    else:
        var src := Spear.source(pose)
        var pivot := Vector2(Spear.PIVOT)
        feet.x+=roundf(kick*5.-Spear.stride(pose)+smoothstep(.04,.4,d.finish)*9.)
        var sheet := Spear.sheet(true) if d.foe==Duel.BANDIT else enemy
        if d.foe==Duel.BANDIT and d.finish>.12:
            var fall := smoothstep(.12,.53,d.finish)
            var opacity := 1.-smoothstep(.62,1.24,d.finish)
            draw_set_transform(feet+Vector2(-12*fall,-8*fall),roundf(fall*6.)*PI/12.)
            draw_texture_rect_region(sheet,Rect2(-pivot,src.size),src,Color(1.,1.,1.,opacity))
            draw_set_transform(Vector2.ZERO)
            scuff(feet+Vector2(20,0),d.finish-.47,1.)
            return
        shadow(feet,sheet,src,pivot)
        draw_texture_rect_region(sheet,Rect2(feet-pivot,src.size),src)
        if pose==26 and d.foe==Duel.SENTRY: scuff(feet+Vector2(-20,0),d.finish-.48,-1.)
        if pose==7:
            var tip := feet+Vector2(-40,-25)
            var length := roundf(2.+4.*sin(clampf((.55-d.incoming)/.32,0.,1.)*PI))
            for v in [Vector2.RIGHT,Vector2.UP]:
                stroke(tip-v*length,tip+v*length,1,LIGHT)
        if pose>=12 and pose<=19: scuff(feet+Vector2(13,0),d.interval-d.incoming,1.)
    if d.counter<=0.: burst(feet+Vector2(-8,-28),d.flash/.24,GOLD)

func _draw() -> void:
    var d := route.duel
    if not d: return
    var stage := route.combat_center()
    if d.foe==Duel.BANDIT:
        draw_rect(Rect2(stage-Vector2(340,180),Vector2(680,360)),Color("120e2248"))
        if d.finish>.1:
            var f := smoothstep(.1,1.6,d.finish)
            for i in 4:
                var side := -1 if i%2==0 else 1
                var at := stage+Vector2(side*lerpf(172.,74.+(i/2)*13.,f),-23+(i/2)*38.).round()
                var frame := int(d.time*14.)%12 if f<1. else 0
                draw_texture_rect_region(Spear.SCOUT,Rect2(at-Vector2(32,56),Vector2(64,64)),Rect2(64*frame,64*(24 if side<0 else 28),64,64))
    var pose := Spear.pose(d) if d.foe!=Duel.BOAR else 0
    # Blades cel 10 reaches 34 px from the heel. The watchman's near
    # shoulder is another 8 px from his centre, including the flinch.
    var reach := 63.-Spear.stride(pose)
    if d.foe==Duel.BOAR: reach = 46.-arrival(d)*37.
    if d.foe==Duel.BANDIT: reach = 57.-Spear.stride(pose)
    opponent(d,stage+Vector2(49,0),pose)
    fighter(d,stage+Vector2(-49,2),reach)
