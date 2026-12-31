extends RefCounted
## Materials carried along the road help identify a fork. The underlying
## floor and the player's knowledge decide which traces can be shown.
const Signs := preload("res://field/practice/signs.gd")
const Glade := preload("res://field/practice/glade.gd")
const Sense := preload("res://field/awareness.gd")
const Works := preload("res://field/waterworks.gd")
static var trails: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://field/traces.json"))
const CHIPS := {
    "coal":[Color("231c22"),Color("65534a")],
    "slate":[Color("4a454b"),Color("b8b6aa")],
    "meal":[Color("78502d"),Color("ffdb82")],
    "bark":[Color("713c27"),Color("d68a42")]
}

static func visible(j: RefCounted, row: Dictionary, focus: bool) -> bool:
    if row.get("focus",false) and not focus: return false
    if row.has("gate") and not j.Vale.visible(j,row.gate): return false
    if row.has("trail") and not j.revealed(row.trail): return false
    return not row.has("need") or row.need in j.facts

static func draw(c: Node2D, j: RefCounted, view: Rect2, t: float, night: float) -> void:
    if c.overview: return
    var focus := Sense.active(j)
    for row in trails.get(j.area,[]):
        if visible(j,row,focus): scatter(c,j,row,view,focus,t)
    match j.area:
        "orchard_row":
            if view.has_point(Vector2(1184,1342)) and "raid" not in j.facts:
                orchard(c,t)
        "amulet_hollow":
            if view.has_point(Vector2(3005,1117)) and "scroll_life_study" in j.facts and "scroll_life_material" not in j.facts:
                pulse(c,c.anchor(Vector2(3005,1117)),t,Color("90ffac"))
        "wizard_tower_outer": approach(c,j,t)
        "wizard_tower_inner": chamber(c,j,t)
        "witch_clearing": surgery(c,j,t)
        "slate_quarry": quarry(c,j)
        "charcoal_ring": clamp_floor(c,j,t)
        "ridge_beacon": ridge(c,j,t)
        "bell_relay": Works.relay(c,j,t)
        "old_mill": Works.mill(c,j,t)
        "bandit_camp":
            if view.has_point(Vector2(1210,865)): smoke(c,c.anchor(Vector2(1200,847)),t,.29)
        "village_bellhollow":
            if view.has_point(Vector2(1220,2490)) and night<.45:
                crow(c,c.anchor(Vector2(1217,2480)),t,-1)

static func scatter(c: Node2D, j: RefCounted, row: Dictionary, view: Rect2, focus: bool, t: float) -> void:
    var pts: Array = row.line
    var kind: String = row.kind
    var gap := 6.
    var n := 0
    var stride := 18. if kind=="rut" else (23. if kind in ["boot","hoof","paw"] else 35.)
    for i in range(0,pts.size()-2,2):
        var a: Vector2 = j.location(j.area,[pts[i],pts[i+1]])
        var b: Vector2 = j.location(j.area,[pts[i+2],pts[i+3]])
        var axis := a.direction_to(b)
        var span := a.distance_to(b)
        while gap<span:
            var p := a+axis*gap
            n+=1
            gap+=stride
            if not view.has_point(p): continue
            if kind=="rut":
                for side: int in [-1,1]:
                    var at := p+axis.orthogonal()*side*6.
                    var u: Vector2 = c.anchor(at).round()
                    var v: Vector2 = c.anchor(at+axis*(13-n%5)).round()
                    c.draw_line(u,v,Color("45222488"),2.)
                    c.draw_line(u+Vector2.DOWN*2,v+Vector2.DOWN*2,Color("ffdb965e"))
            else:
                var q: Vector2 = c.anchor(p+axis.orthogonal()*(4 if n%2 else -4)).round()
                match kind:
                    "boot": Signs.footprint(c,q,axis.angle()+PI*.5)
                    "paw","hoof":
                        c.draw_set_transform(q,axis.angle()+PI*.5)
                        for side: int in [-1,1]:
                            var h := 3 if kind=="paw" or (row.has("trail") and n%4==1) else 6
                            c.draw_rect(Rect2(side*2,0,2,h),Color("493028"))
                            c.draw_rect(Rect2(side*2,h,2,1),Color("e7bf84"))
                        c.draw_set_transform(Vector2.ZERO)
                    _:
                        var colors: Array = CHIPS[kind]
                        var damp: bool = kind=="meal" and "scroll_manaControl_trial" not in j.facts
                        for k in 5:
                            var bit := q+Vector2((n*7+k*11)%19-9,(n+k*5)%11-5)
                            var wide := 3+(k+n)%4
                            c.draw_rect(Rect2(bit+Vector2.DOWN,Vector2(wide+1,3)),Color("331f2280"))
                            c.draw_rect(Rect2(bit,Vector2(wide,3)),colors[0])
                            c.draw_rect(Rect2(bit+Vector2(1,0),Vector2(wide-1,1)),Color("e4ad55") if damp else colors[1])
            if focus and n%4==1: Sense.shimmer(c,c.anchor(p),t)
        gap-=span

