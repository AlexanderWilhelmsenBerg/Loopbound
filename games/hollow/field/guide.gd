extends RefCounted
## Guide only. Kestrel always moves against the native boot mask.
## Build a sparse navigation grid once per large map and cache each short leg.
const CELL := 10
var grid := AStarGrid2D.new()
var terrain: Image
var footing := Callable()
var goal := Vector2.INF
var start := Vector2.INF
var leg := PackedVector2Array()
var bearing := Vector2.ZERO
var moving_goals := false

func build(ground: Image, spacing := CELL, world_scale := 1) -> void:
    moving_goals = false
    footing = Callable()
    terrain = ground
    goal = Vector2.INF
    grid.clear()
    if not terrain: return
    configure(Rect2i(Vector2i.ZERO,Vector2i(terrain.get_size()/spacing)),spacing*world_scale)
    var bounds := Rect2i(Vector2i.ZERO,terrain.get_size())
    # Sample the cell edges too. A diagonal bank can pass between two
    # walkable centres, leaving a false shortcut in the compass graph.
    var d := floori(spacing*.5)
    var edges := [Vector2i(d,0),Vector2i(-d,0),Vector2i(0,d),Vector2i(0,-d),
        Vector2i(d,d),Vector2i(-d,d),Vector2i(-d,-d),Vector2i(d,-d)]
    for y in grid.region.size.y:
        for x in grid.region.size.x:
            var cell := Vector2i(x,y)
            var p := Vector2i(grid.get_point_position(cell)/world_scale)
            if terrain.get_pixelv(p).r<.5:
                grid.set_point_solid(cell)
                continue
            for offset in edges:
                var edge: Vector2i = p+offset
                if not bounds.has_point(edge) or terrain.get_pixelv(edge).r<.5:
                    grid.set_point_solid(cell)
                    break
            if grid.is_point_solid(cell): continue
            # A short detour in the middle of the lane beats brushing against
            # a solid corner. The ford and narrow side paths stay available.
            for offset in [Vector2i(spacing,0),Vector2i(-spacing,0),Vector2i(0,spacing),Vector2i(0,-spacing)]:
                var sample: Vector2i = p+offset
                if not bounds.has_point(sample) or terrain.get_pixelv(sample).r<.5:
                    grid.set_point_weight_scale(cell,4.0)
                    break

func configure(region: Rect2i, spacing := CELL) -> void:
    grid.region = region
    grid.cell_size = Vector2.ONE*spacing
    grid.offset = grid.cell_size*.5
    grid.diagonal_mode = AStarGrid2D.DIAGONAL_MODE_ONLY_IF_NO_OBSTACLES
    grid.default_compute_heuristic = AStarGrid2D.HEURISTIC_OCTILE
    grid.default_estimate_heuristic = AStarGrid2D.HEURISTIC_OCTILE
    grid.update()

# Multipart ground uses the same nine-point clearance as movement. Use
# world coordinates so a trail can cross the edge of its painted layer.
func build_region(rect: Rect2i, allowed: Callable) -> void:
    build(null)
    footing = allowed
    configure(Rect2i(rect.position/CELL,rect.size/CELL))
    for y in range(grid.region.position.y,grid.region.end.y):
        for x in range(grid.region.position.x,grid.region.end.x):
            var cell := Vector2i(x,y)
            if not footing.call(grid.get_point_position(cell)):
                grid.set_point_solid(cell)

func nearest(p: Vector2) -> Vector2i:
    var pos := Vector2i(p/grid.cell_size)
    var best := pos
    var distance := INF
    for y in range(-2,3):
        for x in range(-2,3):
            var cell := pos+Vector2i(x,y)
            if not grid.is_in_boundsv(cell) or grid.is_point_solid(cell): continue
            var d := p.distance_squared_to(grid.get_point_position(cell))
            if d<distance:
                best = cell
                distance = d
    return best

func update(from: Vector2,to: Vector2) -> Vector2:
    if (not terrain and not footing.is_valid()) or from.distance_to(to)<47: return to
    # A moving villager may be several streets away. Refresh distant routes
    # once per few cells, with the exact interaction point on final approach.
    var reuse := moving_goals and goal.distance_to(to)<minf(48.,from.distance_to(to)*.1)
    if (goal==to or reuse) and start.distance_to(from)<9 and from.distance_to(bearing)>10: return bearing
    if not reuse: goal = to
    start = from
    var a := nearest(from)
    var b := nearest(goal)
    if not grid.is_in_boundsv(a) or not grid.is_in_boundsv(b): return to
    var advance := -1
    if reuse:
        var cell := grid.get_point_position(a)
        for i in mini(leg.size(),6):
            if leg[i]==cell:
                advance=i
                break
    if advance<0: leg = grid.get_point_path(a,b)
    elif advance>0: leg = leg.slice(advance)
    if leg.is_empty() and grid.cell_size.x<CELL and not grid.is_point_solid(b):
        # A narrow lip may fit the hero but separate a few conservative
        # compass cells. Approach the lip from the connected goal side.
        leg = grid.get_point_path(b,a,true)
        leg.reverse()
    # Follow consecutive waypoints. A later leg can be visible through a
    # gap across a hairpin while the turn itself is still behind a wall.
    bearing = leg[1] if leg.size()>1 else goal
    for i in range(2,mini(leg.size(),8)):
        var ray := from.direction_to(leg[i])
        if not clear_step(from,ray,ceili(from.distance_to(leg[i]))): break
        bearing = leg[i]
    # Movement snaps to eight headings. Steer around a fence or corner
    # if rounding the compass to the nearest heading hits solid ground.
    var closest := INF
    var steer := bearing
    for d in 8:
        var side := Vector2.UP.rotated(d*PI/4)
        var end := from+side*13.
        if not clear_step(from,side): continue
        var cost := end.distance_to(bearing)
        if cost<closest:
            steer = end
            closest = cost
    bearing = steer
    return bearing

func clear_step(from: Vector2, side: Vector2, pixels := 13) -> bool:
    for i in range(1,pixels+1):
        var sample := from+side*i
        if footing.is_valid():
            # Quantise only inside the boot test. Pre-rounding can put a
            # blocked step on the dry side of a coarse mask boundary.
            if not footing.call(sample): return false
            continue
        var p := Vector2i(sample.round())
        if not Rect2i(Vector2i.ZERO,terrain.get_size()).has_point(p) or terrain.get_pixelv(p).r<.5:
            return false
    return true
