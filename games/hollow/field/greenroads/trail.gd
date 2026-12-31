extends RefCounted
## The five Westreach woods share one clock and one physical way back.
## A city excursion keeps its West Gate record underneath. Entering from
## Forest Path can never advance the rescue or open a route into the city.
const Journey := preload("res://field/journey.gd")
const East := preload("res://field/east/expedition.gd")
const ENTRY := "greenroads"
const MEMORY := "greenroads_routes"
const CASE := "greenroads_seed"
const RESULT := "greenroads_verdict"
const GATE := Vector2(212,1145)
const CITY_SIGN := Vector2(229,428)
const PITCH := 24
const DUNGEON := 5
const ENTRY_TIME := 10
const TRANSIT := 8
const SEARCH := 12
const REPORT := 24
const DATA := "res://field/greenroads/"
const PEOPLE := ["cabin","farm","worker"]
const RUINS := ["arch","tower","shrine"]
const EXITS := ["to0","to1","to2","to3","to4"]
const TRACK := ["s0","s1","s2"]
const OVERLAND := ["Forester's cabin","Farmstead","Work camp","Old arch","Watchtower","Shrine"]
const MARKS := ["Short measure","Store bill","Counterbook","Dispatch bench"]
static var lore: Dictionary=JSON.parse_string(FileAccess.get_file_as_string(DATA+"lore.json"))
var j: Journey
var visiting := false
var at := Vector2.ZERO
var facing := 4
var ward := -1
var here := {}
var sheet := {}
var points := {}
var paper := {}
var bounds := Vector2.ZERO
var floor_tex: Texture2D
var grid := AStarGrid2D.new()
var focus := ""
var from_city := false
var location_changed := false

static func name_of(id: int) -> String:
    return lore.tunnel.name if id==DUNGEON else lore.woods[id].name

static func allowed(book: Journey) -> bool:
    return book.bound() and (book.area=="forest_path" or (East.ENTRY in book.facts and East.available(book) and book.facts[East.ENTRY].ward==East.WEST))

static func valid(book: Journey) -> bool:
    if book.learning.memory.get(MEMORY,{}) is not Dictionary: return false
    if book.facts.get(CASE,{}) is not Dictionary: return false
    if book.facts.get(RESULT,"share") not in ["share","expose"]: return false
    if ENTRY not in book.facts: return true
    var v: Variant=book.facts[ENTRY]
    return allowed(book) and v is Dictionary and v.get("map") is int and v.map in range(6) \
        and v.get("at") is Vector2 and v.at.is_finite() and v.get("face") is int and v.face in range(8)

func begin(book: Journey) -> bool:
    if not allowed(book) or not valid(book): return false
    var saved: Dictionary=book.facts.get(ENTRY,{})
    if saved.is_empty() and not book.day.spend(ENTRY_TIME): return false
    j=book
    visiting=true
    from_city=East.ENTRY in j.facts
    if MEMORY not in j.learning.memory: j.learning.memory[MEMORY]={}
    if CASE not in j.facts: j.facts[CASE]={}
    if saved.is_empty(): arrive(4 if from_city else 0,"home")
    else:
        load_sheet(saved.map)
        facing=saved.face
        at=saved.at if clear(saved.at) else landing(points.keys()[0])
        record()
    return true

func release() -> void:
    visiting=false
    j=null
    grid.clear()
    sheet={}
    points={}
    floor_tex=null
    ward=-1
    paper={}

func record() -> void:
    if visiting:
        j.facts[ENTRY]={"map":ward,"at":at,"face":facing}