const CROW := [
    "     ###       ",
    "    #bbh#",
    "  ###bwh#",
    " #hh#bbb##",
    "     #bbbh##",
    "     #bbaabb#",
    "      #bbbb###",
    "       ####  ##"
]
const FEATHER := {"#":"19172b","a":"34304c","b":"29263a","h":"75678e","w":"fff2ca"}

static func crow(c: Node2D, p: Vector2, t: float, side: int) -> void:
    var tex := Signs.sprite("orchard_crow",CROW,FEATHER)
    var down := maxf(0.,sin(t*3.))**7
    c.draw_set_transform(p.round(),0.,Vector2(side,1))
    for x in [-3,2]: c.draw_rect(Rect2(x,-5,1,5),Glade.INK)
    c.draw_set_transform((p-Vector2(0,6)).round(),-side*.7*down,Vector2(side,1))
    c.draw_texture_rect(tex,Rect2(-11,-10,23,12),false)
    c.draw_set_transform(Vector2.ZERO)

static func orchard(c: Node2D, t: float) -> void:
    var i := 0
    for foot in [Vector2(1147,1337),Vector2(1172,1370),Vector2(1227,1391),Vector2(1190,1248)]:
        var at: Vector2 = c.anchor(foot)
        if i<3: Glade.shade(c,at,9)
        crow(c,at,(t+i) if i<3 else 0.,1 if i%2 else -1)
        i+=1

static func pulse(c: Node2D, at: Vector2, t: float, hue: Color) -> void:
    var pulse_size := maxf(0.,sin(t*5.))**4
    for k in 4:
        c.draw_circle(at,3+k*(3.+2.*pulse_size),Color(hue,.12-.024*k))
    c.draw_rect(Rect2(at.round()-Vector2(2,2),Vector2(4,4)),hue)

static func smoke(c: Node2D, at: Vector2, t: float, strength: float) -> void:
    for i in 19:
        var age := fposmod(t*.23+i/19.,1.)
        var puff := at+Vector2(age*age*55.+sin(age*8.+t)*age*13.,-87.*age)
        var w := floorf(3.+age*9.)
        c.draw_rect(Rect2(puff.round()-Vector2(w,0),Vector2(w*2.,w)),Color(.91,.88,.79,strength*(1.-age)))

static func surgery(c: Node2D, j: RefCounted, t: float) -> void:
    if "life_done" in j.facts:
        var pos := Vector2(896+roundf(10.*sin(t*1.8)),225)
        Glade.shade(c,pos,16)
        c.draw_texture_rect(Glade.texture(1),Rect2(pos-Vector2(16,20),Vector2(33,21)),false)
        return
    if "scroll_life_visit" not in j.facts: return
    var rabbit := Vector2(763,363)
    Glade.shade(c,rabbit,18)
    c.draw_texture_rect(Glade.texture(1),Rect2(rabbit-Vector2(17,21),Vector2(35,21)),false)
    var foot := rabbit+Vector2(9,-3)
    if "scroll_life_study" not in j.facts:
        var hand: Vector2 = c.person_position("witch")+Vector2(10,-19)
        for i in 46:
            var u := i/45.
            var p := hand.lerp(foot,u)+Vector2(8.*sin(u*PI),sin(u*PI)*12.)
            c.draw_rect(Rect2(p.round(),Vector2(2,2)),Color("9bff9b"))
            if i==int(fposmod(t*.67,1.)*46.): pulse(c,p,t,Color("ccffbe"))
    if "scroll_life_trial" not in j.facts: pulse(c,foot,t,Color("88fcaa"))

