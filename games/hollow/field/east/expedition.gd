extends RefCounted
## One location within the eastern journey. The tower remains the return point.
## Facts are today's papers. Only demonstrated work belongs in memory.
const Journey := preload("res://field/journey.gd")
const ENTRY := "east_road"
const PRICE := 90
const CROSSING := 6
const EXERCISE := 18
const INSPECT := 5
const HEARING := 25
const READING := 35
const WEST := 3
const COUNCIL := 4
const ARCHIVE := 2
const PROOFS := [3,6,7]
const GOALS := ["Grain manifest","Fever tally","Lock book"]
const WORK := ["First lesson","Fieldwork","Demonstration","Complete"]
const COURSES := "gate_studies"
const SIZE := Vector2(1280,864)
const PITCH := 8
const PORT := 55.
static var wards: Array = JSON.parse_string(FileAccess.get_file_as_string("res://field/east/districts.json"))
static var schools: Array = JSON.parse_string(FileAccess.get_file_as_string("res://field/east/schools.json"))
static var witnesses: Array = JSON.parse_string(FileAccess.get_file_as_string("res://field/east/voices.json"))
static var casebook: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://field/east/hearing.json"))
var j: Journey
var grid := AStarGrid2D.new()
var blocks: Array[Rect2] = []
var points := {}
var here: Dictionary
var school: Dictionary
var ward: int
var scholar: Vector2
var desk: Vector2
var at: Vector2
var facing := 4
var paper := {}
var visiting := false

static func vec(a: Array) -> Vector2:
    return Vector2(a[0],a[1])

static func available(book: Journey) -> bool:
    return book.area=="wizard_tower_inner" and "rescued" in book.facts and book.bound()

static func valid(book: Journey) -> bool:
    var progress: Variant = book.learning.memory.get(COURSES,{})
    if progress is not Dictionary: return false
    for k in progress:
        if k is not String or progress[k] is not int or progress[k]<1 or progress[k]>3: return false
    if book.facts.get("passage_17","ward") not in ["ward","grain"]: return false
    if ENTRY not in book.facts: return true
    var loc: Variant = book.facts[ENTRY]
    return available(book) and loc is Dictionary and loc.get("ward") is int and loc.ward in range(9) \
        and loc.get("at") is Vector2 and loc.at.is_finite() and loc.get("facing") in range(8)

func begin(book: Journey) -> bool:
    if not available(book): return false
    var fresh := ENTRY not in book.facts
    if fresh and not book.day.spend(PRICE): return false
    j=book
    var loc: Dictionary = j.facts.get(ENTRY,{"ward":WEST,"at":Vector2(231,501),"facing":2})
    visiting=true
    arrive(loc.ward,loc.at,loc.facing)
    if fresh: page("West Gate",casebook.arrival)
    return true

func record() -> void:
    if visiting: j.facts[ENTRY]={"ward":ward,"at":at,"facing":facing}

func arrive(id: int,p: Vector2,heading: int) -> void:
    ward=id
    here=wards[id]
    var plate := int(here.plate)
    school=schools[plate] if plate<7 else {}
    scholar=vec(here.hall)+Vector2(0,48)
    desk=vec(here.desk)
    points={"master":scholar,"field":desk,"local":vec(witnesses[id].at)}
    if id>=3: points[id-3]=Vector2(here.north,PORT)
    if id<6: points[id+3]=Vector2(here.south,675 if id==5 else SIZE.y-PORT)
    if id%3>0: points[id-1]=Vector2(PORT,here.west)
    if id%3<2: points[id+1]=Vector2(SIZE.x-PORT,here.east)
    if id==WEST:
        points["return"]=Vector2(PORT,here.west)
        points["timber"]=Vector2(229,428)
    survey()
    at=p if clear(p) else scholar+Vector2(0,46)
    facing=heading
    paper={}
    record()

