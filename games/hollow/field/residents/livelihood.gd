extends RefCounted
## Occupations only change what the player sees. The street timetable owns
## movement and the encounter system owns availability, rewards and time.
const Streets := preload("res://field/residents/streets.gd")
const LEFT := ["florist","fisher","laundress","stablehand","gleaner"]
const INK := Color("25162a")
const WOOD := Color("975135")
const GOLD := Color("edaa44")
const SUN := Color("ffe395")
const LEAF := Color("71bf51")
const MOSS := Color("206248")
const SEA := Color("337e96")
const SKY := Color("8ee5ec")
const PAPER := Color("fff0cb")
const RED := Color("c93940")
const BLUE := Color("584876")
const HEIGHT := [0,1,3,4,3,1]

static func duty(id: String, stop: String, hour: int, facts: Dictionary) -> String:
    if stop=="" or stop=="home": return ""
    var shift := stop
    if stop=="work":
        if id=="garran" and (hour<6 or hour>=18): return "lamp"
        if id=="ivo" and (hour<3 or hour>=22): return "line"
        shift="morning" if hour<12 else "afternoon"
    var task: String=Streets.schedules[id].duties[shift]
    if task=="bowl" and "mill_done" in facts: return "bread"
    return task

# Two gestures then a pause. Never lock all stallholders to one beat.
# Keep a repeatable pose when recording the field or waiting in a menu.
static func beat(id: String, stop: String, seconds: float) -> int:
    if stop=="" or stop=="home": return -1
    var salt := id.hash()%997
    var stride := 1.12+.067*(salt%9)
    var rest := 1.3+.38*(salt%6)+(1.5 if stop=="inn" else 0.)
    var t := fposmod(seconds+salt*.47,stride*2.+rest)
    if t>=stride*2.: return -1
    return floori(fposmod(t,stride)*6./stride)

static func hand(c: Node2D, p: Vector2, skin: Color) -> void:
    c.draw_rect(Rect2(p-Vector2(2,2),Vector2(5,5)),INK)
    c.draw_rect(Rect2(p-Vector2.ONE,Vector2(3,3)),skin)
    c.draw_rect(Rect2(p-Vector2.ONE,Vector2(2,1)),skin.lightened(.4))

static func rod(c: Node2D, a: Vector2, b: Vector2, color: Color) -> void:
    c.draw_line(a,b,INK,4.)
    c.draw_line(a,b,color,2.)

static func tray(c: Node2D, base: Color, edge: Color) -> void:
    c.draw_rect(Rect2(-10,-2,20,5),INK)
    c.draw_rect(Rect2(-8,3,16,2),INK)
    c.draw_rect(Rect2(-9,-1,18,3),base)
    c.draw_rect(Rect2(-7,1,14,3),base)
    c.draw_rect(Rect2(-8,-1,16,1),edge)
    c.draw_rect(Rect2(-5,2,8,1),edge)

# Neighbours linger between mouthfuls. The bowl stays level as the
# spoon rises, while a tankard follows the wrist and tips at the lip.
static func supper(c: Node2D,feet: Vector2,id: String,side: int,task: String,t: float) -> void:
    var salt := id.hash()%997
    var phase := fposmod(t+salt*.47,3.25+.16*(salt%11))
    var lift := smoothstep(.2,.92,phase)*(1.-smoothstep(1.37,2.12,phase))
    var skin := Color("b76647") if id in ["tavi","ivo"] else Color("ffc081")
    var facing := Vector2(side,1)
    var pos := feet+Vector2(side*5,-13)
    if task=="mug":
        pos+=Vector2(-side*roundf(3*lift),-roundf(7*lift))
        c.draw_set_transform(pos,-.52*lift*side,facing)
        c.draw_arc(Vector2(4,-1),4.,-PI/2.,PI/2.,7,INK,4.)
        c.draw_arc(Vector2(4,-1),4.,-PI/2.,PI/2.,7,GOLD,2.)
        c.draw_rect(Rect2(-6,-8,11,13),INK)
        c.draw_rect(Rect2(-5,-7,9,10),Color("ac4b1a"))
        c.draw_rect(Rect2(-4,-6,3,9),GOLD)
        c.draw_rect(Rect2(-5,1,9,2),SUN)
        c.draw_rect(Rect2(-6,-8,11,3),PAPER)
        c.draw_rect(Rect2(-4,-10,6,4),PAPER)
        c.draw_rect(Rect2(1,-7,2,5),PAPER)
        hand(c,Vector2(7,0),skin)
    else:
        c.draw_set_transform(pos,0,facing)
        tray(c,SEA,SUN)
        c.draw_rect(Rect2(-8,-3,16,3),Color("af3d21"))
        c.draw_rect(Rect2(-5,-4,3,2),GOLD)
        c.draw_rect(Rect2(-1,-3,3,2),LEAF)
        for i in 2:
            var a := fposmod(t*.7+salt*.27+i*.5,1.)
            var pixel := Vector2(-4+roundf(2.*sin(a*6.+i)),-5-roundf(12.*a))
            c.draw_rect(Rect2(pixel,Vector2(2,3)),Color(1.,.93,.83,.61*(1.-a)))
        var spoon := Vector2(3,-3)+Vector2(-7,-10)*lift
        var wrist := spoon+Vector2(7,2+lift*2)
        c.draw_line(spoon,wrist,GOLD,2.)
        c.draw_rect(Rect2(spoon.round()-Vector2(2,1),Vector2(4,2)),PAPER)
        hand(c,wrist.round(),skin)
        hand(c,Vector2(-7,1),skin)
    c.draw_set_transform(Vector2.ZERO)

