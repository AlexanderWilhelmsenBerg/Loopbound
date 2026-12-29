extends RefCounted
## Compile the same centre lines the district brush paints, once per game.
## Only the short walk from a threshold to the lane may leave the road.
const TOWN := "village_bellhollow"
const Day := preload("res://field/practice/day.gd")
static var schedules: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://field/residents/day.json"))
static var trips := {}
const LINK := 32
const APPROACH := 96
const MARGIN := [Vector2i.ZERO,Vector2i(4,0),Vector2i(-4,0),Vector2i(0,4),Vector2i(0,-4)]
var poses := {}
var sampled := -1.

static func open(mask: Image, p: Vector2) -> bool:
    var foot := Vector2i(p.round())
    for offset in MARGIN:
        var q := foot+Vector2i(offset)
        if q.x<0 or q.y<0 or q.x>=mask.get_width() or q.y>=mask.get_height() or mask.get_pixelv(q).r<=.5:
            return false
    return true

static func clear_line(mask: Image, a: Vector2, b: Vector2) -> bool:
    var steps := maxi(1,ceili(a.distance_to(b)*2.))
    for i in steps+1:
        if not open(mask,a.lerp(b,float(i)/steps)): return false
    return true

static func network(roads: Array, mask: Image) -> AStar2D:
    var graph := AStar2D.new()
    var bins := {}
    # The painted bend above the lower wheat terrace clips the western
    # banister. Stay on the landing until directly above the stair.
    for road in roads+[[0,859,1029,901,1036,907,1106]]:
        for i in range(1,road.size()-2,2):
            var a := Vector2(road[i],road[i+1])
            var b := Vector2(road[i+2],road[i+3])
            var count := ceili(a.distance_to(b)/24.)
            for n in count+1:
                var p := a.lerp(b,float(n)/count).round()
                if not open(mask,p): continue
                var id := int(p.y)*mask.get_width()+int(p.x)
                if graph.has_point(id): continue
                graph.add_point(id,p)
                # Nearby samples join crossing streets, including side lanes
                # which meet a long road between its authored vertices.
                var cell := Vector2i(p/LINK)
                for x in range(cell.x-1,cell.x+2):
                    for y in range(cell.y-1,cell.y+2):
                        for other in bins.get(Vector2i(x,y),[]):
                            var q := graph.get_point_position(other)
                            if p.distance_to(q)<=LINK and clear_line(mask,p,q):
                                graph.connect_points(id,other)
                if cell not in bins: bins[cell] = []
                bins[cell].append(id)
    return graph

static func entrance(graph: AStar2D, mask: Image, p: Vector2) -> int:
    var nearest := -1
    var distance := float(APPROACH*APPROACH)
    for id in graph.get_point_ids():
        var q := graph.get_point_position(id)
        var d := p.distance_squared_to(q)
        if d<distance and clear_line(mask,p,q) and not graph.get_point_connections(id).is_empty():
            nearest = id
            distance = d
    return nearest

static func work(town: Dictionary, id: String) -> Vector2:
    if id in town.workers:
        var p: Array = town.workers[id]
        return Vector2(p[0],p[1])
    var offset: Array = town.actor_offsets.get(id,[0,-21])
    return Vector2(town.sites[id][0]+offset[0],town.sites[id][1]+offset[1])

static func build(town: Dictionary, mask: Image) -> void:
    if not trips.is_empty(): return
    var graph := network(town.roads,mask)
    for id in schedules:
        var routine: Dictionary = schedules[id]
        var stops := {"work":work(town,id)}
        for place in ["home","market","inn"]:
            stops[place] = Vector2(routine[place][0],routine[place][1])
        var links := {}
        for place in stops:
            links[place] = entrance(graph,mask,stops[place])
        var legs := []
        var origin: String = routine.depart.back()[1]
        for departure in routine.depart:
            var dest: String = departure[1]
            var path := PackedVector2Array()
            if links[origin]>=0 and links[dest]>=0:
                path = graph.get_point_path(links[origin],links[dest])
            if path.is_empty():
                push_error("No safe street for %s from %s to %s" % [id,origin,dest])
                legs.clear()
                break
            if path[0]!=stops[origin]: path.insert(0,stops[origin])
            if path[-1]!=stops[dest]: path.append(stops[dest])
            var lengths := PackedFloat32Array([0.])
            for i in range(1,path.size()):
                lengths.append(lengths[-1]+path[i-1].distance_to(path[i]))
            var time := int(departure[0])
            legs.append({"start":floori(time/100.)*60+time%100,"stop":dest,"path":path,"lengths":lengths})
            origin = dest
        if not legs.is_empty(): trips[id] = legs

# Read the last departure in the repeating day, including yesterday's last
# trip before midnight. No positions or simulation ticks belong in the save.
func update(day: Day) -> void:
    var now := fposmod(day.START+day.minutes,day.DAY)
    if sampled==now: return
    sampled = now
    for id in trips:
        var leg: Dictionary = trips[id].back()
        for trip in trips[id]:
            if trip.start>now: break
            leg = trip
        var distance: float = fposmod(now-leg.start,day.DAY)*schedules[id].speed
        var path: PackedVector2Array = leg.path
        var lengths: PackedFloat32Array = leg.lengths
        if distance>=lengths[-1]:
            poses[id] = {"at":path[-1],"heading":-1,"stop":leg.stop}
            continue
        var i := mini(lengths.bsearch(distance,false),path.size()-1)
        var direction := path[i-1].direction_to(path[i])
        var at := path[i-1]+direction*(distance-lengths[i-1])
        poses[id] = {"at":at,"heading":posmod(roundi(direction.angle()/(PI/4))+2,8),
            "frame":floori(distance/3.)%8,"stop":""}
