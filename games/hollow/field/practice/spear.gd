extends RefCounted
## Western Watch combat cels. Coordinates are relative to the floor between
## the boots. Bake once, so rendering and cast shadows share the same pose.
const Guard := preload("res://field/guard_turn.gd")
const SIZE := Vector2i(112,72)
const PIVOT := Vector2i(69,65)
const INK := Color("1b1126")
const TRIM := Color("bf6f32")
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
    [-2,5,-5,8,-6,-22,3,22],
    [-3,6,-5,8,-10,-22,3,31],  # 12 full reach
    [-3,6,-5,8,-9,-22,3,30],
    [-2,5,-4,7,-6,-21,4,27],
    [-1,5,-3,6,-2,-21,6,21],
    [0,4,-2,5,0,-20,12,16],
    [1,3,-1,4,2,-19,20,10],
    [1,2,-1,3,3,-18,30,5],
    [0,1,0,1,3,-17,42,1],
    [2,1,3,0,5,-15,60,0],     # 20 flinch
    [3,2,4,1,6,-14,61,0],
    [2,3,2,1,5,-14,57,0],
    [2,5,1,2,6,-12,36,0],     # 23 buckle and drop the spear
    [2,8,-2,3,5,-9,17,0],
    [1,11,-4,4,3,-6,3,0],
    [0,13,-6,4,1,-3,-1,0],
    [0,5,-3,7,1,-21,14,11],    # 27 the sword beats the point up
    [0,5,-2,8,3,-20,41,13],
    [1,4,1,8,4,-19,49,13],
    [2,3,3,7,5,-17,57,10],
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
        return 23+mini(3,int((d.finish-.14)*9.))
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

static func weapon(page: Image, grip: Vector2i, axis: Vector2, front: Vector2i, held := true) -> void:
    var butt := grip-Vector2i((axis*16).round())
    var neck := grip+Vector2i((axis*41).round())
    var tip := grip+Vector2i((axis*52).round())
    Guard.line(page,butt,neck,3,INK)
    Guard.line(page,butt,neck,1,Color("bc7645"))
    Guard.line(page,neck,tip,3,INK)
    Guard.line(page,neck,neck+Vector2i((axis*5).round()),5,INK)
    Guard.line(page,neck,neck+Vector2i((axis*5).round()),3,STEEL)
    Guard.line(page,neck,tip,1,LIGHT)
    Guard.line(page,neck-Vector2i((axis*2).round()),neck-Vector2i((axis*3).round()),2,TRIM)
    if not held: return
    for hand in [front,grip]:
        Guard.ink(page,hand-Vector2i(3,2),Guard.GRIP)

# The final held cel has its own silhouette. Draw in the prone frame
# before rotating a quarter turn. The loose spear lands in front.
static func fallen_watch(cell: Image) -> void:
    var body := Vector2i(15,61)
    var down := Image.create(42,64,false,Image.FORMAT_RGBA8)
    Guard.shortbow(down,body)
    Guard.leg(down,body+Vector2i(4,-16),body+Vector2i(6,-1),false)
    Guard.leg(down,body+Vector2i(-5,-16),body+Vector2i(-6,0),true)
    Guard.ink(down,body+Vector2i(-9,-32),Guard.COAT)
    Guard.arm(down,body+Vector2i(4,-27),body+Vector2i(-1,-19),body+Vector2i(-7,-29))
    Guard.ink(down,body+Vector2i(-1,-30),Guard.PAULDRON)
    Guard.face(down,body+Vector2i(-13,-53),1,true)
    down.rotate_90(COUNTERCLOCKWISE)
    cell.blit_rect(down,Rect2i(Vector2i.ZERO,down.get_size()),PIVOT-Vector2i(34,39))
    weapon(cell,PIVOT+Vector2i(1,-1),Vector2.LEFT,Vector2i.ZERO,false)

static func sheet(bandit := false) -> Texture2D:
    if bandit and raider: return raider
    if not bandit and atlas: return atlas
    var hood := SCOUT.get_image() if bandit else null
    var page := Image.create(SIZE.x*8,SIZE.y*4,false,Image.FORMAT_RGBA8)
    for i in POSES.size():
        var cell := Image.create(SIZE.x,SIZE.y,false,Image.FORMAT_RGBA8)
        var p: Array = POSES[i]
        var body := PIVOT+Vector2i(p[0],p[1])
        var grip := PIVOT+Vector2i(p[4],p[5])
        var axis := Vector2.from_angle(PI+deg_to_rad(p[6]))
        var front := grip+Vector2i((axis*17).round())
        var fallen := i>=24 and i<=26 and not bandit
        if fallen and i==26:
            fallen_watch(cell)
            page.blit_rect(cell,Rect2i(Vector2i.ZERO,SIZE),Vector2i(source(i).position))
            continue
        if not bandit: Guard.shortbow(cell,body)
        var back := PIVOT+Vector2i(8+p[3],-1)
        var heel := PIVOT+Vector2i(-7-p[3],0)
        if i>=8 and i<=19:
            # Push off the rear foot, then bring it forward to brake the lunge.
            back.x+=roundi(stride(i)*.24)
            heel.y-=[1,3,4,2,0,0,0,1,3,3,1,0][i-8]
        if fallen: back.x+=(i-23)*3
        Guard.leg(cell,body+Vector2i(4,-16),back,false)
        Guard.leg(cell,body+Vector2i(-5,-16),heel,true)
        Guard.arm(cell,body+Vector2i(-5,-28),front+Vector2i(5,5),front)
        Guard.ink(cell,body+Vector2i(-9,-32),CHEST if bandit else Guard.COAT)
        var elbow := grip+Vector2i(7,1)
        Guard.arm(cell,body+Vector2i(4,-27),elbow,grip)
        Guard.ink(cell,body+Vector2i(-1,-30),PAULDRON if bandit else Guard.PAULDRON)
        if bandit:
            cell.blend_rect(hood,Rect2i(16,28*64+2,32,26),body+Vector2i(-17+p[2],-54))
        else:
            var pennant := 1 if i in [1,4,5,6,7,20,21] else (-1 if i in [9,10,11,12] else 0)
            var bow_head := Vector2i(-6,7) if i==25 else Vector2i.ZERO
            Guard.face(cell,body+Vector2i(-12+p[2],-53)+bow_head,pennant,i==21 or fallen)
        weapon(cell,grip,axis,front)
        page.blit_rect(cell,Rect2i(Vector2i.ZERO,SIZE),Vector2i(source(i).position))
    if bandit:
        raider=ImageTexture.create_from_image(page)
        return raider
    atlas = ImageTexture.create_from_image(page)
    return atlas
