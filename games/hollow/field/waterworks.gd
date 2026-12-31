extends RefCounted
## The ferry is moored to the third jetty pile. The mill is the upstream
## quest mill and has a separate drive from the wheel in Bellhollow.
const EDGE := Color("251925")
const DARK := Color("492631")
const BOARD := Color("965131")
const SUN := Color("e6a653")
const LIGHT := Color("ffdb88")
const RACE := [Vector2(556,445),Vector2(579,460),Vector2(615,474),Vector2(645,492),
    Vector2(657,507),Vector2(648,533),Vector2(619,562),Vector2(590,581),Vector2(546,606),Vector2(449,615)]

static func relay(c: Node2D, j: RefCounted, t: float) -> void:
    var ferry := Vector2(858+roundf(3.*sin(t*1.5)),541+roundf(2.*sin(t*2.)))
    var restored: bool = "scroll_magitek_trial" in j.facts
    var rope := Vector2(850,484)
    c.draw_line(rope,ferry+Vector2(-36,-7),EDGE,4)
    c.draw_line(rope,ferry+Vector2(-36,-7),SUN,2)
    c.draw_set_transform(ferry)
    for i in 8:
        var y := 12+i*3
        var span := 51.-i*3.
        var start := -span+roundf(sin(t*3.+i)*6.)
        c.draw_rect(Rect2(start,y,span*2.,2),Color(.19,.12,.12,.44-i*.045))
        c.draw_rect(Rect2(start+15,y,11,1),Color(.9,.55,.27,.4-i*.035))
    # Clinker planking with raised ends, a hollow hull and three thwarts.
    for y in range(-14,18,2):
        var w := 62-maxi(0,y+10)*.52
        if y<0: w-=(-y)*.44
        w=roundf(w)
        c.draw_rect(Rect2(-w,y,2*w,2),EDGE)
        if y==-14 or y==16: continue
        var color := BOARD if y<0 else (DARK if y>=12 else Color("763b2c"))
        if y==-12 or y==0: color=SUN
        if y in [4,10]: color=DARK
        c.draw_rect(Rect2(-w+3,y,2*w-6,2),color)
        if y<0 and y>-12:
            c.draw_rect(Rect2(-w+10,y,2*w-20,2),DARK)
            for k in 7: c.draw_rect(Rect2(-38+12*k,y,3,2),Color("7b4531"))
        if y>=0 and y<16:
            for k in 5: c.draw_rect(Rect2(-44+k*17+posmod(y*13+k,9),y,6+k*2,1),Color("bc7043"))
    for side: int in [-1,1]:
        var tip := Vector2(62*side,-17)
        c.draw_line(Vector2(side*46,13),tip,EDGE,7)
        c.draw_line(Vector2(side*46,10),tip,SUN,3)
        c.draw_line(Vector2(0,3),Vector2(side*38,0),EDGE,6)
        c.draw_line(Vector2(0,2),Vector2(side*38,-1),SUN,3)
        c.draw_line(Vector2(0,1),Vector2(side*38,-2),LIGHT,1)
        c.draw_line(Vector2(side*37,0),tip,EDGE,6)
        c.draw_line(Vector2(side*37,-1),tip,SUN,3)
        c.draw_line(Vector2(side*37,-2),tip,LIGHT,1)
        c.draw_line(Vector2(0,8),Vector2(side*47,0),SUN,2)
        for x in 4: c.draw_rect(Rect2(side*(8+x*11),5-2*x,2,2),EDGE)
    for x in [-33,-8,19]:
        c.draw_rect(Rect2(x,-13,7,9),EDGE)
        c.draw_rect(Rect2(x,-13,6,6),SUN)
        c.draw_rect(Rect2(x,-13,6,1),LIGHT)
    c.draw_line(Vector2(-21,-6),Vector2(33,-18),EDGE,5)
    c.draw_line(Vector2(-21,-6),Vector2(33,-18),SUN,2)
    c.draw_line(Vector2(28,-17),Vector2(42,-20),BOARD,6)
    for x in [-26,-18]:
        c.draw_rect(Rect2(x,-22,12,16),EDGE)
        c.draw_rect(Rect2(x+1,-21,10,14),BOARD)
        c.draw_rect(Rect2(x+2,-21,7,14),Color("b17842"))
        for y in [-20,-11]:
            c.draw_rect(Rect2(x,y,12,2),DARK)
            c.draw_rect(Rect2(x+2,y,4,1),SUN)
    c.draw_set_transform(Vector2.ZERO)
    for i in 6:
        var age := fposmod(t*.6+i/6.,1.)
        var at := ferry+Vector2((46.+age*19.)*(1 if i%2 else -1),16-age*8.)
        c.draw_rect(Rect2(at.round(),Vector2(12,2)),Color(.73,1.,.88,.72*(1.-age)))
    # The small hammer answers the crossing. The flood line stops answering
    # it once Poll's replacement contact is seated.
    for i in 2:
        if restored and i==1: continue
        var p := Vector2(679,304) if i==0 else Vector2(351,301)
        var swing := maxf(0.,sin(t*2.-i*.37))**8
        var end := p+Vector2(roundf(10.*swing),9.)
        c.draw_line(p,end,DARK,3.)
        c.draw_circle(end,4,BOARD)
        c.draw_circle(end-Vector2(1,1),2,LIGHT)
        if swing>.6: c.draw_arc(end,9,0.,TAU,14,Color(1,.9,.5,.48),1.5)

