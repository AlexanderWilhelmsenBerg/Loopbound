extends RefCounted
## Local coordinates relative to the feet. Keep the clasp, chain and light
## registered to the shirt while the hands lift the loop over the head.
const INK := Color("211833")
const SILVER := Color("bfd6cf")
const PALE := Color("e2ffd2")
const FIRE := Color("69ffae")
const Actor := preload("res://action_studio/actor.gd")
const RETURN_TIME := 2.25

# A heel-registered kneel. The floor gives way in little pieces, caught
# on the stone's orbit before they fold back to one point of light.
static func parting(c: Node2D, size: Vector2, role: int, seconds: float) -> void:
    var t := floorf(seconds*24.)/24.
    var mid := (size*.5).round()
    var fold := smoothstep(.16,.62,t)
    var drift := smoothstep(.55,1.75,t)
    var gather := smoothstep(1.45,2.16,t)
    var flash := pow(sin(PI*clampf((t-1.88)/.36,0.,1.)),4.)
    c.draw_rect(Rect2(Vector2.ZERO,size),Color("081322"))
    c.draw_set_transform(mid,0,Vector2(3,3))
    for i in 18:
        c.draw_circle(Vector2.ZERO,54-i*2,Color(.08,.52,.39,.024+.02*flash))
    for i in 48:
        var ray := Vector2.from_angle(i*TAU/48.-drift*PI*.5)
        var edge := 30.+4.*sin(t*2.)-gather*24.
        c.draw_line((ray*edge).round(),(ray*(edge+(4 if i%6==0 else 1))).round(),Color(.49,.92,.76,.28))
    var origin := Vector2(-32,-34)
    var src := Vector2(Actor.Motion.cell(Actor.Motion.offset("WalkStart"),4))*64.
    var heart := Vector2(0,-1+roundf(fold*9.)).lerp(Vector2.ZERO,drift)
    var cut := 56-roundi(drift*53.)
    # Keep the boots planted as the knees buckle. Once the stone lifts,
    # reveal a ragged edge instead of scaling or rotating the sprite.
    for x in range(8,56,3):
        var end := clampi(cut-roundi(sin(x*4.7)*drift*(1.-drift)*16.),0,56)
        var waist := 40
        var drop := roundf(fold*9.)
        if end>waist:
            var lower := Rect2(origin+Vector2(x,waist+drop),Vector2(3,(end-waist)*(16.-drop)/16.))
            c.draw_texture_rect_region(Actor.FIELD[role],lower,Rect2(src+Vector2(x,waist),Vector2(3,end-waist)))
        if end>0:
            var strip := Vector2(3,mini(waist,end))
            c.draw_texture_rect_region(Actor.FIELD[role],Rect2(origin+Vector2(x,drop),strip),Rect2(src+Vector2(x,0),strip))
    for i in 64:
        var age := clampf((t-.48-fposmod(i*.38197,1.)*.87)/.57,0.,1.)
        if age<=0.: continue
        var ray := Vector2.from_angle(i*2.4+age*1.6-gather*3.)
        var dust := Vector2(sin(i*13.)*8.,19.-fposmod(i*.38197,1.)*38.)
        var spark := dust.lerp(ray*(14+i%16),age)*(1.-gather)
        c.draw_rect(Rect2(spark.round(),Vector2(1,1+i%2)),PALE if i%3==0 else FIRE)
    jewel(c,heart,drift+flash, t<.62)
    if flash>.01: c.draw_line(Vector2(-34,0)*flash,Vector2(34,0)*flash,PALE)
    c.draw_set_transform(Vector2.ZERO)