func load_sheet(id: int) -> void:
    ward=id
    sheet=JSON.parse_string(FileAccess.get_file_as_string(DATA+"sheet%d.json"%id))
    here=lore.tunnel if id==DUNGEON else lore.woods[id]
    floor_tex=load(DATA+"floor%d.png"%id)
    bounds=Vector2(sheet.w,sheet.h)*PITCH
    grid.clear()
    grid.region=Rect2i(0,0,int(sheet.w),int(sheet.h))
    grid.cell_size=Vector2.ONE*PITCH
    grid.offset=Vector2.ONE*PITCH*.5
    grid.diagonal_mode=AStarGrid2D.DIAGONAL_MODE_ONLY_IF_NO_OBSTACLES
    grid.default_compute_heuristic=AStarGrid2D.HEURISTIC_OCTILE
    grid.default_estimate_heuristic=AStarGrid2D.HEURISTIC_OCTILE
    grid.update()
    for n in range(0,sheet.runs.size(),2):
        var start := int(sheet.runs[n])
        grid.fill_solid_region(Rect2i(start%int(sheet.w),floori(start/sheet.w),int(sheet.runs[n+1]),1))
    # Walking guides favour the surveyed road. The player may leave it.
    var floor_map := floor_tex.get_image()
    grid.fill_weight_scale_region(grid.region,1.65)
    for y in grid.region.size.y:
        for x in grid.region.size.x:
            if floor_map.get_pixel(x,y).r>.35: grid.set_point_weight_scale(Vector2i(x,y),1.)
    points.clear()
    for key in sheet.points: points[key]=grid.get_point_position(Vector2i(sheet.points[key][0],sheet.points[key][1]))
    paper={}
    focus=""
    location_changed=true

func landing(key: String) -> Vector2:
    for gap in [Vector2.DOWN*2,Vector2.DOWN,Vector2.RIGHT,Vector2.LEFT]:
        var p: Vector2=points[key]+PITCH*gap
        if clear(p): return p
    return points[key]

func arrive(id: int,key: String) -> void:
    load_sheet(id)
    at=landing(key)
    facing=0
    remember(key)
    if not known("visit"):
        remember("visit")
        page(here.name,here.intro)
    record()

func cell(p: Vector2) -> Vector2i:
    return Vector2i((p/PITCH).floor())

func clear(p: Vector2) -> bool:
    if p.x<0 or p.y<0 or p.x>=bounds.x or p.y>=bounds.y: return false
    return not grid.is_point_solid(cell(p))

func path(key: Variant) -> PackedVector2Array:
    if key not in points or not shown(key): return []
    # Travel from the centre of the current square to avoid cutting a
    # corner when the heel was close to a trunk at the start of a guide.
    return grid.get_point_path(cell(at),cell(landing(key)))

func near() -> Variant:
    for key in points:
        if at.distance_to(points[key])<67: return key
    return null

func known(key: String) -> bool:
    return j.learning.memory[MEMORY].has(str(ward)+"/"+key)

func remember(key: String) -> void:
    j.learning.memory[MEMORY][str(ward)+"/"+key]=true

func shown(key: String) -> bool:
    if key not in ["cache","tunnel"] or known(key) or at.distance_to(points[key])<240.: return true
    if key=="cache": return known("worker") or j.learning.score("tracking",j.facts)>=3
    return known("arch" if ward==1 else "tower") or known("worker") or j.learning.score("tracking",j.facts)>=5

func found() -> int:
    var total := 0
    for i in 5:
        if str(i) in j.facts[CASE]: total+=1
    return total

func hint() -> String:
    if RESULT in j.facts:
        return "Rudd suspended. Seed impounded." if j.facts[RESULT]=="expose" else "Seed returned. Rudd still holds the keys."
    if found()==0: return "Find two dispatch clues. Ask at a work camp.   0 / 2"
    if found()==1: return "Find a dispatch clue in a second forest.   1 / 2"
    for k in TRACK:
        if k not in j.facts[CASE]:
            return "Read the "+MARKS[TRACK.find(k)].to_lower()+"." if ward==DUNGEON else "Seek the tunnels in Rushfen or Cinderholt."
    return "Decide the carriers' fate at the dispatch bench."

func title(key: String) -> String:
    if key=="home": return "West Gate" if from_city else "Forest Path"
    if key in EXITS: return name_of(int(key.substr(2)))
    if key=="tunnel": return lore.tunnel.name
    if key=="cache": return here.find.title if known(key) else "Hidden cargo"
    if ward==DUNGEON: return MARKS[int(key[1])]
    if key in PEOPLE: return here.people[PEOPLE.find(key)].name if known(key) else OVERLAND[PEOPLE.find(key)]
    return here.history[RUINS.find(key)].title if known(key) else OVERLAND[3+RUINS.find(key)]

