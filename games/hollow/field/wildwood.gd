extends RefCounted
## Local wildlife and trail signs. Every position is a heel on the forest
## survey. Field projection happens only when the sprite is drawn.
const Glade := preload("res://field/practice/glade.gd")
const Sense := preload("res://field/awareness.gd")
const Scenery := preload("res://field/scenery.gd")
const LEAF := [Color("ffb449"),Color("ce6125"),Color("ebcc5c")]
const PAIRS := [Vector2(-3,-2),Vector2(3,-3)]
# Species, feeding spot and cover. The doe in the glade stays behind the hazel.
const RUNS := [
    [1,Vector2(882,972),Vector2(970,1002)],
    [2,Vector2(1412,814),Vector2(1291,872)],
    [3,Vector2(456,253),Vector2(239,244)],
    [1,Vector2(1490,1172),Vector2(1385,1102)]
]
const FLOWERS := [Vector2(317,773),Vector2(540,228),Vector2(1338,874),Vector2(1700,726),Vector2(783,1085)]
# Wild animals avoid streets and active work yards. Survey each feeding
# position together with a short, unobstructed line back to cover.
const RUNS_BY_AREA := {
    "forest_path":RUNS,
    "amulet_hollow":[[1,Vector2(2018,1375),Vector2(2126,1372)]],
    "orchard_row":[[1,Vector2(1067,1407),Vector2(989,1349)]],
    "charcoal_ring":[[2,Vector2(652,453),Vector2(780,417)]],
    "wizard_tower_outer":[[1,Vector2(575,575),Vector2(626,632)]]
}
const BLOOMS := {
    "forest_path":FLOWERS,
    "orchard_row":[Vector2(1277,1434),Vector2(2470,578)],
    "amulet_hollow":[Vector2(3040,1165),Vector2(2731,1660)],
    "witch_clearing":[Vector2(886,368),Vector2(588,390)],
    "old_mill":[Vector2(713,548),Vector2(592,504)],
    "bell_relay":[Vector2(694,135),Vector2(388,368)],
    "ridge_beacon":[Vector2(311,321)],
    "wizard_tower_outer":[Vector2(661,353)]
}
var spooked := {}

# A roe doe uses the existing pixel sprite cache. Fold her legs for the
# push-off and extend them for the bound, keeping the shadow on the ground.
const COAT := {"#":"28192a","w":"ffebc2","h":"ffbc63","o":"c0773e","b":"844130","d":"532c35"}
const DOE := [
    "     ##       ###                         ",
    "     #b#    ##hh#",
    "     #ob#  #hwb#",
    "      #oh##hwb#",
    "      #hoooo##",
    "     #hhbooo#",
    "    #h#woobbb#",
    "   #ho##oobbb#",
    "  #hhoooobboob#",
    "##wwoobbbbboob#",
    "#wwww##wwboooob#                ###",
    " ##### #whooooob#     ##########hhb##",
    "       #wwoooooob#####hhhhhhhhhooooob#",
    "        #whooooooohhhhhhooooooooooooob###",
    "        #whoooooohoooowooooowooohhooobww#",
    "         #woooooooowooooohooooowooooobw#",
    "         #whoooooooohowoooowooooooobbb#",
    "         #wbooooboooooooooooooobboobbd#",
    "         #wbooobbbbbbbboooooobboooobd#",
    "          #wboobddbbbbbbbbbbbbbooobbd#",
    "          #wboobwwwddddddwwwwwboobbd#",
    "           #bob#d##wwwwww####boobbd#",
    "           #bob#d########   #bobbd#",
    "           #bb#dd#          #bb#bd#"
]
const STANCES := [
    [
        "           #ob#d#           #ob##bd#",
        "           #ob#d#            #ob##d#",
        "           #ob#d#             #ob#d#",
        "           #b##d#             #ob#d#",
        "           #b##d#             #b##d#",
        "           #b##d#            #b# #d#",
        "          #b####             #b####",
        "          ###               ###"
    ],
    [
        "          #bo##d#           #ob#bd#",
        "          #o# #dd#           #oo#bd#",
        "         #b#   #dd#           #oo#dd#",
        "        #b#     #dd#           #ob##d#",
        "       #b#       ###            #b# ##",
        "      #b#                      ##b#",
        "     #b#                       ###",
        "     ##"
    ],
    [
        "           #ob#dd#           #bb#dd#",
        "            #ob##dd#         #ob#dd#",
        "             #ob####        #ob##d#",
        "             #bo#          #ob##d#",
        "            #bb#          #bb####",
        "           #bb#          #bb#",
        "          ####          ####",
        ""
    ]
]
var doe_frames: Array[Texture2D] = []