static func jewel(c: Node2D, at: Vector2, pulse: float, small := false) -> void:
    for i in 6:
        c.draw_circle(at,3.+i*(1.9+pulse),Color(.14,.99,.52,.027+pulse*.03))
    if not small:
        c.draw_circle(at,5,INK)
        c.draw_circle(at,4,SILVER)
        c.draw_circle(at,3,Color("067259"))
    c.draw_rect(Rect2(at-Vector2(1,2),Vector2(3,5)),FIRE)
    c.draw_rect(Rect2(at-Vector2(2,1),Vector2(5,3)),FIRE)
    c.draw_rect(Rect2(at+Vector2(0,-1),Vector2(1,2)),PALE)

static func hand(c: Node2D, side: int, grip: Vector2, sink: float) -> void:
    var shoulder := Vector2(side*6,-25+sink)
    var stretch := clampf(shoulder.distance_to(grip)/19.,0.,1.)
    var elbow := (shoulder.lerp(grip,.5)+Vector2(side*(7.-5.*stretch),5.*(1.-stretch))).round()
    var cuff := elbow.lerp(grip,.28).round()
    c.draw_line(shoulder,elbow,INK,8)
    c.draw_line(shoulder,elbow,Color("14536a"),6)
    c.draw_line(shoulder-Vector2(0,2),elbow-Vector2(0,2),Color("218499"),2)
    c.draw_line(elbow,grip,INK,6)
    c.draw_line(elbow,grip,Color("854337"),4)
    c.draw_line(elbow,cuff,Color("e19c51"),4)
    c.draw_circle(grip,3,INK)
    c.draw_circle(grip,2,Color("d2814d"))
    c.draw_rect(Rect2(grip-Vector2(1,1),Vector2(3,2)),Color("ffce8e"))

static func act(c: Node2D, tex: Texture2D, src: Rect2, binding: bool, t: float) -> void:
    # Omit the resting arms. The hem stays above the planted boots as the
    # shoulders dip to retrieve the stone or duck through the silver chain.
    var sink := roundf(sin(PI*t)*(7. if not binding else 2.))
    c.draw_texture_rect_region(tex,Rect2(-32,-56+sink,64,28),Rect2(src.position,Vector2(64,28)))
    c.draw_texture_rect_region(tex,Rect2(-8,-28+sink,15,14),Rect2(src.position+Vector2(24,28),Vector2(15,14)))
    c.draw_texture_rect_region(tex,Rect2(-32,-14+sink,64,17-sink),Rect2(src.position+Vector2(0,42+sink),Vector2(64,17-sink)))
    var lift := smoothstep(.08,.44,t)
    var settle := smoothstep(.48,.79,t)
    var away := smoothstep(.72,1.,t)
    var at := Vector2(0,roundf(-18.-23.*lift+19.*settle))
    if not binding:
        at = Vector2(10,-4).lerp(Vector2(1,-20),smoothstep(.1,.75,t)).round()
    for side in [-1,1]:
        var grip := at+Vector2(side*(6.+lift*5.-settle*5.),-5)
        if binding:
            grip=grip.lerp(Vector2(side*11,-18),away).round()
            var link := grip.lerp(Vector2(side*6,-30),away)
            c.draw_line(link,at,INK,3)
            c.draw_line(link,at,SILVER,1)
        elif side<0:
            grip = Vector2(-10,-17)
        hand(c,side,grip.round(),sink)
    var pulse := sin(PI*settle*.7) if binding else lift*.35
    jewel(c,at,pulse)
    if binding and t>.56:
        for i in 12:
            var f := fposmod((t-.56)*2.8+i*.23,1.)
            var spark := at+Vector2.from_angle(i*2.4)*(8.+f*22.)-Vector2(0,f*12.)
            c.draw_rect(Rect2(spark.round(),Vector2(1,2)),Color(.68,1,.67,1.-f))

static func worn(c: Node2D, heading: int, tick: float) -> void:
    var facing := Vector2.UP.rotated(heading*PI/4.)
    if facing.y<-.1: return
    var p := Vector2(roundf(facing.x*6),-22)
    jewel(c,p,.09+.08*sin(tick*3),true)
