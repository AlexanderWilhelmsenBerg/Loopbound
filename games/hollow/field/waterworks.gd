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
    wheel(c,TAU*turns)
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

static func wheel(c: Node2D, phase: float) -> void:
    var center := Vector2(397,353)
    var radius := Vector2(32,57)
    var axle := Vector2(47,-4)
    # Close the barrel before laying the paddles so painted slats cannot
    # show through when the rotating blades move away from them.
    var far := center+axle
    c.draw_rect(Rect2(center-Vector2(0,57),Vector2(48,113)),EDGE)
    c.draw_set_transform(far,0.,Vector2(.55,1))
    c.draw_circle(Vector2.ZERO,57,DARK)
    c.draw_arc(Vector2.ZERO,56.,0.,TAU,32,EDGE,3.)
    c.draw_set_transform(Vector2.ZERO)
    for n in 16:
        var a := phase+n*TAU/16.
        if cos(a)<0.: continue
        var p := center+(Vector2.from_angle(a)*radius).round()
        var edge := Vector2.from_angle(a-PI*.115)*radius+center
        var q := p+axle
        var light := clampf(.44-sin(a)*.36,.05,.95)
        var wood := DARK.lerp(Color("c27636"),light)
        c.draw_colored_polygon(PackedVector2Array([p,q,edge+axle,edge]),wood)
        for k in 4:
            var at := (edge.lerp(p,(k+1)*.18)+axle*(.11*k)).round()
            c.draw_line(at,at+axle*(.47+.10*cos(n+k)),Color("3c1e1c92"),1.)
        c.draw_line(p,q,EDGE,6.)
        c.draw_line(p,q,BOARD,4.)
        c.draw_line(p-Vector2(0,2),q-Vector2(0,2),SUN.lerp(LIGHT,light),2.)
        for x in [.14,.84]:
            var stud := p.lerp(q,x)
            c.draw_circle(stud,1.9,EDGE)
            c.draw_rect(Rect2(stud.round()-Vector2.UP,Vector2(1,1)),LIGHT)
    c.draw_set_transform(center,0.,Vector2(radius.x/radius.y,1))
    c.draw_circle(Vector2.ZERO,57,Color("3c211b"))
    for n in 10:
        var a := phase+n*TAU/10.
        var ray := Vector2.from_angle(a)*51.
        c.draw_line(Vector2.ZERO,ray,EDGE,14.)
        c.draw_line(Vector2.ZERO,ray,BOARD,9.)
        c.draw_line(Vector2.UP*2,ray+Vector2.UP*2,SUN,2.)
        c.draw_line(ray*.56,ray*.89,DARK,1.8)
    for i in 6:
        c.draw_arc(Vector2.ZERO,57.-i*2.,0.,TAU,32,[EDGE,SUN,BOARD,BOARD,DARK,EDGE][i],3.)
    for n in 10:
        var point := Vector2.from_angle(phase+n*TAU/10.)*52.
        c.draw_circle(point,3.6,EDGE)
        c.draw_circle(point-Vector2.UP,1.9,LIGHT)
    c.draw_circle(Vector2.ZERO,17,EDGE)
    c.draw_circle(Vector2.ZERO,14,BOARD)
    c.draw_set_transform(Vector2.ZERO)
    c.draw_line(center,center+Vector2.LEFT*17,EDGE,20)
    c.draw_line(center,center+Vector2.LEFT*17,BOARD,15)
    c.draw_line(center+Vector2.UP*5,center+Vector2(-17,-5),SUN,4)
    c.draw_circle(center+Vector2.LEFT*16,9,DARK)
    c.draw_circle(center+Vector2.LEFT*16,6,BOARD)
    c.draw_circle(center+Vector2.LEFT*16,3,LIGHT)
