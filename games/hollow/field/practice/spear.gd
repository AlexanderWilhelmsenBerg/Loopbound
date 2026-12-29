extends RefCounted
## Western Watch combat cels. Coordinates are relative to the floor between
## the boots. Bake once, so rendering and cast shadows share the same pose.
const Guard := preload("res://field/guard_turn.gd")
const SIZE := Vector2i(112,72)
const PIVOT := Vector2i(69,65)
const INK := Color("1b1126")
const MAIL := Color("513347")
const SHADE := Color("2f2033")
const TRIM := Color("bf6f32")
const EDGE := Color("fbd283")
const STEEL := Color("9babb9")
const LIGHT := Color("fff1cd")
const CHEST := [
    "..#######tttt####.",
    ".#ggsmm##tttttttb#",
    "#hgggsmmt####ttrr#",
    "#gggsmmt#gggsm##b#",
    "#bcbbbm#hgggsssm#.",
    ".#gsggm#gggssssm#.",
    ".#ggsssm#mmmmmm#..",
    ".#ssssmmm######m#.",
    ".#msssmmmmmmdddm#.",
    ".#bccbbbbbbbbbbb#.",
    "..#cflcmbbbbbbb#..",
    "..#bccbdmmmmddd#..",
    ".#gssg#rrrrbbbs#..",
    ".#mssm#rrrbbbmm#..",
    "#mmmm#rrrbbbbdm#..",
    "#cbbb#ccbrrbbbd#..",
    ".#######ccbb####..",
    "........####......"
]
const PAULDRON := [
    "...######..","..#lhhhgs#.",".#hhggggss#","#hgggssssm#",
    "#ggsssmmsm#","#gssmmmmdm#","#bccbbbbbm#",".#mmmmmmd#.","..#######.."
]
const GRIP := [".####..","#fcccb#","#rcbrb#","#brrbm#",".#mmm#.","..###.."]
# Body shift, knee bend, head lead, boot spread, rear hand x/y, shaft
# elevation, distance closed. The tip stays level through the lunge.
const POSES := [
    [0,0,0,0,  3,-16,53,0],    # 0 watch
    [0,1,0,0,  3,-15,51,0],
    [1,1,0,0,  4,-16,46,0],    # 2 lower the point
    [2,2,0,1,  6,-17,37,0],
    [3,3,0,2,  8,-18,26,0],
    [3,4,-1,3, 9,-19,16,0],
    [4,5,-1,3,10,-20,9,0],
    [4,5,-2,4,11,-21,4,0],     # 7 set
    [2,5,-3,5, 7,-22,3,2],
    [0,4,-3,6, 3,-22,3,6],
    [-1,4,-4,7,-1,-22,3,13],
    [-2,5,-5,8,-6,-22,3,21],
    [-3,6,-5,8,-10,-22,3,26],  # 12 full reach
    [-3,6,-5,8,-9,-22,3,26],
    [-2,5,-4,7,-6,-21,4,25],
    [-1,5,-3,6,-2,-21,6,21],
    [0,4,-2,5,0,-20,12,16],
    [1,3,-1,4,2,-19,20,10],
    [1,2,-1,3,3,-18,30,5],
    [0,1,0,1,3,-17,42,1],
    [2,1,3,0,5,-15,60,0],     # 20 flinch
    [3,2,4,1,6,-14,67,0],
    [2,3,2,1,5,-14,57,0],
    [2,5,1,2,6,-12,36,0],     # 23 buckle and drop the spear
    [2,8,-2,3,5,-9,17,0],
    [1,11,-4,4,3,-6,3,0],
    [0,13,-6,4,1,-3,-1,0],
    [0,5,-3,7,1,-21,14,11],    # 27 the sword beats the point up
    [0,5,-2,8,3,-20,41,13],
    [1,4,1,8,4,-19,49,13],
    [2,3,3,7,5,-17,62,10],
    [2,3,2,5,5,-17,47,7]
]
static var atlas: Texture2D
static var raider: Texture2D
const SCOUT := preload("res://field/residents/roadfolk.png")

static func source(index: int) -> Rect2:
    return Rect2(Vector2(index%8,floori(index/8.))*Vector2(SIZE),SIZE)

static func stride(index: int) -> float:
    return POSES[index][7]

static func pose(d: RefCounted) -> int:
    if d.result!="":
        if d.finish<.14: return 21
        return 23+mini(3,int((d.finish-.14)*10.))
    if d.guarding and d.incoming<.13: return 27 if d.incoming>.065 else 28
    if d.counter>0.: return 29+mini(2,int((.36-d.counter)*8.34))
    var since: float = d.interval-d.incoming
    # At the opening the countdown also starts full. Exclude that first
    # recovery window, but keep the earlier first thrust of build 33 saves.
    if d.time>d.INTRO+.56 and since<.56:
        if since<.085: return 12
        return 13+mini(6,int((since-.085)*15.))
    if d.incoming<.23:
        return 8+clampi(int((.23-d.incoming)*4./.23),0,3)
    if d.incoming<1.05 and d.swinging:
        var at: float = absf(d.blade_time())
        if at<.30: return 2+clampi(int((at-.15)*33.),0,4)
    if d.incoming<1.05:
        return 2+mini(5,int((1.05-d.incoming)*10.))
    if d.flash>0.: return 20+clampi(int((.24-d.flash)*12.5),0,2)
    return int(d.time*2.4)%2

