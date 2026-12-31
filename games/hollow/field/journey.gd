extends RefCounted
## Quest objectives are projections of witnessed actions. Completing a later
## step early (such as filling the flasks) never introduces a new quest.
const HOLLOW := "amulet_hollow"
const Vale := preload("res://field/vale.gd")
const MAP_SIZE := Vector2(1080,720)
static var areas: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://field/areas.json"))
const QuestBook := preload("res://field/quest_book.gd")
const Life := preload("res://field/local_life.gd")
const Streets := preload("res://field/residents/streets.gd")
var streets := Streets.new()
static var library := {}

# Story ids stay stable. Only the chosen session changes the cast.
const HEROES := ["Kestrel","Wren"]
var player := 0
var hero: String:
    get: return HEROES[player]
var friend: String:
    get: return HEROES[1-player]
var quests: Dictionary:
    get:
        if quests.is_empty(): quests = cast_quests()
        return quests
var clasp := Vector2.INF

var day := preload("res://field/practice/day.gd").new()
var learning := preload("res://field/practice/learning.gd").new()
var exchanges := {}
const Guide := preload("res://field/guide.gd")
var guide := Guide.new()
var valley_guide: Guide
var terrain_mask: Texture2D
var ground: Image
var heights: Image
var height_texture: Texture2D
var extent := MAP_SIZE
var area := HOLLOW
var visited: Array[String] = []
var facts := {}
var horseshoes := {}
var last_tip := ""
var tracked := "orchard"
var logbook: Array[Dictionary] = []
var sites := {}
var regions := {}
const Footing := preload("res://field/footing.gd")
var floor_mask: Image
var roads_home := {}

func _init(role := 0) -> void:
    player = role
    for place in Vale.plan.mouths:
        sites["vale_"+place] = Vale.gate(place)
        regions["vale_"+place] = Vale.ID
    for stop in Vale.plan.gossip:
        sites[stop] = Vale.at(Vale.plan.gossip[stop].at)
        regions[stop] = Vale.ID
    for key in areas:
        for site in areas[key].sites:
            sites[site] = location(key,areas[key].sites[site])
            regions[site] = key

func cast_quests() -> Dictionary:
    if library.is_empty(): library = QuestBook.read()
    if player==1:
        var book := library.duplicate(true)
        for key in ["orchard","rescue"]:
            var quest: Dictionary = book[key]
            quest.title = cast_text(quest.title)
            for step in quest.steps:
                for field in ["goal","note","verb"]:
                    step[field] = cast_text(step[field])
        return book
    return library

func cast_text(line: String) -> String:
    if player==0: return line
    return line.replace("Wren",friend).replace("She leads me","He leads me").replace("tie her hands","tie his hands")

func bound() -> bool:
    return "wear_amulet" in facts

func restore_binding(previous: RefCounted) -> void:
    # Restore only the authored prelude, never the old inventory, encounters,
    # rescue or subsequent quest outcomes. The new body has a fresh clock.
    # A save from before dialogue memory may only have these as witnessed facts.
    for id in Life.book.memories:
        if id in previous.facts: learning.memory[id] = true
    clasp = previous.clasp if previous.clasp!=Vector2.INF else sites.moss
    day.bind_amulet()
    visited.append("orchard_row")
    for quest in ["orchard","rescue"]:
        for step in quests[quest].steps:
            facts[step.id] = true
            if step.id=="wear_amulet": break
    for record in previous.logbook:
        if record.id in facts: logbook.append(record.duplicate())
    tracked = "rescue"

static func painted_extent(key: String) -> Vector2:
    if not areas[key].has("survey_size"): return MAP_SIZE
    var dims: Array = areas[key].survey_size
    return Vector2(dims[0],dims[1])*3.

static func location(key: String, pos: Array) -> Vector2:
    if key==Vale.ID: return Vale.at(pos)
    return Vector2(pos[0],pos[1]) * (1 if key==HOLLOW or areas[key].has("size") else 3)

# Authored sites stay fixed. A neighbour's conversation and map pin travel
# with their feet, even between a time charge and the next rendered frame.
func spot(site: String) -> Vector2:
    if area==Streets.TOWN and site in Streets.trips:
        streets.update(day)
        return streets.poses[site].at
    return sites[site]

