extends Node2D
## Posts and hand ropes on the near side are a separate foreground pass.
const Route := preload("res://field/route.gd")
const TIMBERS := preload("res://field/ground.png")
var front := false

func bar(x: int, y: int, w: int, h: int, ink: String) -> void:
    draw_rect(Rect2i(x,y,w,h), Color(ink))

func plank(x: int, y: int, width: int, height: int, rng: RandomNumberGenerator) -> void:
    var ramp := ["925239","ad6940","ae6c42","97593c","b97948"]
    bar(x,y,width,height,"412a30")
    bar(x+1,y,width-2,height-3,ramp[rng.randi()%5])
    bar(x+1,y,2,height-4,"d9934e")
    bar(x+width-3,y+1,2,height-4,"7b4235")
    for i in 23:
        var a := rng.randi_range(x+2,x+width-3)
        var b := y + rng.randi_range(1,height-12)
        bar(a,b,1,rng.randi_range(2,9),"70423680" if i%2 else "e0984c91")
    for i in 6:
        bar(x,y+height-5-i*2,width,2,"4917333a" if i<3 else "50203517")
    bar(x,y+1,width,4,"2a10374e")
    for v in [y+3,y+height-8]:
        bar(x+5,v,3,3,"543134")
        bar(x+5,v,2,1,"ddaf66")

# The western crossing is painted into the ground. Lift the actual cut ends,
# uprights and rope from the same pixels so the hero passes behind them.
func lift(x: int, y: int, w: int, h: int) -> void:
    var area := Rect2(x,y,w,h)
    draw_texture_rect_region(TIMBERS,area,area)

func west_rail() -> void:
    for x in [716,1092]:
        lift(x-8,1128,16,2)
        lift(x-12,1130,24,2)
        lift(x-15,1132,30,45)
    for x in [683,739,803,874,949,1024,1070,1124]:
        var top := 1147 if x==739 or x==1070 else 1152
        lift(x-4,top,8,2)
        lift(x-5,top+2,11,24)
    for span in [[683,701,1157,1],[731,739,1157,0],[739,803,1157,6],
            [803,874,1157,6],[874,949,1157,6],[949,1024,1157,6],
            [1024,1070,1157,5],[1107,1124,1156,4]]:
        for x in range(span[0],span[1]):
            var t: float = float(x-span[0])/(span[1]-span[0])
            lift(x,span[2]+roundi(span[3]*sin(PI*t))-1,1,5)

# Dress the free-standing bridges with the same axe-cut round timbers
# and lashings. Heavy end posts take the tension of each span.
func post(x: int, y: int, end: bool) -> void:
    var r := 10 if end else 7
    var h := 39 if end else 33
    var top := y-h+6
    draw_texture_rect_region(TIMBERS,Rect2(x-r+4,top,2*r-8,1),Rect2(709,1129,14,1))
    draw_texture_rect_region(TIMBERS,Rect2(x-r+2,top+1,2*r-4,2),Rect2(705,1130,22,3))
    draw_texture_rect_region(TIMBERS,Rect2(x-r,top+3,2*r,h-5),Rect2(702,1133,28,42))
    bar(x-r,y+3,2*r,1,"261b2577")
    bar(x-r+1,y+4,2*r-2,2,"422627")
    bar(x-r+4,y+6,2*r-8,1,"301d27")

func handrail(posts: Array, y: int, high: bool) -> void:
    for i in posts.size()-1:
        var left: int = posts[i]
        var right: int = posts[i+1]
        for x in range(left,right):
            var t := float(x-left)/(right-left)
            var j := y-10+roundi(5*sin(PI*t))
            if high: j+=int(Route.sag(x))
            bar(x,j,1,4,"482d25")
            bar(x,j,1,2,"ac733d" if x%4==0 else "d59c4a")
            if x%4 in [1,2]: bar(x,j,1,1,"ffdc81")
    for x in posts:
        var base := y+int(Route.sag(x)) if high else y
        post(x,base,x==posts[0] or x==posts[-1])

func braces(x: int,y: int,length: int,side: int) -> void:
    for i in 2:
        var at := x+side*18*i
        # The brace feet sit against uneven rock at both ends.
        var foot := y+length+i*2
        draw_ellipse(Vector2(at,foot),13,4,Color("211a2970"))
        bar(at-7,y,15,length,"36232a")
        bar(at-5,y,10,length-2,"613829")
        bar(at-5,y,3,length-3,"9a5d36")
        for k in range(4,length-8,9):
            bar(at-3+i*4,y+k,1,6,"482933")
        bar(at-7,y+length-14,15,4,"41262d")
        bar(at-7,y+length-14,14,2,"b77b41")
        for k in length-9:
            var a := at+k*side
            var b := y+length-13-k
            bar(a,b,2,9,"432232")
            bar(a,b+1,2,5,"844930")
            bar(a,b+1,2,1,"bc7841")
        bar(at-6,foot-3,12,4,"362528")
        bar(at-8,foot-1,8,2,"58503c")
        bar(at-7,foot-2,6,2,"7f833e")
        bar(at-4,foot-3,2,1,"a4ac45")
        bar(at+4,foot-2,4,2,"606e39")

func _draw() -> void:
    var rng := RandomNumberGenerator.new()
    rng.seed = 659
    if not front:
        for x in range(2252,2712,4):
            var y := int(Route.sag(x))
            bar(x,1330+y,4,71,"412738")
            bar(x,1392+y,4,4,"7c4131")
        braces(2260,1393,53,1)
        braces(2702,1393,53,-1)
        braces(2254,1918,31,1)
        braces(2474,1918,31,-1)
        for x in range(2244,2712,12):
            plank(x,1330+int(Route.sag(x))+rng.randi_range(-1,1),12,62,rng)
        # The southern return crosses a low, moss-covered timber causeway.
        for x in range(2246,2486,12):
            bar(x,1870,12,57,"372c31")
            plank(x,1869+rng.randi_range(-1,1),12,53,rng)
            for m in 7:
                bar(x+rng.randi_range(0,10),1869+rng.randi_range(0,3),3,2,"86a345")
    handrail(Route.SOUTH_POSTS,Route.SOUTH_RAILS.y if front else Route.SOUTH_RAILS.x,false)
    handrail(range(int(Route.DECK.position.x),int(Route.DECK.end.x)+1,77),
        Route.HIGH_RAILS.y if front else Route.HIGH_RAILS.x,true)
    if front: west_rail()
