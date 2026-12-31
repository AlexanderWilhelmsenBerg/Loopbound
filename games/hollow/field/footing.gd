extends RefCounted
## The nine painted maps have no imported district mask. Rasterise the
## walkable shelves once per arrival. Roads are still used for placement.
const Grove := preload("res://field/woodland.gd")

static func bake(key: String, area: Dictionary, size: Vector2i, memory := {}) -> Image:
    var result := Image.create(size.x,size.y,false,Image.FORMAT_R8)
    for row in area.walkable: paint(result,row,Color.WHITE)
    for id in area.get("hidden_paths",{}):
        if id in memory:
            for row in area.hidden_paths[id].walk: paint(result,row,Color.WHITE)
    for row in area.solids: paint(result,row,Color.BLACK)
    for tree in Grove.COPPICE.get(key,[]):
        result.fill_rect(Rect2i(tree[0]-15,tree[1]-9,31,19),Color.BLACK)
    return result

# Each pair of crossings encloses a span, including on concave shelves.
# Test the pixel centre and count a shared vertex only on the lower edge.
static func paint(mask: Image, row: Array, color: Color) -> void:
    var points := PackedVector2Array()
    var top := mask.get_height()
    var bottom := 0
    for n in range(0,row.size(),2):
        var p := Vector2(row[n],row[n+1])*3
        points.append(p)
        top = mini(top,floori(p.y))
        bottom = maxi(bottom,ceili(p.y))
    var hits: Array[int] = []
    for y in range(top,bottom):
        hits.clear()
        var a := points[-1]
        for b in points:
            if (a.y>y+.5)!=(b.y>y+.5):
                hits.append(roundi(lerpf(a.x,b.x,(y+.5-a.y)/(b.y-a.y))))
            a = b
        hits.sort()
        for i in range(0,hits.size(),2):
            if hits[i+1]>hits[i]:
                mask.fill_rect(Rect2i(hits[i],y,hits[i+1]-hits[i],1),color)