# Use the original road on the way out, and the arrival gate on the way
# back. The visited list belongs to this life and is already saved.
func back_area() -> String:
    if area==Vale.ID: return "orchard_row" if Vale.pursuit(self) else "forest_path"
    var parent: String = regions.get(areas[area].get("return_via",""),"")
    if parent in visited: return parent
    if area=="orchard_row" and HOLLOW in visited: return HOLLOW
    if Vale.ID in visited and area in Vale.plan.gates: return Vale.ID
    return ""

func connect_roads() -> void:
    roads_home.clear()
    if area==Vale.ID:
        if not Vale.pursuit(self): roads_home["forest_path"] = Vale.gate("forest_path")
        return
    var here: Dictionary = areas[area]
    if here.has("return_via") and back_area()!="":
        roads_home[back_area()] = location(area,here.get("exit",here.spawn))
    for other in visited:
        var via: String = areas[other].get("return_via","")
        # The west gate keeps its own replay, including the companion.
        if regions.get(via)==area and via!="pass": roads_home[other] = sites[via]

func enter(key: String) -> Vector2:
    area = key
    if not key in visited:
        visited.append(key)
    connect_roads()
    floor_mask = null
    horseshoes.clear()
    terrain_mask = null
    ground = null
    heights = null
    height_texture = null
    if key in [HOLLOW,"bandit_camp","village_bellhollow","forest_path"]:
        height_texture = load("res://field/workshop/"+key+"-relief.png")
        heights = height_texture.get_image()
    if guide==valley_guide: guide=Guide.new()
    guide.build(null)
    if key==Vale.ID:
        extent = Vale.at(Vale.plan.extent)
        floor_mask = load(Vale.MASK).get_image()
        height_texture = load(Vale.RELIEF)
        heights = height_texture.get_image()
        # Keep collision at survey resolution and route on a world-space grid.
        if valley_guide==null:
            valley_guide = Guide.new()
            valley_guide.build(floor_mask,3,Vale.SCALE)
            valley_guide.terrain = null
            valley_guide.footing = on_path
        if Vale.pursuit(self):
            # Continue the same chipped horseshoe across the two named
            # trails. Mud sticks to the banks and breaks across the decks.
            var roads: Array = []
            for name in ["Orchard way","Hollow steps"]:
                var road: Array = Vale.plan.roads[name].duplicate()
                for i in range(1,road.size()): road[i]*=Vale.SCALE
                roads.append(road)
            horseshoes.drop=shoe_marks(roads,Vale.gate("orchard_row"),Vale.gate("watch_road"))
            horseshoes.drop.append_array(shoe_marks(roads,Vale.gate("watch_road"),Vale.gate("amulet_hollow")))
        guide = valley_guide
        guide.goal = Vector2.INF
        return Vale.gate("forest_path")
    extent = painted_extent(key)
    if areas[key].has("size"):
        terrain_mask = load("res://field/places/"+key+"-mask.png")
        ground = terrain_mask.get_image()
        if key==Streets.TOWN:
            Streets.build(areas[key],ground)
            streets.update(day)
        extent = terrain_mask.get_size()
        for id in areas[key].get("horseshoes",{}):
            var span: Array = areas[key].horseshoes[id]
            horseshoes[id] = shoe_marks(areas[key].roads,sites[span[0]],sites[span[1]])
        guide.build(ground)
        guide.moving_goals = key==Streets.TOWN
        return location(key,areas[key].spawn)
    if areas[key].has("walkable"):
        refresh_paths()
    return location(key,areas[key].spawn)

# Both the controller and the compass must use the same discovered cuts.
func refresh_paths() -> void:
    floor_mask = Footing.bake(area,areas[area],Vector2i(extent),learning.memory)
    guide.build(floor_mask,5)

