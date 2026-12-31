extends Node2D
## Mushroom placements are offsets from real tree roots. Keep the camp
## and four Forest Path study beds within reach from open ground. Other
## clumps are scenery and use the same Mycology recognition stages.
## Each row is root x/y and offset x/y in ground pixels.
const CAMP := [1663,1595,-29,7]
const FOREST_BEDS := {"glade_caps":[143,775,22,11],"oak_caps":[1925,744,-21,10],"windfall_caps":[565,210,-22,9],"fern_caps":[578,1257,18,10]}
const BANK := [375,145,-21,12]
const CISTERN := [852,538,-19,-10]
const CLAMP := [732,528,-17,-14]
const STUDY := {
    "forest_path":FOREST_BEDS,
    "witch_clearing":{"rush_caps":BANK},
    "wizard_tower_outer":{"pail_caps":CISTERN},
    "charcoal_ring":{"clamp_caps":CLAMP}
}
const NEEDS := {"rush_caps":"rush_gap","pail_caps":"pail_run","windfall_caps":"deer_slot"}
const VERGES := {
    "amulet_hollow":[CAMP,[2507,1696,32,5],[1617,1851,-24,12],[1328,1378,23,12],
        [1956,1568,23,7],[3307,1214,-26,12],[1641,642,20,14],[1356,967,-23,11],
        [2194,1808,23,12],[2847,1490,-20,14],[1810,2139,23,10]],
    "orchard_row":[[530,1470,20,8],[829,1193,22,12],[1190,1330,-27,6],[673,1636,19,9],
        [651,895,-20,14],[376,839,-23,9],[223,1244,23,13],[924,907,-20,13],
        [1044,610,20,12],[1285,809,-24,9],[1913,1178,25,12],[2400,844,-23,10],
        [2744,827,-22,12],[2980,705,22,12],[3421,529,-21,10],[3317,314,20,14]],
    "bandit_camp":[[195,897,24,11],[195,1183,25,10],[311,1286,-21,13],[203,561,22,12]],
    "forest_path":[FOREST_BEDS.glade_caps,FOREST_BEDS.oak_caps,FOREST_BEDS.windfall_caps,FOREST_BEDS.fern_caps,[484,779,-18,7],[835,248,-24,9],[1246,457,19,10],[2001,315,-24,11],[1669,505,20,11],[1596,1080,-22,9],[1087,1083,-22,11],[65,998,22,8],[970,914,-21,10],[1432,1005,22,9],[712,629,-21,8]],
    "charcoal_ring":[[191,656,23,12],[36,448,20,15],[272,177,20,10],CLAMP,[965,467,22,15]],
    "bell_relay":[[119,601,19,15],[424,653,22,11],[78,276,-23,10],[481,167,24,10]],
    "witch_clearing":[BANK,[302,632,-25,13],[728,661,22,13],[915,537,-24,9],[1023,398,-25,12],[85,345,21,12]],
    "old_mill":[[843,587,23,10],[1035,404,-20,12],[794,236,21,9],[566,153,-20,11]],
    "wizard_tower_outer":[[305,684,23,15],[733,696,23,10],CISTERN,[313,248,-22,13],[86,289,-21,11]],
    "ridge_beacon":[[47,476,23,12],[370,641,23,9],[784,583,22,13]]
}
# The camp bed carries the two hand-painted teaching caps in signs.gd.
# Keep their moss and both stems together when editing the tree or its offset.
const CAMP_BED := Vector2(CAMP[0] + CAMP[2], CAMP[1] + CAMP[3])
const CAMP_GILLS := CAMP_BED + Vector2(-7, 2)
const CAMP_SPOTS := CAMP_BED + Vector2(9, 4)

const COPPICE := {
    "amulet_hollow":[[2194,1808],[1617,1851],[1328,1378],[1956,1568],[3307,1214],[1641,642],[1356,967],[1663,1595],[1810,2139],[2847,1490],[2507,1696]],
    "forest_path":[[143,775],[1925,744],[565,210],[578,1257],[484,779],[835,248],[1246,457],[2001,315],[1669,505],[1596,1080],[1087,1083],[65,998],[970,914],[1432,1005],[712,629]],
    "charcoal_ring":[[191,656],[36,448],[272,177],[CLAMP[0],CLAMP[1]],[965,467]],
    "bell_relay":[[119,601],[424,653],[78,276],[481,167]],
    "witch_clearing":[[BANK[0],BANK[1]],[302,632],[728,661],[915,537],[1023,398],[85,345]],
    "old_mill":[[843,587],[1035,404],[794,236],[566,153]],
    "wizard_tower_outer":[[305,684],[733,696],[CISTERN[0],CISTERN[1]],[313,248],[86,289]],
    "ridge_beacon":[[47,476],[370,641],[784,583]]
}

static func forest_bed(id: String, area := "forest_path") -> Vector2:
    var row: Array = STUDY[area][id]
    return Vector2(row[0]+row[2],row[1]+row[3])

static func detail(key: String,props: Array) -> void:
    var n := 0
    for p in VERGES.get(key,[]):
        var kind := "flycap" if n%3 else "chanterelle"
        if key=="amulet_hollow" and p==CAMP: kind = "study-moss"
        if key in STUDY and p in STUDY[key].values(): kind = "study-moss"
        props.append([kind,p[0]+p[2],p[1]+p[3]])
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