func survey() -> void:
    blocks.clear()
    blocks.append(Rect2(scholar-Vector2(176,170),Vector2(352,120)))
    for side in [-194,70]:
        blocks.append(Rect2(scholar+Vector2(side,-167),Vector2(124,158)))
    for item in here.things:
        var w: float=item[3]
        var size := Vector2(.86*w,.41*w)
        if item[0] in ["oak","pine","apple"]: size=Vector2(34,21)
        elif item[0] in ["bush","rock"]: size=Vector2(.75*w,.32*w)
        blocks.append(Rect2(vec(item.slice(1,3))-size*Vector2(.5,.84),size))
    for pond in here.water:
        var rect := Rect2(vec(pond),vec(pond.slice(2)))
        # Only the timber decks are walkable over the quays.
        var edge := rect.position.x
        if rect.size.x==SIZE.x:
            for pier in here.piers:
                blocks.append(Rect2(edge,rect.position.y,pier+5-edge,rect.size.y))
                blocks.append(Rect2(pier+5,rect.position.y+103,62,rect.size.y-103))
                edge=pier+67
        blocks.append(Rect2(edge,rect.position.y,rect.end.x-edge,rect.size.y))
    if ward in [0,2,6]:
        var start: Vector2={0:Vector2(317,259),2:Vector2(933,611),6:Vector2(78,611)}[ward]
        blocks.append(Rect2(start,Vector2(190 if ward==0 else 235,69)))
    if ward==1: blocks.append(Rect2(382,600,223,98))
    for p: Vector2 in [scholar,desk,points.local]: blocks.append(Rect2(p-Vector2(12,9),Vector2(24,18)))
    grid.region=Rect2i(0,0,160,108)
    grid.cell_size=Vector2.ONE*PITCH
    grid.diagonal_mode=AStarGrid2D.DIAGONAL_MODE_NEVER
    grid.update()
    grid.fill_solid_region(grid.region,false)
    for r in blocks:
        var a := (r.position/PITCH).ceil()
        grid.fill_solid_region(Rect2i(a,(r.end/PITCH).ceil()-a).intersection(grid.region))

func clear(p: Vector2) -> bool:
    if not Rect2(Vector2.ZERO,SIZE).grow(-24).has_point(p): return false
    for r in blocks:
        if r.has_point(p): return false
    return true

func path(target: Variant) -> PackedVector2Array:
    var end: Vector2=points[target]
    var start := Vector2i((at/PITCH).round())
    # Start and finish just outside a solid contact. Approach any reachable side.
    for offset in [Vector2i.ZERO,Vector2i.UP,Vector2i.DOWN,Vector2i.LEFT,Vector2i.RIGHT]:
        var cell: Vector2i=start+offset
        if grid.is_point_solid(cell): continue
        for gap in [Vector2.DOWN,Vector2.RIGHT,Vector2.LEFT,Vector2.UP]:
            var stop := Vector2i(((end+gap*31.)/PITCH).round())
            if not clear(Vector2(stop)*PITCH) or grid.is_point_solid(stop): continue
            var trail := grid.get_point_path(cell,stop)
            if not trail.is_empty(): return trail
    return []

func near() -> Variant:
    for k in points:
        if at.distance_to(points[k])<52: return k
    return null

func label(k: Variant) -> String:
    if k is int: return wards[k].name+"   ·   %d min"%CROSSING
    if k=="timber": return "Cinderholt   ·   10 min"
    if k=="return": return "Alder Vale   ·   %d min"%PRICE
    if k=="local": return witnesses[ward].name
    if k=="field": return field_name()+"   ·   "+("Read" if seen() and (school.is_empty() or level(school)!=1) else "%d min"%INSPECT)
    return person()

func field_name() -> String:
    if ward==WEST: return GOALS[0]
    if ward==COUNCIL: return "Hearing terms"
    return school.site

func person() -> String:
    if ward==WEST: return "Customs clerk"
    if ward==COUNCIL: return "Liss Brin"
    return school.master

func level(course: Dictionary) -> int:
    return j.learning.memory.get(COURSES,{}).get(course.id,0)

func promote(to: int) -> void:
    if COURSES not in j.learning.memory: j.learning.memory[COURSES]={}
    j.learning.memory[COURSES][school.id]=to

func finished() -> int:
    var n := 0
    for course in schools:
        if level(course)==3: n+=1
    return n

func seen() -> bool:
    return "gate_survey_"+str(ward) in j.facts

func missing() -> String:
    for index in PROOFS.size():
        if not j.facts.has("gate_survey_"+str(PROOFS[index])):
            return GOALS[index]+" at "+wards[PROOFS[index]].name
    if not j.facts.has("gate_survey_4"): return "Hearing terms at Charter Square"
    return ""

func civic() -> String:
    if "passage_17" in j.facts: return "Medicine through" if j.facts.passage_17=="ward" else "Grain through"
    return "Speak to Liss in Charter Square" if missing()=="" else missing()