static func line(page: Image, a: Vector2i, b: Vector2i, width: int, shade: Color) -> void:
    var steps := maxi(1,maxi(absi(b.x-a.x),absi(b.y-a.y)))
    var radius := width>>1
    for i in steps+1:
        var p := Vector2i(Vector2(a).lerp(Vector2(b),float(i)/steps).round())
        page.fill_rect(Rect2i(p-Vector2i.ONE*radius,Vector2i.ONE*width),shade)

static func leg(page: Image, hip: Vector2i, foot: Vector2i, front: bool) -> void:
    var knee := foot+Vector2i(-2 if front else -4,-9)
    line(page,hip,knee,7,INK)
    line(page,hip,knee,5,MAIL if front else SHADE)
    line(page,hip+Vector2i(0,-2),knee+Vector2i(0,-2),1,Color("8e808b") if front else MAIL)
    line(page,hip+Vector2i.DOWN,knee+Vector2i.DOWN,2,SHADE)
    Guard.ink(page,foot-Vector2i(5,10),Guard.BOOT,not front)
    Guard.ink(page,knee-Vector2i(3,3),[".####.","#hggg#","#gssm#","#mmdm#",".###.."],not front)

static func arm(page: Image, shoulder: Vector2i, elbow: Vector2i, hand: Vector2i) -> void:
    for width in [6,4]:
        line(page,shoulder,elbow,width,INK if width==6 else MAIL)
        line(page,elbow,hand,width,INK if width==6 else Color("784034"))
    line(page,elbow+Vector2i.UP,hand+Vector2i.UP,1,EDGE)
    Guard.ink(page,elbow-Vector2i(2,2),[".###.","#hgg#","#gsm#","#mmd#",".###."])

static func weapon(page: Image, grip: Vector2i, axis: Vector2, front: Vector2i) -> void:
    var butt := grip-Vector2i((axis*16).round())
    var neck := grip+Vector2i((axis*41).round())
    var tip := grip+Vector2i((axis*52).round())
    line(page,butt,neck,3,INK)
    line(page,butt,neck,1,Color("bc7645"))
    line(page,neck,tip,3,INK)
    line(page,neck,neck+Vector2i((axis*5).round()),5,INK)
    line(page,neck,neck+Vector2i((axis*5).round()),3,STEEL)
    line(page,neck,tip,1,LIGHT)
    line(page,neck-Vector2i((axis*2).round()),neck-Vector2i((axis*3).round()),2,TRIM)
    for hand in [front,grip]:
        Guard.ink(page,hand-Vector2i(3,2),GRIP)

static func shortbow(cell: Image, body: Vector2i) -> void:
    var arc := [Vector2i(10,-48),Vector2i(17,-40),Vector2i(19,-30),Vector2i(17,-20),Vector2i(9,-9)]
    line(cell,body+arc[0],body+arc[-1],1,LIGHT)
    for width in [3,1]:
        for i in 4:
            line(cell,body+arc[i],body+arc[i+1],width,INK if width==3 else Color("dc9048"))
    line(cell,body+Vector2i(18,-33),body+Vector2i(18,-27),2,TRIM)

static func sheet(bandit := false) -> Texture2D:
    if bandit and raider: return raider
    if not bandit and atlas: return atlas
    var hood := SCOUT.get_image() if bandit else null
    var page := Image.create(SIZE.x*8,SIZE.y*4,false,Image.FORMAT_RGBA8)
    var head := Guard.TURN.slice(0,24)
    for i in POSES.size():
        var cell := Image.create(SIZE.x,SIZE.y,false,Image.FORMAT_RGBA8)
        var p: Array = POSES[i]
        var body := PIVOT+Vector2i(p[0],p[1])
        var grip := PIVOT+Vector2i(p[4],p[5])
        var axis := Vector2.from_angle(PI+deg_to_rad(p[6]))
        var front := grip+Vector2i((axis*17).round())
        if not bandit: shortbow(cell,body)
        leg(cell,body+Vector2i(4,-16),PIVOT+Vector2i(8+p[3],-1),false)
        leg(cell,body+Vector2i(-5,-16),PIVOT+Vector2i(-7-p[3],0),true)
        arm(cell,body+Vector2i(-5,-28),front+Vector2i(5,5),front)
        Guard.ink(cell,body+Vector2i(-9,-32),CHEST)
        var elbow := grip+Vector2i(7,1)
        arm(cell,body+Vector2i(4,-27),elbow,grip)
        Guard.ink(cell,body+Vector2i(-1,-31),PAULDRON)
        if bandit:
            cell.blend_rect(hood,Rect2i(16,28*64+2,32,26),body+Vector2i(-17+p[2],-54))
        else: Guard.ink(cell,body+Vector2i(-12+p[2],-54),head)
        weapon(cell,grip,axis,front)
        page.blit_rect(cell,Rect2i(Vector2i.ZERO,SIZE),Vector2i(source(i).position))
    if bandit:
        raider=ImageTexture.create_from_image(page)
        return raider
    atlas = ImageTexture.create_from_image(page)
    return atlas