func elevation_at(heel: Vector2) -> float:
    if not heights: return 0.
    # Match the linear sampler and the half-texel offset in terrain.gdshaderinc.
    var pitch := float(Vale.SCALE) if area==Vale.ID else 4.
    var p := (heel/pitch-Vector2(.5,.5)).clamp(Vector2.ZERO,Vector2(heights.get_size())-Vector2.ONE)
    var a := Vector2i(p)
    var b := (a+Vector2i.ONE).min(heights.get_size()-Vector2i.ONE)
    var top := lerpf(heights.get_pixelv(a).r,heights.get_pixel(b.x,a.y).r,p.x-a.x)
    var bottom := lerpf(heights.get_pixel(a.x,b.y).r,heights.get_pixelv(b).r,p.x-a.x)
    return 255.*lerpf(top,bottom,p.y-a.y)

func district(p: Vector2) -> String:
    if area==Vale.ID: return Vale.district(p)
    if area=="forest_path":
        if p.y>1170: return "Fern Run"
        if p.y>907 and p.x<711: return "Wagon Bend"
        if p.x<745 and p.y<506 and "deer_slot" in learning.memory: return "Birch Glade"
        if p.x<630 and p.y<906: return "Alder Shelf"
        if p.x>1510 and p.y>630: return "Yew Hollow"
        if p.y<622 and p.x>1500: return "Seven Winters Coppice"
        if p.y<393 and p.x>930: return "The Stone Pass"
        if p.y<653 and p.x>1240 and "kiln_cut" in learning.memory: return "Burners’ Cut"
        if p.y>835 and p.x>840: return "Underbank"
        return "Forest Path"
    if area=="orchard_row":
        if p.y>1000 and p.x<1440: return "Orchard Row"
        if p.x<920: return "The Old Stile"
        if p.x<1870: return "Briar Lane"
        if p.x<2820: return "Creek Ford"
        return "Fallen Oak"
    if area=="village_bellhollow":
        if p.y<1510:
            if p.x<1510: return "Granary Rise" if p.y<650 else "Northfields"
            return "High Lane" if p.x<2640 else "Eastwood"
        if p.x<700 and p.y>2858: return "Mill Quay"
        if p.y>2894:
            if p.x>1510 and p.x<2040 and p.y<3124: return "The Stables"
            return "South Common"
        if p.x>2320:
            if p.x>2860 and absf(p.y-2190)<120: return "East Gate"
            if p.y>2322 and p.y<2459: return "Swallow Lane"
            return "Rag Row"
        if p.y<1757: return "Barracks" if p.x>1720 else "Watch Yard"
        if p.x>1920 and p.y<2093: return "The Copper Bell"
        if p.x<688: return "Millbank"
        if p.x>1515: return "Smiths’ Row" if p.y>2165 else "Archive Lane"
        if p.y<2090: return "Bell Court"
        if p.x>863 and p.x<1472 and p.y<2485: return "Well Market"
        if p.y>2527: return "South Gate"
        return "Bellhollow"
    if area=="bandit_camp":
        if p.y<611 and p.x>1326 and p.x<1916: return "Captain’s Court"
        if p.y<560 and p.x<1326: return "Baggage Line"
        if p.x<369: return "West Gate"
        if p.x>1810: return "Loading Track"
        if p.y>1100: return "Supply Yard"
    return areas[area].name

# Follow a section of the actual road, including its bends. Bake the
# alternating left and right prints once, independent of quest progress.
func shoe_marks(roads: Array, start: Vector2, end: Vector2) -> Array[Transform2D]:
    var marks: Array[Transform2D] = []
    for road in roads:
        var path := Curve2D.new()
        for i in range(1,road.size(),2):
            var p := Vector2(road[i],road[i+1])
            if path.point_count==0 and p!=start: continue
            path.add_point(p)
            if p!=end: continue
            var length := path.get_baked_length()
            var d := 22.
            while d<length-15.:
                var axis := path.sample_baked(d-5).direction_to(path.sample_baked(d+5))
                var side := 6 if marks.size()%2 else -6
                var spot := (path.sample_baked(d)+axis.orthogonal()*side).round()
                var mask := floor_mask.get_pixelv(Vector2i(spot/Vale.SCALE)) if area==Vale.ID else ground.get_pixelv(Vector2i(spot))
                if mask.r>.5 and mask.g<=.7:
                    marks.append(Transform2D(axis.angle()+PI*.5,spot))
                d += 21. if marks.size()%2 else 34.
            return marks
    return marks