static func mill(c: Node2D, j: RefCounted, t: float) -> void:
    var clear: bool = "scroll_manaControl_trial" in j.facts
    var cycle := fposmod(t*.43,4.)
    # A brief catch in the fourth turn. The inlet never stops.
    var turns := cycle if clear or cycle<3. else 3.+minf((cycle-3.)*1.45,1.)
    wheel(c,TAU*turns,t)
    if clear:
        for i in range(1,RACE.size()):
            var a: Vector2 = RACE[i-1]
            var b: Vector2 = RACE[i]
            c.draw_line(a,b,Color("2a907eb5"),6.)
            for k in 4:
                var age := fposmod(t*1.41+k*.25,1.)
                var bead := a.lerp(b,age)+Vector2(sin(k*2.+i)*2.,cos(k*2.+i)*2.)
                c.draw_rect(Rect2(bead.round(),Vector2(4,2)),Color(.74,1.,.89,.72*sin(PI*age)))
    else:
        for i in 2:
            var at := Vector2(579+i*23,396-i*3)
            c.draw_rect(Rect2(at-Vector2(10,6),Vector2(21,9)),Color("502d1c86"))
            c.draw_rect(Rect2(at-Vector2(6,9),Vector2(10,8)),Color("61312073"))
        if cycle>3.65:
            for i in 18:
                var u := fposmod((cycle-3.65)*3.-i*.018,1.)
                var drop := Vector2(544+u*(35+i),432-140.*u+105.*u*u)
                c.draw_rect(Rect2(drop.round(),Vector2(3,3)),Color(.7,.94,1.,.67))

# Correspond to the cleared race in trail.gdshader, in 1080 x 720 field units.
const HUB := Vector2(405,376)
const RADII := Vector2(43,71)
const DEPTH := Vector2(39,-4)