func log_note(id: String,title: String,note: String) -> void:
    j.logbook.push_front({"id":id,"title":title,"note":note,"place":here.name})

func page(speaker: String,body: String,choices := [],action := "") -> void:
    paper={"who":speaker,"body":body,"choices":choices,"action":action}

func interact(k: Variant) -> void:
    if not visiting or k==null or not is_same(k,near()) or not paper.is_empty(): return
    if k is int:
        if not j.day.spend(CROSSING): return
        var from := ward
        arrive(k,Vector2.ZERO,4)
        var dir: Vector2={1:Vector2.RIGHT,-1:Vector2.LEFT,3:Vector2.DOWN,-3:Vector2.UP}[k-from]
        at=points[from]+dir*74
        if not clear(at): at=points[from]
        facing=roundi(fposmod(dir.angle()+PI*.5,TAU)*4/PI)%8
        record()
    elif k=="return":
        page("West Gate","Follow the ridge road back to the tower with "+j.friend+"?",["Return   ·   %d min"%PRICE,"Stay in the city"],"home")
    elif k=="local":
        var witness: Dictionary=witnesses[ward]
        page(witness.name,witness.get(j.facts.get("passage_17","line"),witness.line))
    elif k=="field": investigate()
    elif ward==COUNCIL: petition()
    elif ward==WEST: page(person(),casebook.clerk if "passage_17" not in j.facts else casebook[j.facts.passage_17].clerk)
    elif ward==ARCHIVE and finished()==7:
        if "deep_survey" in j.learning.memory: page(person(),casebook.archive)
        else: page(person(),casebook.overlay,["Lay out the seven sheets   ·   %d min"%READING,"Later"],"survey")
    else:
        var stage := level(school)
        if stage==0 or stage==2:
            var trial: Array=school.first if stage==0 else school.last
            var text: String=(school.welcome+" " if stage==0 else "")+trial[0]
            page(person()+"    ·    "+school.skill+"    ·    %d min"%EXERCISE,text,[trial[1],trial[2]],"lesson")
        else: page(person(),school.field if stage==1 else school.complete)

func investigate() -> void:
    var fieldwork := not school.is_empty() and level(school)==1
    var text: String
    if ward==WEST: text=casebook.manifest
    elif ward==COUNCIL: text=casebook.terms
    else: text=school.observation
    if not seen() or fieldwork:
        if not j.day.spend(INSPECT): return
        if not seen(): log_note("gate_survey_"+str(ward),field_name(),text)
        j.facts["gate_survey_"+str(ward)]=true
        if fieldwork: promote(2)
    if "passage_17" in j.facts and ward in PROOFS+[COUNCIL]:
        text=("Notes before the vote. "+text) if fieldwork else casebook[j.facts.passage_17][str(ward)]
    if fieldwork: text+="  Return to "+person()+"."
    page(field_name(),text)

func petition() -> void:
    if "passage_17" in j.facts: page(person(),casebook[j.facts.passage_17].hearing)
    elif missing()!="": page(person(),casebook.request+" "+missing()+".")
    else: page(person()+"    ·    %d min"%HEARING,casebook.vote,["Uphold the fever berth","One public bake"],"vote")

func answer(n: int) -> void:
    if paper.is_empty(): return
    var request: String=paper.action
    var size: int=paper.choices.size()
    paper={}
    if n<0 or n>=size: return
    if request=="home" and n==0 and j.day.spend(PRICE):
        j.facts.erase(ENTRY)
        visiting=false
    elif request=="survey" and n==0 and j.day.spend(READING):
        j.learning.memory.deep_survey=true
        log_note("deep_survey","The seven sheets",casebook.archive)
        page(person(),casebook.archive)
    elif request=="vote" and missing()=="" and "passage_17" not in j.facts and j.day.spend(HEARING):
        var key := "ward" if n==0 else "grain"
        j.facts.passage_17=key
        log_note("passage_17","Passage 17",casebook[key].hearing)
        page(person(),casebook[key].hearing)
    elif request=="lesson" and j.day.spend(EXERCISE):
        var stage := level(school)
        var trial: Array=school.first if stage==0 else school.last
        var right := n==int(trial[3])
        if right:
            promote(stage+1)
            if stage==2: log_note("school_"+school.id,school.school,trial[5])
        page(person(),trial[5 if right else 4])