func visible_marks(id: String) -> Array:
    return horseshoes.get(id,[]) if id in facts else []

func tracking_tip(point: Vector2) -> String:
    if area!="orchard_row" or not available("rescue"): return ""
    var step := current("rescue")
    if not step.has("tracking_tip") or last_tip==step.id: return ""
    if point.distance_to(sites[step.site])>105.: return ""
    last_tip = step.id
    return step.tracking_tip

func open_trail(p: Vector2) -> bool:
    if area!="orchard_row": return true
    # Each cut crosses the full trail, including the shorter branch at the ford.
    if p.y<989 and "follow_bandits" not in facts: return false
    if p.y<989 and p.x>660 and "old_stile" not in facts: return false
    if p.x>1194 and p.y<989 and "briar" not in facts: return false
    if p.x>2041 and "creek" not in facts: return false
    if p.x>2450 and "read_creek_trail" not in facts: return false
    if p.x>2980 and "oak_path" not in facts: return false
    if p.x>3270 and "drop" not in facts: return false
    return true

func on_path(p: Vector2) -> bool:
    if area==Vale.ID:
        return Rect2(Vector2.ZERO,extent).has_point(p) and floor_mask.get_pixelv(Vector2i(p/Vale.SCALE)).r>.5
    if ground:
        var xy := Vector2i(p.round())
        return xy.x>=0 and xy.y>=0 and xy.x<ground.get_width() and xy.y<ground.get_height() \
            and open_trail(p) and ground.get_pixelv(xy).r>.5
    return floor_mask!=null and Rect2(Vector2.ZERO,extent).has_point(p) and floor_mask.get_pixelv(Vector2i(p)).r>.5

func has_all(ids: Array) -> bool:
    for id in ids:
        if not facts.has(id):
            return false
    return true

func current(id: String) -> Dictionary:
    for step in quests[id].steps:
        if not facts.has(step.id):
            return step
    return {}

func available(id: String) -> bool:
    return has_all(quests[id].get("requires",[]))

func known(id: String) -> bool:
    if not available(id):
        return false
    return id in ["orchard","rescue","traveler","hollow_glyph_words"] or quests[id].steps[0].id in facts

func entries() -> Array[String]:
    var active: Array[String] = []
    var done: Array[String] = []
    for id in quests:
        if known(id):
            if current(id).is_empty():
                done.append(id)
            else:
                active.append(id)
    active.append_array(done)
    return active

func following() -> String:
    if known(tracked) and not current(tracked).is_empty():
        return tracked
    for id in entries():
        if not current(id).is_empty():
            return id
    return ""

# Only the two original prints count toward the Lost Court. The bridge
# can be read first, but cannot substitute for the print at the spring.
func tracking() -> int:
    return learning.tracking(facts)

func revealed(gate: String) -> bool:
    return learning.knows(gate,facts) and tracking()>=areas[HOLLOW].trails[gate].rank

func clue(step: Dictionary) -> String:
    for gate in areas[HOLLOW].trails:
        var trail: Dictionary = areas[HOLLOW].trails[gate]
        if step.site!=trail.landmark or revealed(gate): continue
        for site in areas[HOLLOW].print_order:
            if not learning.knows(site,facts): return site
    return ""

func guide_step(step: Dictionary) -> Dictionary:
    if step.get("id")=="bram" and "charcoal_sign" not in facts: return current("charcoal")
    var site := clue(step)
    if site.is_empty(): return step
    var hint: Dictionary = areas[HOLLOW].clues[site].duplicate()
    hint.site = site
    hint.goal += " Signs %d/4." % tracking()
    return hint

func target() -> Dictionary:
    var id := following()
    var goal := guide_step(Life.outcome(self,current(id))) if id!="" else {}
    if area==Vale.ID and not goal.is_empty():
        var dest := Vale.destination(self,goal)
        if Vale.visible(self,dest):
            return {"site":"vale_"+dest,"verb":areas[dest].name}
    return goal

func instruction(step: Dictionary) -> String:
    if step.is_empty():
        return "Explore the roads you have found."
    if not has_all(step.get("needs",[])):
        return step.blocked
    return guide_step(step).goal

