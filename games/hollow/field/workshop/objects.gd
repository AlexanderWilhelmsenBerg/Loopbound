extends RefCounted
## Pins are projected from the Blender atlas. Each row is a sprite name,
## its foot pixel, and optional facts which remove or reveal it.
const Signs := preload("res://field/practice/signs.gd")
const SHEET := preload("res://field/workshop/objects.png")
const CELL := Vector2(80,64)
const PIVOT := Vector2(40,56)
static var names: Array = JSON.parse_string(FileAccess.get_file_as_string("res://field/workshop/objects.json"))
const Town := preload("res://field/bellhollow.gd")
static var rows: Dictionary = survey()

static func survey() -> Dictionary:
    var pins: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://field/workshop/anchors.json"))
    for pin in pins[Town.KEY]:
        var feet := Town.world(Town.wards.props[pin[0]])
        pin[1] = feet.x
        pin[2] = feet.y
    return pins

static func present(row: Array, facts: Dictionary) -> bool:
    if row.size()>3 and row[3] in facts: return false
    return row.size()<5 or row[4] in facts

static func paint(canvas: Node2D, journey: RefCounted, sky: Node2D, taking := "") -> void:
    var view: Rect2 = sky.bounds.grow(62)
    for row in rows.get(journey.area,[]):
        if row[0]==taking: continue
        var at := Vector2(row[1],row[2])
        if not view.has_point(at): continue
        if journey.area==journey.HOLLOW:
            if row[0] in ["gills","cap"]:
                if present(row,journey.facts):
                    Signs.mushroom(canvas,at,row[0]=="gills",journey.learning.fungi)
                continue
            if row[0]=="track" and journey.learning.hollow_prints(journey.facts)==0: continue
            if row[0]=="rush" and (journey.tracking()<3 or journey.revealed("reed_gap")): continue
            if row[0]=="chips" and journey.tracking()<4: continue
            if row[0]=="hoof" and not journey.revealed("reed_gap"): continue
        if not present(row,journey.facts) and row[0]!="hoof": continue
        var index := names.find(row[0])
        var rect := Rect2(Vector2(index%8,floori(index/8.0))*CELL,CELL)
        if row[0] in ["log","glass","rush","roots","sheaf","slate","tablet"]:
            sky.cast_shadows(canvas,at,at,SHEET,rect,PIVOT)
        var tint := Color("85ff9b") if row[0]=="amulet" else Color.WHITE
        canvas.draw_texture_rect_region(SHEET,Rect2(at-PIVOT,CELL),rect,tint)