func label(key: Variant) -> String:
    var cost := 0
    if key=="home": cost=ENTRY_TIME
    elif key in EXITS or key=="tunnel": cost=TRANSIT
    elif key=="cache" and str(ward) not in j.facts[CASE]: cost=SEARCH
    elif key in TRACK and key not in j.facts[CASE]: cost=SEARCH
    elif key in RUINS and not known(key): cost=SEARCH
    return title(key)+("   ·   %d min"%cost if cost>0 else "")

func page(who: String,text: String,choices := [],action := "") -> void:
    paper={"who":who,"body":text,"choices":choices,"action":action}

func note(id: String,heading: String,text: String) -> void:
    j.logbook.push_front({"id":"timber_"+id,"title":heading,"note":text,"place":here.name})

func inspect(id: String,observation: Dictionary) -> void:
    if id not in j.facts[CASE]:
        if not j.day.spend(SEARCH): return
        j.facts[CASE][id]=true
        note(id,observation.title,observation.text)
    page(observation.title,observation.text)

func interact(key: Variant) -> void:
    if not visiting or key==null or not is_same(key,near()) or not paper.is_empty(): return
    if key in RUINS and not known(key):
        if not j.day.spend(SEARCH): return
        var story: Dictionary=here.history[RUINS.find(key)]
        note(str(ward)+key,story.title,story.text)
    remember(key)
    if key=="home":
        page(here.name,"Take the timber road back to "+title(key)+"?",["Return   ·   %d min"%ENTRY_TIME,"Stay"],"home")
    elif key=="tunnel":
        if j.day.spend(TRANSIT): arrive(DUNGEON,"to"+str(ward))
    elif key in EXITS:
        if j.day.spend(TRANSIT):
            arrive(int(key.substr(2)),"tunnel" if ward==DUNGEON else "to"+str(ward))
    elif key in PEOPLE:
        var who: Dictionary=here.people[PEOPLE.find(key)]
        page(who.name+"   ·   "+who.role,who[j.facts.get(RESULT,"line")])
    elif key in RUINS:
        var history: Dictionary=here.history[RUINS.find(key)]
        page(history.title,history.text)
    elif key=="cache": inspect(str(ward),here.find)
    elif key in TRACK: inspect(key,here.stations[TRACK.find(key)])
    elif RESULT in j.facts: page("The Dry Run",here[j.facts[RESULT]])
    elif not ready():
        page(here.stations[3].title,here.stations[3].text+" "+hint())
    else: page("The dispatch bench   ·   %d min"%REPORT,here.decision,["File the ledger","Send the seed"],"decision")

func ready() -> bool:
    for k in TRACK:
        if k not in j.facts[CASE]: return false
    return found()>=2

func offer_walk(key: String) -> void:
    if key not in points or not shown(key) or not known(key): return
    focus=key
    var minutes := retrace_price(key)
    page(title(key),"You know the way. Follow your old route to this spot?",["Retrace   ·   %d min"%minutes,"Cancel"],"retrace")

func retrace_price(key: String) -> int:
    return maxi(3,ceili(at.distance_to(points[key])/175.))

func answer(n: int) -> void:
    if paper.is_empty(): return
    var action: String=paper.action
    paper={}
    if n<0 or n>1: return
    if action=="home" and n==0 and j.day.spend(ENTRY_TIME):
        j.facts.erase(ENTRY)
        visiting=false
    elif action=="retrace" and n==0 and focus in points and known(focus) and j.day.spend(retrace_price(focus)):
        at=landing(focus)
        facing=0
        record()
    elif action=="decision" and ready() and RESULT not in j.facts and j.day.spend(REPORT):
        var verdict := "expose" if n==0 else "share"
        j.facts[RESULT]=verdict
        note("oats","Nine parcels",lore.tunnel[verdict])
        page("Nine parcels",lore.tunnel[verdict])
