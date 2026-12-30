extends RefCounted
## Tiny native sprites in the field light pass. Quay birds perch on the tops
## of the modelled piles. Hens forage in short arcs in the barn's straw.
const INK := Color("342434")
const HONEY := Color("ffb237")
const CREAM := Color("ffefc5")
const RUSSET := Color("ca5526")
const BROWN := Color("7f392a")
const WING := Color("8a99b0")

static func bird(c: Node2D, foot: Vector2, side: int, t: float, hen: bool, walking: bool, pale := false) -> void:
    var step := roundf(sin(t*12.)) if walking else 0.
    var peck := smoothstep(.66,.98,sin(t*3.6+sin(t*1.3))) if not walking else 0.
    var white := not hen or pale
    var plume := CREAM if white else RUSSET
    var wing := WING if not hen else (Color("dba571") if white else BROWN)
    c.draw_set_transform(foot.round(),0.,Vector2(side,1))
    for x in [-2,2]:
        var dx := signi(x)*step
        c.draw_rect(Rect2(x+dx,-5,1,5),BROWN)
        c.draw_rect(Rect2(x+dx,-1,3,1),HONEY)
    var y := -9.+absf(step)
    c.draw_rect(Rect2(-7,y,14,5),INK)
    c.draw_rect(Rect2(-5,y-2,11,9),INK)
    c.draw_rect(Rect2(-6,y,12,4),plume)
    c.draw_rect(Rect2(-4,y-1,9,7),plume)
    if hen:
        c.draw_rect(Rect2(-9,y-5,3,7),INK)
        c.draw_rect(Rect2(-8,y-2,4,6),BROWN)
    else:
        c.draw_rect(Rect2(-11,y-2,7,3),INK)
    c.draw_rect(Rect2(-7,y-1,9,3),wing)
    c.draw_rect(Rect2(-5,y+1,6,3),wing)
    c.draw_rect(Rect2(-5,y,5,1),CREAM if hen else Color("dbe2eb"))
    var u := 3.+roundf(peck*4.)
    var v := y-5.+roundf(peck*9.)
    c.draw_rect(Rect2(u-1,v,7,7),INK)
    c.draw_rect(Rect2(u,v+1,5,7),plume)
    c.draw_rect(Rect2(u+3,v+2,1,2),INK)
    c.draw_rect(Rect2(u+5,v+4,4,2),HONEY)
    c.draw_rect(Rect2(u+5,v+6,3,1),BROWN)
    if hen:
        c.draw_rect(Rect2(u,v-2,5,3),Color("df2e24"))
        c.draw_rect(Rect2(u+2,v-3,2,2),Color("ff5a27"))
        c.draw_rect(Rect2(u+4,v+6,2,3),RUSSET)
    c.draw_set_transform(Vector2.ZERO)

const BellView := preload("res://field/bell_view.gd")

static func visit(c: Node2D,town: Node2D,t: float,night: float) -> void:
    if night>.7: return
    var slope: BellView = town.slope
    var view: Rect2 = town.bounds.grow(104 if slope else 24)
    for pile: Vector2 in [Vector2(241,3141),Vector2(385,3258)]:
        if not view.has_point(pile): continue
        var cap := Vector3(pile.x,21.*.42,pile.y-21.*.84)
        if slope: cap = Vector3(pile.x,slope.map.elevation_at(pile),pile.y)+BellView.POST*21.
        var foot: Vector2 = town.bounds.position+town.lens.unproject_position(cap)
        bird(c,foot,1 if pile.x<300 else -1,t+pile.x,false,false)
    for p: Vector2 in [Vector2(550,469),Vector2(617,489),Vector2(1048,470),Vector2(784,988)]:
        if not view.has_point(p): continue
        var phase := fposmod(t*.125+p.x*.073,1.)
        var out := phase<.5
        var weight := smoothstep(0.,.27,fmod(phase,.5))
        var stride := weight if out else 1.-weight
        var at := (p+Vector2(36.*stride-18.,sin(stride*3.)*6.)).round()
        if slope: at = slope.project(at).round()
        c.draw_rect(Rect2(at-Vector2(8,2),Vector2(16,4)),Color("4b283679"))
        bird(c,at,1 if out else -1,t+p.x,true,weight>0. and weight<1.,p.x==617)