func doe_frame(flight: float) -> Texture2D:
    if doe_frames.is_empty():
        for i in STANCES.size():
            doe_frames.append(Glade.Signs.sprite("birch-doe"+str(i),DOE+STANCES[i],COAT))
    return doe_frames[0 if flight==0. else 1+int(sin(flight*PI*4.)<0.)]

func draw(c: Node2D, j: RefCounted, view: Rect2, t: float, night: float) -> void:
    var focus := Sense.active(j)
    var skill: int = j.learning.score("tracking",j.facts)
    var routes: Dictionary = j.areas[j.area].get("hidden_paths",{})
    for key in routes:
        var path: Dictionary = routes[key]
        var known: bool = j.learning.knows(key,j.facts)
        var sign: String = path.get("sign","hoof" if key=="deer_slot" else "coal")
        for i in range(0,path.screen.size(),2):
            var base := Vector2(path.screen[i],path.screen[i+1])*3.
            if view.has_point(base) and (not known or j.area=="forest_path"):
                var offset := Vector2(0,-7) if key=="rush_gap" else Vector2.ZERO
                screen(c,c.anchor(base).round()+offset,known,sign=="hoof",t)
        if known or skill>=path.rank or focus:
            spoor(c,path.line,sign,known,view,focus,t)
            if focus and not known:
                for id in path.mouths:
                    if not view.has_point(j.sites[id]): continue
                    var at: Vector2 = c.anchor(j.sites[id]).round()
                    Sense.shimmer(c,at,t)
                    if skill<path.rank:
                        c.draw_rect(Rect2(at-Vector2(48,76),Vector2(96,24)),Sense.INK)
                        c.draw_string(ThemeDB.fallback_font,at-Vector2(48,59),"Tracking %d" % j.learning.threshold("tracking",path.rank),HORIZONTAL_ALIGNMENT_CENTER,96,15,Sense.GOLD)
    if not c.overview:
        var runs: Array = RUNS_BY_AREA.get(j.area,[])
        for i in runs.size():
            if j.area=="forest_path" and i==2 and not j.learning.knows("deer_slot",j.facts): continue
            animal(c,i,runs[i],view,t,night)
        if j.area=="forest_path" and view.has_point(Vector2(1356,506)): hearth(c,c.anchor(Vector2(1356,506)),t)
        for bed in BLOOMS.get(j.area,[]):
            if view.has_point(bed): insects(c,c.anchor(bed),t,night)
        if j.area in BLOOMS or j.area=="charcoal_ring":
            litter(c,view,t,c.route.SIZE if c.route.in_hollow() else j.extent)

# Each track sits on the actual curve. Keep inner prints hidden before
# discovery. The courier's red thread is reserved for Signs.cart_trail.
func spoor(c: Node2D, line: Array, sign: String, open: bool, view: Rect2, focus: bool, t: float) -> void:
    var count := 0
    var gap := 3.
    for i in range(0,line.size()-2,2):
        var a := Vector2(line[i],line[i+1])*3.
        var b := Vector2(line[i+2],line[i+3])*3.
        var axis := a.direction_to(b)
        var distance := a.distance_to(b)
        while gap<distance:
            var p := a+axis*gap+axis.orthogonal()*(4 if count%2 else -4)
            count+=1
            gap+=23. if sign=="hoof" else 19.
            if not open:
                if sign=="hoof" and count>(6 if line.size()>20 else 3): continue
                if sign!="hoof" and count>4 and i<line.size()-8: continue
            if not view.has_point(p): continue
            var at: Vector2 = c.anchor(p).round()
            if sign=="boot":
                Glade.Signs.footprint(c,at,axis.angle()+PI*.5)
            elif sign=="hoof":
                c.draw_set_transform(at,axis.angle()+PI*.5,Vector2.ONE)
                for point in PAIRS:
                    c.draw_rect(Rect2(point+Vector2.DOWN,Vector2(3,6)),Color("dfad67"))
                    c.draw_rect(Rect2(point,Vector2(3,6)),Color("412736"))
                    c.draw_rect(Rect2(point+Vector2(1,-1),Vector2(2,2)),Color("412736"))
                c.draw_set_transform(Vector2.ZERO)
            else:
                c.draw_rect(Rect2(at,Vector2(5,4)),Color("191d27"))
                c.draw_rect(Rect2(at+Vector2(1,0),Vector2(3,1)),Color("9f9b84"))
                c.draw_rect(Rect2(at+Vector2(6,4),Vector2(3,2)),Color("303039"))
            if focus and count%3==1: Sense.shimmer(c,at,t)
        gap-=distance