const BRASS := Color("edbb6b")
const WOOD := Color("513039")
const NIGHT := Color("17192b")

static func approach(c: Node2D, j: RefCounted, t: float) -> void:
    # The water carriers lower a pail here. Keep the retaining wall solid.
    var rim := Vector2(865,383)
    for i in 4:
        c.draw_arc(rim+Vector2(13,0),6.+i*2.,0.,TAU,16,Color("b47840"),2.)
    c.draw_rect(Rect2(rim-Vector2(13,14),Vector2(17,15)),NIGHT)
    for i in 4: c.draw_rect(Rect2(rim+Vector2(-12+i*4,-13),Vector2(3,13)),Color("9d6436"))
    c.draw_rect(Rect2(rim-Vector2(13,10),Vector2(17,2)),BRASS)
    for i in 4:
        var ribbon := Vector2(368+i*5,110-i%2*9)
        var tip := ribbon+Vector2(roundf(sin(t*3.+i)*3.),10+i%3)
        c.draw_line(ribbon,tip,WOOD,4.)
        c.draw_line(ribbon,tip,Color("f7dcad"),2.)
    if "open_gate" in j.facts:
        var threshold := PackedVector2Array([Vector2(524,371),Vector2(524,320),Vector2(537,301),Vector2(562,294),Vector2(587,300),Vector2(601,320),Vector2(601,372)])
        c.draw_colored_polygon(threshold,NIGHT)
        for i in 4: c.draw_rect(Rect2(525,345+i*7,75,6),Color("292b3c").lightened(.065*i))
    elif "copy_lock" in j.facts:
        pulse(c,Vector2(563,343),t,Color("ffd373"))

static func folio(c: Node2D, at: Vector2, sealed: bool) -> void:
    c.draw_rect(Rect2(at-Vector2(15,7),Vector2(33,21)),NIGHT)
    c.draw_rect(Rect2(at-Vector2(14,8),Vector2(31,19)),Color("883f34"))
    for side: int in [-1,1]:
        var left := at+Vector2(-12 if side<0 else 1,-9)
        c.draw_rect(Rect2(left,Vector2(12,17)),Color("f5dba0") if side>0 else Color("e0b87d"))
        for n in 4: c.draw_rect(Rect2(left+Vector2(2,3+n*3),Vector2(7-(n*3)%4,1)),WOOD)
    if sealed:
        c.draw_circle(at+Vector2(11,5),4,Color("a02834"))
        c.draw_circle(at+Vector2(10,4),1,BRASS)

