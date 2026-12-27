extends RefCounted
## The Aseprite poses include hands, chain and stone. Only the light is additive.
const CLASP := preload("res://field/story/clasp.png")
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

# Search dips to the ground and comes up with the stone in hand.
# Wear starts with that hand, ducks beneath the chain and tucks it away.
static func pose(binding: bool, t: float) -> int:
    if not binding:
        if t<.09: return 7
        if t<.14: return 8
        if t<.20: return 9
        if t<.42: return 10
        if t<.58: return 0
        if t<.66: return 11
        if t<.73: return 12
        return 1
    if t<.12: return 1
    if t<.28: return 2
    if t<.38: return 3
    if t<.48: return 4
    if t<.60: return 5
    if t<.83: return 6
    return 7

static func glimmer(c: Node2D, binding: bool, t: float) -> void:
    if not binding or t<.60 or t>=.96: return
    var strength := sin(PI*(t-.60)/.36)
    var p := Vector2(0,-26)
    for i in 6:
        c.draw_circle(p,2+i*1.7,Color(.19,1.,.54,.055*strength))