static func draw(c: Node2D, feet: Vector2, id: String, task: String, frame: int, worker: bool) -> void:
    var h: int=HEIGHT[frame]
    var side := -1 if id in LEFT else 1
    var y := -18 if worker else -19
    if id in ["urchin","patient"]: y+=4
    if id in ["ada","ivo","orren","tavi"]: y-=2
    var skin := Color("b76647") if id in ["laundress","gleaner","tavi","ivo","garran"] else Color("ffc081")
    var lift: float = h if task in ["meal","mug","bread","salute","fish","bowl","lamp","basket","coal","book","ledger","letter","cloth","hay"] else h/2.
    c.draw_set_transform(feet+Vector2(side*(4 if worker else 7),y-roundf(lift)),0,Vector2(side,1))
    var near := Vector2(-7,1)
    var far := Vector2(7,1)
    match task:
        "bread","knead","meal","bowl":
            tray(c,SEA if task=="bowl" else WOOD,PAPER)
            if task in ["bread","knead"]:
                var crust := GOLD if task=="bread" else PAPER
                c.draw_rect(Rect2(-7,-5,14,4),INK)
                c.draw_rect(Rect2(-6,-5,12,3),crust)
                c.draw_rect(Rect2(-4,-6,8,2),crust)
                for x in [-4,0,4]: c.draw_line(Vector2(x,-3),Vector2(x+1,-5),SUN)
                if task=="knead":
                    near=Vector2(-3,-7+h)
                    for i in h: c.draw_rect(Rect2(-6-i*2,-3-i%2*2,1,1),PAPER)
            else:
                c.draw_rect(Rect2(-7,-3,14,2),GOLD)
                for x in [-4,3]:
                    c.draw_line(Vector2(x,-4),Vector2(x+1,-6-h),Color("fff8d399"))
        "flowers","cut","herbs","wheat","hay","seed":
            var green := task in ["flowers","cut","herbs","hay"]
            for n in 5:
                var tip := Vector2((n-2)*4+h,-9-n%3*2)
                rod(c,Vector2(-2+n,4),tip,MOSS if green else WOOD)
                var highlight := LEAF if green else SUN
                c.draw_line(tip,tip+Vector2(-2,4),highlight,2.)
                if task in ["cut","flowers"]:
                    c.draw_rect(Rect2(tip-Vector2(2,2),Vector2(5,5)),Color("ff8092") if n%2 else PAPER)
                    c.draw_rect(Rect2(tip-Vector2.ONE,Vector2(2,2)),GOLD)
            c.draw_rect(Rect2(-4,-1,9,2),RED)
            near=Vector2(-3,1)
            far=Vector2(5,-h)
            if task=="cut":
                rod(c,far,Vector2(1,-7),SKY)
                rod(c,far,Vector2(3+h,-7),PAPER)
        "basket","plait","apple","coal","grain","flour":
            tray(c,WOOD,GOLD)
            for n in 4:
                var pos := Vector2(n*4-6,-3-n%2)
                if n==3 and task in ["apple","coal"]: pos.y-=h
                c.draw_circle(pos,3.,INK)
                var shade := RED if task=="apple" else (BLUE if task=="coal" else GOLD)
                c.draw_circle(pos,2.,shade)
                c.draw_rect(Rect2(pos-Vector2.ONE,Vector2(2,1)),shade.lightened(.48))
            if task in ["plait","basket"]:
                c.draw_arc(Vector2.ZERO,8,PI,TAU,10,GOLD,2.)
                if task=="plait": far=Vector2(6,-h-3)
            elif task=="flour":
                for n in 5: c.draw_rect(Rect2(n*2-6,-h*2-n%2-3,2,2),PAPER)
            elif task=="apple": far=Vector2(8,-h-2)
        "net","line","bell":
            for x in [-5,0,5]:
                c.draw_arc(Vector2(x,0),5.,-.7,PI+.4,8,SKY if task=="net" else GOLD,1.)
                if task=="net": c.draw_line(Vector2(x+3,-h),Vector2(x-2,5),PAPER)
            far=Vector2(8,-2-h)
            rod(c,Vector2(-7,1),far,GOLD)
        "fish":
            rod(c,Vector2(-6,0),Vector2(5,-2),SEA)
            rod(c,Vector2(-4,2),Vector2(6,0),SKY)
            c.draw_rect(Rect2(4,-4,4,5),SKY)
            c.draw_rect(Rect2(6,-3,1,2),INK)
            for i in [-1,1]: c.draw_line(Vector2(-5,0),Vector2(-10,3*i),SEA,3.)
        "jug","mug","pour","lamp","polish":
            var lamp := task in ["lamp","polish"]
            var fill := SUN if lamp else WOOD
            c.draw_arc(Vector2(3,-2),4.,-PI/2.,PI/2.,7,GOLD,2.)
            c.draw_rect(Rect2(-6,-8,11,13),INK)
            c.draw_rect(Rect2(-5,-6,9,9),fill)
            c.draw_rect(Rect2(-4,-6,2,9),PAPER if lamp else GOLD)
            c.draw_rect(Rect2(-5,1,9,1),GOLD)
            c.draw_rect(Rect2(-5,-7,9,2),GOLD if lamp else PAPER)
            near=Vector2(-5,1)
            far=Vector2(6,-2)
            if task=="pour":
                c.draw_rect(Rect2(7,-2,7,6),WOOD)
                c.draw_line(Vector2(4,-6),Vector2(10,-2+h),SUN,2.)
                c.draw_rect(Rect2(7,-2,7,2),PAPER)
            elif task=="polish": far=Vector2(2,-h)
        "brush","hammer","blade","salute":
            if task=="salute":
                far=Vector2(4,-5-h*3)
                rod(c,Vector2(9,-2),far,SEA)
            elif task=="brush":
                far=Vector2(2+h*2,-4)
                rod(c,Vector2(-6,0),far,WOOD)
                c.draw_rect(Rect2(far+Vector2(-2,1),Vector2(6,4)),GOLD)
            else:
                var tip := Vector2(1.+h*3,-15+h*3)
                rod(c,Vector2.ZERO,tip,PAPER if task=="blade" else WOOD)
                if task=="hammer":
                    rod(c,tip-Vector2(4,1),tip+Vector2(4,1),SKY)
                    if h==4:
                        for k in 3: c.draw_rect(Rect2(13+k*2,-8+k*3,2,2),SUN)
                else: rod(c,Vector2(-3,-2),Vector2(4,0),GOLD)
                far=Vector2.ZERO
        "letter","write","ledger","book","slate","cloth","fold","stitch":
            var cloth := task in ["cloth","fold","stitch"]
            var color := SEA if cloth else (BLUE if task=="slate" else PAPER)
            c.draw_rect(Rect2(-9,-7,18,11),INK)
            c.draw_rect(Rect2(-8,-6,16,9),color)
            for n in 3:
                c.draw_rect(Rect2(-6,-5+n*3,10+n,1),PAPER if cloth else WOOD)
            if task in ["write","stitch"]:
                far=Vector2(h,-2)
                c.draw_line(far,Vector2(7+h,-11),SKY if cloth else GOLD,2.)
                if not cloth: c.draw_line(Vector2(h+5,-9),Vector2(h+7,-12),PAPER,3.)
            if task=="fold": c.draw_rect(Rect2(-7,-6,14,2+h),PAPER)
            if task=="letter": c.draw_rect(Rect2(0,-3,3,3),RED)
        "coins":
            for n in 3: c.draw_rect(Rect2(n*3-4,-n*2,5,2),GOLD)
            c.draw_circle(Vector2(5,-h-2),2.,SUN)
            far=Vector2(6,-h)
        _:
            push_error("No activity for "+task)
    if worker:
        var cuff := WOOD if id in ["baker","carter","brewer"] else BLUE
        rod(c,Vector2(-12,-2),near,cuff)
        hand(c,near,skin)
    hand(c,far,skin)
    c.draw_set_transform(Vector2.ZERO)