static func wheel(c: Node2D, phase: float, time: float) -> void:
    # Water goes over the crown from the north. All buckets descend on
    # the right. Clip the recess between paddles against the two rims.
    var rear := HUB+DEPTH
    c.draw_set_transform(rear,0.,Vector2(RADII.x/RADII.y,1.))
    c.draw_arc(Vector2.ZERO,65.,0.,TAU,48,EDGE,13.)
    c.draw_set_transform(Vector2.ZERO)
    for n in 16:
        var angle := phase+n*TAU/16.
        var a := clampf(wrapf(angle,-PI,PI)-PI/16.,-PI/2.,PI/2.)
        var b := clampf(wrapf(angle,-PI,PI)+PI/16.,-PI/2.,PI/2.)
        if a==b: continue
        var p := HUB+(Vector2.from_angle(a)*RADII).round()
        var q := HUB+(Vector2.from_angle(b)*RADII).round()
        if p==q: continue # Grazing the crown can round both ends to the same pixel.
        var sun := clampf(.43-sin(angle)*.38,.05,.92)
        c.draw_colored_polygon(PackedVector2Array([p,p+DEPTH,q+DEPTH,q]),DARK.lerp(Color("b55c30"),sun))
        for k in 4:
            var grain := (p.lerp(q,(k+1)*.18)+DEPTH*(.1*k)).round()
            c.draw_line(grain,grain+DEPTH*(.47+.15*cos(n+k)),Color("3c1e1c92"),1.)
        if a<=-PI/2.: continue
        c.draw_line(p,p+DEPTH,EDGE,7.)
        c.draw_line(p,p+DEPTH,BOARD,4.)
        c.draw_line(p+Vector2.UP,p+DEPTH+Vector2.UP,SUN.lerp(LIGHT,sun),2.)
        for x in [.18,.87]:
            var stud: Vector2 = p+DEPTH*x
            c.draw_circle(stud,1.9,EDGE)
            c.draw_rect(Rect2(stud.round()+Vector2.UP,Vector2(1,1)),LIGHT)
    # Spokes leave open spaces to the moving water underneath.
    c.draw_set_transform(HUB,0.,Vector2(RADII.x/RADII.y,1))
    for n in 10:
        var ray := Vector2.from_angle(phase+n*TAU/10.)*66.
        c.draw_line(Vector2.ZERO,ray,EDGE,13.)
        c.draw_line(Vector2.ZERO,ray,BOARD,8.)
        c.draw_line(Vector2.UP*2,ray+Vector2.UP*2,SUN,2.)
        c.draw_line(ray*.46,ray*.87,DARK,1.8)
    for i in 7:
        c.draw_arc(Vector2.ZERO,71.-i*2.,0.,TAU,48,[EDGE,SUN,BOARD,BOARD,BOARD,DARK,EDGE][i],3.)
    for n in 10:
        var point := Vector2.from_angle(phase+n*TAU/10.)*65.
        c.draw_circle(point,3.4,EDGE)
        c.draw_circle(point+Vector2.UP,1.8,LIGHT)
    c.draw_circle(Vector2.ZERO,18,EDGE)
    c.draw_circle(Vector2.ZERO,15,BOARD)
    c.draw_set_transform(Vector2.ZERO)
    # Moving tailwater and the fixed masonry bearing sit in front of the rim.
    for n in 23:
        var age := fposmod(time*1.75+n*.361,1.)
        var drop := Vector2(422+n*1.73,433+age*16.+3.*sin(n*3.))
        c.draw_rect(Rect2(drop.round(),Vector2(2,3+n%5)),Color(.71,.97,.9,.77*sin(PI*age)))
    c.draw_colored_polygon(PackedVector2Array([
        Vector2(377,396),Vector2(387,386),Vector2(410,386),Vector2(418,394),
        Vector2(418,439),Vector2(406,447),Vector2(377,443)]),EDGE)
    for course in 4:
        var stone := Vector2(379-course,394+course*12)
        c.draw_rect(Rect2(stone-Vector2.ONE,Vector2(29+course*2,14)),EDGE)
        var joint := 10+course%2*7
        for stripe in 5:
            var start := stone+Vector2(28+course*2+stripe*2,-stripe)
            c.draw_rect(Rect2(start,Vector2(2,11)),Color("5d463b") if stripe<3 else Color("483337"))
            c.draw_rect(Rect2(start,Vector2(2,2)),Color("876849"))
        for x in [0,joint]:
            var width: int = joint-1 if x==0 else 27+course*2-joint
            var block := Rect2(stone+Vector2(x,0),Vector2(width,11))
            c.draw_rect(block,Color("694941"))
            c.draw_rect(block.grow(-1),Color("998066") if x==0 else Color("7a604c"))
            c.draw_rect(Rect2(block.position,Vector2(width,2)),Color("c5ab82"))
            c.draw_rect(Rect2(block.position+Vector2(2,2),Vector2(3,2)),Color("af906c"))
            c.draw_rect(Rect2(block.end-Vector2(4,4),Vector2(3,3)),Color("5b4034"))
            if course==3:
                c.draw_rect(Rect2(block.position+Vector2(1,7),Vector2(6,4)),Color("61562a"))
                c.draw_rect(Rect2(block.position+Vector2(2,6),Vector2(3,2)),Color("9e9a3c"))
    c.draw_colored_polygon(PackedVector2Array([Vector2(378,393),Vector2(385,387),Vector2(413,387),Vector2(405,393)]),Color("d2b282"))
    var end := HUB+Vector2(-17,4)
    c.draw_line(HUB,end,EDGE,22)
    c.draw_line(HUB,end,BOARD,17)
    c.draw_line(HUB+Vector2.UP*5,end+Vector2.UP*5,SUN,4)
    c.draw_circle(end,10,EDGE)
    c.draw_circle(end,7,BOARD)
    c.draw_circle(end,4,DARK)
    c.draw_circle(end+Vector2.from_angle(phase)*2.,2,LIGHT)