func aim_area(step: Dictionary) -> String:
    return regions[step.site] if not step.is_empty() else area

func offers(for_map := false) -> Dictionary:
    if area==Vale.ID: return Vale.offers(self)
    var result := {}
    if visited.is_empty():
        return result
    for id in quests:
        if not available(id):
            continue
        var step := current(id)
        if step.is_empty() or aim_area(step)!=area:
            continue
        if area==HOLLOW and not clue(step).is_empty(): continue
        # Explorers can stumble across the courier, but map pins need evidence.
        if for_map and step.id=="bram" and "charcoal_sign" not in facts: continue
        # First meetings have to be discovered in person. A prerequisite
        # can bring a second speaker to the same desk as a later objective.
        if result.has(step.site):
            var ready := has_all(step.get("needs",[]))
            var previous_ready := has_all(result[step.site].get("needs",[]))
            if (previous_ready and not ready) or (previous_ready==ready and id!=following()):
                continue
        result[step.site] = Life.outcome(self,step)
    for site in areas[area].get("observations",{}):
        var place: Dictionary = areas[area].observations[site]
        var key: String = place.get("key",site)
        if key in areas[area].get("hidden_paths",{}):
            var path: Dictionary = areas[area].hidden_paths[key]
            if for_map or learning.knows(key,facts) or learning.score("tracking",facts)<path.rank: continue
        if for_map and place.get("local",false): continue
        if area==HOLLOW and site in areas[HOLLOW].trails and tracking()<areas[HOLLOW].trails[site].rank:
            continue
        if area==HOLLOW and site in areas[HOLLOW].print_order:
            if learning.knows(site,facts): continue
            if place.has("need") and not learning.knows(place.need,facts): continue
        elif place.has("need") and not place.need in facts: continue
        if place.has("until") and place.until in facts: continue
        if site not in facts: result[site] = place
    Life.opportunities(self,result)
    return result

const Lessons := preload("res://field/practice/lessons.gd")

# All sources share one allowance for the skill. Keep the original key for
# swords so an update or Continue cannot pay out the same practice twice.
func practice_left(id: String) -> int:
    var key := "blade" if id=="sword" else "practice_"+id
    return maxi(0,int(Lessons.book.per_loop[id])-int(exchanges.get(key,0)))

func credit(id: String, amount: int) -> int:
    var key := "blade" if id=="sword" else "practice_"+id
    var earned := clampi(amount,0,practice_left(id))
    if earned>0: exchanges[key] = int(exchanges.get(key,0))+earned
    return earned

func blade_remaining() -> int:
    var cap := learning.limit("sword") if "slash" in learning.memory else 8
    return maxi(0,mini(cap-learning.sword,practice_left("sword")))

func train_blade() -> bool:
    if blade_remaining()==0: return false
    learning.sword+=credit("sword",1)
    learning.progress("sword",learning.sword)
    return true

func witness(id: String, heading: String, note: String) -> void:
    learning.witness(id,self)
    if id in areas[area].get("hidden_paths",{}):
        learning.memory[id] = true
        refresh_paths()
    if not facts.has(id):
        if id=="screening": learning.memory.survey_seen = true
        if id=="shift": train_blade()
        if id=="mill_done": learning.study_circuit(self)
        if id in ["charcoal_sign","bram"]: Lessons.read_cart(self,id)
        if id=="wear_amulet": day.bind_amulet()
        logbook.push_front({"id":id,"title":heading,"note":note,"place":areas[area].name})
    facts[id] = true

func complete(step: Dictionary) -> void:
    witness(step.id,step.verb,step.note)
    # Record the actual outcome. Repairing the bell later cannot rewrite a trip.
    if step.has("signal_id"): facts[step.signal_id] = true
    for id in quests:
        if quests[id].steps[0].id==step.id and not current(id).is_empty():
            tracked = id
    if step.id=="raid":
        tracked = "rescue"
    elif step.id=="glyph_foundation":
        tracked = "hollow_glyph_words"
    elif step.id=="release" and current("rescue").get("id")=="counterstroke":
        tracked = "rescue"