static func chamber(c: Node2D, j: RefCounted, t: float) -> void:
    var live: bool = "rescued" not in j.facts
    var center := Vector2(540,375)
    var count := 84
    # Twin inlaid channels frame the altar. Their light travels in opposite
    # directions until the witness breaks the return.
    for side: int in [-1,1]:
        var ink := Color("61e4cd") if side<0 else Color("e69a69")
        var lit: bool = live and (side<0 or "witness" not in j.facts)
        var previous := Vector2.ZERO
        for i in count+1:
            var angle := TAU*i/count
            var p := (center+Vector2.from_angle(angle)*Vector2(228+side*8,122+side*6)).round()
            if i>0:
                c.draw_line(previous,p,NIGHT,5.)
                c.draw_line(previous,p,Color("856e56"),2.)
                if lit:
                    var strength := .28+.72*pow(maxf(0.,cos(4.*angle+side*t*2.)),6.)
                    c.draw_line(previous,p,Color(ink,strength),2.)
                    if strength>.80: c.draw_circle(p,6,Color(ink,.12))
            previous=p
            if side<0 or i%7!=0: continue
            c.draw_circle(p,10,NIGHT)
            c.draw_arc(p,9,0.,TAU,12,Color("b37e4e"),2)
            var glyph := ink if lit else Color("76654d")
            c.draw_line(p+Vector2(-4,2),p+Vector2(0,-5),glyph,2)
            c.draw_line(p+Vector2(0,-5),p+Vector2(4,2),glyph,2)
            if i%3==0: c.draw_line(p+Vector2(-5,0),p+Vector2(5,0),glyph,2)
    for corner in [Vector2(410,333),Vector2(669,333),Vector2(410,393),Vector2(669,393)]:
        c.draw_circle(corner,8,NIGHT)
        c.draw_arc(corner,7,0.,TAU,16,BRASS,2)
        if live: pulse(c,corner,t+corner.x,Color("77e8df"))
    folio(c,Vector2(304,264),"authorization" not in j.facts)
    folio(c,Vector2(338,264),false)
    for i in 3:
        var p := Vector2(202+11*i,217+4*(i%2))
        c.draw_rect(Rect2(p,Vector2(6,10)),Color("e0b673"))
        c.draw_rect(Rect2(p-Vector2(0,3),Vector2(6,3)),Color("fff1ce"))
        if i==0: pulse(c,p+Vector2(3,-6),t,Color("ffb95c"))
    c.draw_circle(Vector2(240,225),10,WOOD)
    c.draw_circle(Vector2(240,225),7,Color("b67c45"))
    c.draw_circle(Vector2(241,223),4,Color("9c3930"))

static func quarry(c: Node2D, j: RefCounted) -> void:
    for at in [Vector2(335,112),Vector2(820,161),Vector2(849,376)]:
        c.draw_rect(Rect2(at-Vector2(8,4),Vector2(22,12)),Color("3d3543"))
        for n in 3: c.draw_line(at+Vector2(n*4,-2),at+Vector2(n*4-3,5),Color("dfcfb1"),2.)
        if at.x<500: c.draw_line(at-Vector2(6,0),at+Vector2(11,0),BRASS)
    if "slate_done" in j.facts:
        for i in 3: c.draw_rect(Rect2(876+i*4,375,2,9),BRASS)

static func clamp_floor(c: Node2D, j: RefCounted, t: float) -> void:
    # Ash drops from the split turf face, never from a live flame.
    for i in 22:
        var p := Vector2(830+sin(i*19.)*32,278+i*.9).round()
        c.draw_rect(Rect2(p,Vector2(3+i%4,3)),Color("28212c"))
        c.draw_rect(Rect2(p,Vector2(3,1)),Color("998a73"))
    for side in 2:
        var start := Vector2(544+side*24,266)
        var end := Vector2(547+side*32,440)
        if "fusion_done" in j.facts or (side==0 and "scroll_manaFusion_trial" in j.facts):
            var a := start+Vector2(58,77)
            var b := end-Vector2(63,73)
            var u := fposmod(t*.44,1.)
            var color := Color("ffe09e") if side else Color("ff8453")
            var previous := start
            for k in range(1,20):
                var p := start.bezier_interpolate(a,b,end,k/19.)
                c.draw_line(previous,p,Color(color,.45),2.)
                previous=p
            pulse(c,start.bezier_interpolate(a,b,end,u),t,color)
        elif side==0:
            c.draw_circle(end,7,Color("281d23c8"))

static func ridge(c: Node2D, j: RefCounted, t: float) -> void:
    var live: bool = "beacon_done" in j.facts or "scroll_evocation_trial" in j.facts
    var pole := Vector2(758,171)
    c.draw_line(pole,pole-Vector2(0,44),WOOD,4)
    c.draw_line(pole,pole-Vector2(0,44),BRASS,1)
    for x in 31:
        var wave := sin(t*5.-x*.29)*x*.14
        var pos := pole+Vector2(x,-43+roundf(wave)+floorf(x*.14))
        c.draw_rect(Rect2(pos,Vector2(1,14-floorf(x*.33))),Color("dd7135") if live else Color("793727"))
        c.draw_rect(Rect2(pos,Vector2(1,2)),BRASS)
    if live:
        smoke(c,Vector2(672,71),t,.32)
        pulse(c,Vector2(758,125),t,Color("ffdc88"))
