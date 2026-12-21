extends Node2D
## Clumps sit on the verge, clear of every path and stage mark. The narrower
## paintings use field-space coordinates, as do actors and the compass.
const VERGES := {
    "amulet_hollow":[[1742,1796],[2033,1809],[1861,1671],[1654,1462],[1746,1228],[1491,1286],[1057,1140],[497,890],[1469,774],[1367,524],[2937,1152],[3201,1184],[2714,1650],[2224,1981],[1600,2031]],
    "orchard_row":[[630,1484],[848,1468],[555,1310],[464,1142],[324,891],[706,792],[960,725],[1077,599],[1542,531],[1924,1084],[2341,947],[2818,837],[3274,489],[3501,358]],
    "forest_path":[[131,563],[302,471],[411,457],[418,323],[530,244],[705,298],[925,221],[332,233]],
    "charcoal_ring":[[140,501],[303,421],[288,201],[452,270],[644,182],[709,334],[826,442]],
    "bell_relay":[[86,386],[202,433],[295,364],[377,484],[547,527],[604,324]],
    "witch_clearing":[[241,478],[401,431],[290,284],[664,414],[852,510],[563,557],[305,212]],
    "old_mill":[[663,432],[730,342],[904,315],[706,235],[549,552]],
    "wizard_tower_outer":[[415,592],[640,589],[814,468],[247,312],[285,481],[363,351]],
    "ridge_beacon":[[109,582],[299,480],[611,341],[839,247]],
    "bandit_camp":[[357,1106],[685,720],[926,693],[1586,805],[2089,564],[746,1297],[1801,1160]]
}
const COPPICE := {
    "amulet_hollow":[[2194,1808],[1617,1851],[1328,1378],[1956,1568],[3307,1214],[1641,642],[1356,967],[907,839],[1810,2139],[2847,1490]],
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
        props.append(["flycap" if n%3 else "chanterelle",p[0],p[1]])
        if n%2==1: props.append(["hedge-crown2",p[0]+24,p[1]-5,58,27,27,false])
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