# Branches part at the same moment the guide and the collision mask change.
func screen(c: Node2D, p: Vector2, open: bool, deer: bool, t: float) -> void:
    for side: int in [-1,1]:
        var spread := 38. if open else 11.
        var offset := Vector2(0,side*spread*.8) if deer else Vector2(side*spread,0)
        var root := p+offset+Vector2(0,15)
        var uv: Array = Scenery.plan.atlas["crown4.2" if side>0 else "crown5.1"]
        var size := Vector2(63,37) if open else Vector2(84,49)
        var sway := Vector2(roundf(2.*sin(t*1.4+side+p.y)),0)
        Glade.shade(c,root.round()-Vector2(0,4),size.x*.36)
        var top := (root+sway-Vector2(size.x*.5,size.y)).round()
        c.draw_texture_rect_region(Scenery.ATLAS,Rect2(top,size),Rect2(uv[0],uv[1],uv[2],uv[3]*.69),Color(.9,.88,.78))

# Idle in the grass, then bound into cover and wait until the player leaves.
func animal(c: Node2D, i: int, row: Array, view: Rect2, t: float, night: float) -> void:
    var start: Vector2 = row[1]
    var end: Vector2 = row[2]
    if not view.has_point(start): return
    var d: float = c.route.point.distance_to(start)
    if spooked.has(i) and d>248.: spooked.erase(i)
    if night>.7 and row[0]==1: return
    if not spooked.has(i) and d<(147. if c.route.motion.request=="Run" else 95.): spooked[i]=t
    var flight := 0.
    if spooked.has(i):
        flight=clampf((t-float(spooked[i]))/.87,0.,1.)
        if flight>=1.: return
    var cycle := fposmod(t*.31+i*.27,1.)
    var hop := sin(PI*clampf(cycle*4.,0.,1.))
    var at := start.lerp(end,flight)
    var lift := hop*(1. if row[0]==3 else 3.) if flight==0. else absf(sin(flight*4.*PI))*10.
    var feet: Vector2 = c.anchor(at).round()
    var texture := doe_frame(flight) if row[0]==3 else Glade.texture(row[0])
    var size := texture.get_size() if row[0]==3 else (texture.get_size()*1.25).round()
    Glade.shade(c,feet,size.x*.44)
    var turn := -1. if end.x>start.x else 1.
    c.draw_set_transform(feet-Vector2(0,roundf(lift)),0.,Vector2(turn,1.))
    c.draw_texture_rect(texture,Rect2(-size.x*.5,-size.y,size.x,size.y),false,Color(1,1,1,1.-smoothstep(.77,1.,flight)))
    c.draw_set_transform(Vector2.ZERO)

func hearth(c: Node2D, p: Vector2, t: float) -> void:
    for n in 11:
        var age := fposmod(t*.24+n*.091,1.)
        var at := p+Vector2(age*age*39.+sin(age*8.+t)*age*8.,-22.-66.*age)
        var radius := floorf(2.+age*9.)
        c.draw_rect(Rect2(at.round()-Vector2(radius,0),Vector2(radius*2.,radius)),Color(.88,.86,.75,(1.-age)*.49))

func insects(c: Node2D, p: Vector2, t: float, night: float) -> void:
    for i in 4:
        var phase := t*(1.+i*.13)+i*3.+p.x
        var q := (p+Vector2(sin(phase*.72)*48.,cos(phase)*15.+sin(phase*3.)*4.-12.)).round()
        if night>.35:
            var alpha := maxf(0.,sin(phase*2.))
            c.draw_circle(q,5,Color(1,.9,.31,.17*alpha))
            c.draw_rect(Rect2(q,Vector2(2,2)),Color(1,.97,.58,alpha))
        else:
            c.draw_rect(Rect2(q,Vector2(1,3)),Color("4a281e"))
            var width := 1+roundi(absf(sin(phase*7.))*2.)
            for side: int in [-1,1]:
                c.draw_rect(Rect2(q+Vector2(1 if side>0 else -width,-1),Vector2(width,3)),Color("fff5bf"))

func litter(c: Node2D, view: Rect2, t: float, size: Vector2) -> void:
    for i in clampi(roundi(size.x*size.y/60000.),16,112):
        var p := Vector2((i*883)%int(size.x),(i*503)%int(size.y))
        if not view.has_point(p): continue
        var age := fposmod(i*.741+t*.14,1.)
        var sway := sin(age*16.+i)
        var q: Vector2 = c.anchor(p)+Vector2(12.*sway+age*35.,(age-1.)*127.)
        var ink: Color = LEAF[i%3]
        ink.a = .87*smoothstep(0.,.14,age)*(1.-smoothstep(.78,1.,age))
        c.draw_rect(Rect2(q.round(),Vector2(3+roundf(sway),2)),ink)
        c.draw_rect(Rect2(q.round()+Vector2(sway*2.,-1).round(),Vector2(2,1)),ink)
