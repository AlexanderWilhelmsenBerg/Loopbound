extends Node2D
## Posts and hand ropes on the near side are a separate foreground pass.
const Route := preload("res://field/route.gd")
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

func rope(x: int, end: int, y: int) -> void:
    for i in range(x,end):
        var f := float(i-x) / (end-x)
        var j := y+roundi(6*sin(PI*f)+Route.sag(i))
        bar(i,j,1,4,"452732")
        bar(i,j+1,1,2,"b47740")
        if i%4 != 0:
            bar(i,j,1,1,"fbd177")

func post(x: int,y: int) -> void:
    bar(x-6,y-28,13,37,"372332")
    bar(x-4,y-28,9,35,"754033")
    bar(x-4,y-28,3,34,"ae6238")
    bar(x+2,y-28,1,34,"502c2e")
    for j in range(-4,5):
        var radius := roundi(sqrt(1-j*j/18.)*7)
        bar(x-radius,y-28+j,radius*2+1,1,"4a2730")
        bar(x-radius+1,y-29+j,radius*2-1,1,"e5ad61")
        if radius>3:
            bar(x-radius+3,y-29+j,radius*2-5,1,"b87840")
    bar(x-2,y-29,5,2,"eaba70")
    bar(x-2,y-30,2,1,"7b5035")
    for d in [-18,-15,-4]:
        bar(x-6,y+d,14,4,"4b2c27")
        bar(x-6,y+d,13,2,"cd8842")
        bar(x-5,y+d,6,1,"ffdd84")

func _draw() -> void:
    var rng := RandomNumberGenerator.new()
    rng.seed = 659
    if not front:
        for x in range(2252,2712,4):
            var y := int(Route.sag(x))
            bar(x,1330+y,4,71,"412738")
            bar(x,1392+y,4,4,"7c4131")
        for x in [2260,2280,2682,2702]:
            bar(x-6,1383,14,71,"392332")
            bar(x-4,1383,9,68,"613332")
            bar(x-4,1383,3,68,"995439")
            bar(x-6,1418,14,4,"b37541")
            for i in 32:
                var offset := i if x<2450 else -i
                bar(x+offset,1429-i,4,8,"432232")
                bar(x+offset,1431-i,3,4,"955034")
        for x in range(2244,2712,12):
            plank(x,1330+int(Route.sag(x))+rng.randi_range(-1,1),12,62,rng)
        # The southern return crosses a low, moss-covered timber causeway.
        for x in range(2246,2486,12):
            bar(x,1870,12,57,"372c31")
            plank(x,1869+rng.randi_range(-1,1),12,53,rng)
            for m in 7:
                bar(x+rng.randi_range(0,10),1869+rng.randi_range(0,3),3,2,"86a345")
        for x in [2254,2324,2403,2474]:
            post(x,1874)
    var rail := 1384 if front else 1335
    for i in 7:
        var x := 2250+i*77
        if i<6:
            rope(x,x+77,rail-20)
        post(x,rail+int(Route.sag(x)))
    if front:
        # The near rope on the painted western bridge passes in front of boots.
        for i in 4:
            var x := 717+i*94
            for k in 94:
                var y := 1155+roundi(sin(PI*k/94.)*4)
                bar(x+k,y,1,2,"6a3528")
                bar(x+k,y,1,1,"ffc266")
