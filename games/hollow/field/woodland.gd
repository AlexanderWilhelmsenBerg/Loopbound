extends Node2D
## Mushroom placements are offsets from real tree roots. Keep the two
## teaching colonies within reach of the camp and bank prompts. Other
## clumps are scenery and use the same Mycology recognition stages.
## Each row is root x/y and offset x/y in ground pixels.
const VERGES := {
    "amulet_hollow":[[1663,1601,43,22],[2507,1696,40,12],[1617,1851,-26,25],[1328,1378,32,21],
        [1956,1568,29,27],[3307,1214,-34,27],[1641,642,27,23],[1356,967,-26,24],
        [2194,1808,32,24],[2847,1490,-23,28],[1810,2139,40,20]],
    "orchard_row":[[530,1470,20,8],[829,1193,22,12],[1190,1330,-27,6],[673,1636,19,9],
        [651,895,-32,28],[376,839,-37,19],[223,1244,35,29],[924,907,-36,25],
        [1044,610,34,27],[1285,809,-34,26],[1913,1178,34,28],[2400,844,38,31],
        [2744,827,-36,24],[2980,705,38,25],[3421,529,-34,25],[3317,314,29,27]],
    "bandit_camp":[[195,897,34,25],[195,1183,35,23],[376,1191,-26,26],[203,561,32,21]],
    "forest_path":[[175,669,-31,22],[475,604,30,19],[97,397,34,18],[789,493,-23,25],[925,365,25,23],[454,101,26,25]],
    "charcoal_ring":[[191,656,25,24],[36,448,29,20],[272,177,29,22],[813,581,-26,23],[965,467,24,20]],
    "bell_relay":[[119,601,28,20],[424,653,24,23],[78,276,-25,22],[481,167,33,22]],
    "witch_clearing":[[302,632,-27,25],[728,661,24,25],[915,537,-26,21],[1023,398,-27,24],[85,345,23,24]],
    "old_mill":[[843,587,32,22],[1035,404,-22,24],[794,236,30,21],[566,153,-22,23]],
    "wizard_tower_outer":[[305,684,32,20],[733,696,32,15],[888,552,27,25],[313,248,-24,25],[86,289,-23,23]],
    "ridge_beacon":[[47,476,32,24],[370,641,32,21],[784,583,31,25]]
}
const COPPICE := {
    "amulet_hollow":[[2194,1808],[1617,1851],[1328,1378],[1956,1568],[3307,1214],[1641,642],[1356,967],[1663,1601],[1810,2139],[2847,1490],[2507,1696]],
    "forest_path":[[175,669],[475,604],[97,397],[789,493],[925,365],[454,101]],
    "charcoal_ring":[[191,656],[36,448],[272,177],[813,581],[965,467]],
    "bell_relay":[[119,601],[424,653],[78,276],[481,167]],
    "witch_clearing":[[302,632],[728,661],[915,537],[1023,398],[85,345]],
    "old_mill":[[843,587],[1035,404],[794,236],[566,153]],
    "wizard_tower_outer":[[305,684],[733,696],[888,552],[313,248],[86,289]],
    "ridge_beacon":[[47,476],[370,641],[784,583]]
}

static func detail(key: String,props: Array) -> void:
    var n := 0
    for p in VERGES.get(key,[]):
        props.append(["flycap" if n%3 else "chanterelle",p[0]+p[2],p[1]+p[3]])
        n+=1
    for p in COPPICE.get(key,[]):
        var tree := "crown%d.%d"%[n%9,0 if key=="amulet_hollow" else 1+n%2]
        props.append([tree,p[0],p[1],154,143,124,n%2==1])
        n+=1

var time := 0.
var bounds := Rect2()
var cast := Vector2.ZERO
var flight := -1
var anchor := Vector2.ZERO
var phase := 0.
var facing := 1.

func update(key: String,t: float,view: Rect2,direction: Vector2,night: float) -> void:
    time = t
    bounds = view
    cast = direction
    var lap := floori(t/28.)
    phase = fposmod(t,28.)-3.-float((lap*7)%11)
    visible = VERGES.has(key) and phase>=0. and phase<6. and night<.75
    if not visible:
        flight = -1
        return
    if flight!=lap:
        flight = lap
        anchor = view.position
        facing = 1. if lap%2==0 else -1.
    queue_redraw()

func wing(p: Vector2,side: float,lift: float,bend: float,ink: Color) -> void:
    var elbow := Vector2(side*5,lift*.62-1).round()
    var tip := Vector2(side*12,lift+bend).round()
    draw_line(p,p+elbow,ink,3.)
    draw_line(p+elbow,p+tip,ink,2.)
    draw_line(p+elbow+Vector2(0,2),p+tip+Vector2(-side*3,2),ink,1.)

func _draw() -> void:
    for j in 3+flight%3:
        var f := time+j*1.7
        var u := (phase-j*.27)/4.4
        var x := lerpf(-44,bounds.size.x+44,u if facing>0 else 1.-u)
        var y := 104.+j*19.+32.*sin(u*4.+flight)+5.*sin(f*3.)
        var p := (anchor+Vector2(x,y)).round()
        var flap := sin(f*13.)*smoothstep(-.42,.36,sin(f*2.5))
        var bend := sin(f*13.-1.5)*2.
        for shadow in [true,false]:
            var a := p+(Vector2(0,71)+cast*70.).round() if shadow else p
            var ink := Color("15163245") if shadow else Color("1a2032")
            for side in [-1.,1.]:
                wing(a,side,flap*7.-2+side*2.*cos(f*3.),bend,ink)
            draw_rect(Rect2(a-Vector2(2,3),Vector2(4,7)),ink)
            draw_line(a+Vector2(0,1),a+Vector2(-4*facing,6),ink,2.)
            if not shadow:
                draw_line(a+Vector2(-1,1),a+Vector2(2,-1),Color("e5cfa1"),2.)
                draw_rect(Rect2(a+Vector2(facing*2,-3),Vector2(2,1)),Color("efa34c"))
