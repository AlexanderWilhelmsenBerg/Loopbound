extends "res://field/expedition_view.gd"
## Select a destination on the survey or by name. Walking keeps the same
## collision tests as the stick. Only a remembered stop offers a retrace.
const Trail := preload("res://field/greenroads/trail.gd")
const Art := preload("res://field/greenroads/terrain.gd")
const RANK := ["home","cabin","farm","worker","cache","arch","tower","shrine","tunnel","s0","s1","s2","s3","to0","to1","to2","to3","to4"]
const PAGES := 5
var trip := Trail.new()
var art := Art.new()
var preview: Texture2D
var destination := ""
var index := 0
var choices: Array[String]=[]

func _ready() -> void:
    texture_filter=TEXTURE_FILTER_NEAREST
    art.setup(self)

func model() -> RefCounted:
    return trip

func open(book,using_touch: bool) -> bool:
    if not trip.begin(book): return false
    touch=using_touch
    show()
    gather()
    return true

func close() -> void:
    hide()
    release_stick()
    trip.release()
    art.release()
    preview=null
    trail.clear()
    plan=false

func speed(running: bool) -> float:
    return 180. if running else 88.

func origin() -> Vector2:
    var size:=get_viewport_rect().size
    return (trip.at-size*Vector2(.5,.62)).clamp(Vector2.ZERO,(trip.bounds-size).max(Vector2.ZERO)).round()

func gather() -> void:
    super.gather()
    destination=""
    if trip.location_changed:
        preview=null
        trip.location_changed=false

func plate() -> Rect2:
    return Rect2(title_area()+Vector2(15,43),Vector2(322,241))

func pin(key: String) -> Vector2:
    return (plate().position+plate().size*trip.points[key]/trip.bounds).round()

func row(n: int) -> Rect2:
    return Rect2(title_area()+Vector2(349,78+n*33),Vector2(216,32))

func command(n: int) -> Rect2:
    return Rect2(title_area()+Vector2(349+n*108,249),Vector2(107,37))

func page_flip(n: int) -> Rect2:
    return Rect2(title_area()+Vector2(349+n*170,42),Vector2(46,35))

func dismiss() -> Rect2:
    return Rect2(title_area()+Vector2(514,5),Vector2(52,35))

func cartography() -> void:
    if preview: return
    var source:=trip.floor_tex.get_image()
    var map:=Image.create(int(trip.sheet.w),int(trip.sheet.h),false,Image.FORMAT_RGB8)
    var cave:=trip.ward==Trail.DUNGEON
    var field: Color=[Color("668353"),Color("4e7871"),Color("455d53"),Color("98a960"),Color("8e7449"),Color("282638")][trip.ward]
    var path:=Color("eed39a")
    var river:=Color("3b9aa6")
    var crops:=Color("e4af52")
    for y in map.get_height():
        for x in map.get_width():
            var f:=source.get_pixel(x,y)
            var col:=field
            if f.b>.45: col=crops
            if f.r>.2: col=path
            if f.g>.42: col=river
            map.set_pixel(x,y,col)
    if not cave:
        for chunk in trip.sheet.chunks.values():
            for item in chunk:
                if item[0]>=20 and item[0]<=23:
                    map.fill_rect(Rect2i(int(item[1])-1,int(item[2])-1,3,3),field.darkened(.22))
        for span in trip.sheet.spans:
            map.fill_rect(Rect2i(int(span[0]-span[2]),int(span[1])-1,2*int(span[2])+1,3),path)
    preview=ImageTexture.create_from_image(map)

func toggle() -> void:
    super.toggle()
    if plan:
        cartography()
        choices.clear()
        for key in RANK:
            if key in trip.points and trip.shown(key): choices.append(key)
        index=maxi(0,choices.find(destination))

func guide(key: Variant) -> void:
    if key not in trip.points or not trip.shown(key): return
    destination=key
    super.guide(key)

func flip(by: int) -> void:
    var count:=ceili(choices.size()/float(PAGES))
    index=posmod(floori(index/float(PAGES))+by,count)*PAGES
    queue_redraw()

func select(n: int) -> void:
    index=posmod(n,choices.size())
    queue_redraw()

func take(retrace: bool) -> void:
    var key:=choices[index]
    if retrace:
        if not trip.known(key): return
        toggle()
        trip.offer_walk(key)
        selected=0
    else: guide(key)

func map_key(key: int) -> void:
    match key:
        KEY_LEFT: flip(-1)
        KEY_RIGHT: flip(1)
        KEY_UP: select(index-1)
        KEY_DOWN: select(index+1)
        KEY_R: take(true)
        KEY_E,KEY_SPACE,KEY_ENTER: take(false)

func map_tap(p: Vector2) -> void:
    if dismiss().has_point(p) or not Rect2(title_area(),Vector2(580,332)).has_point(p):
        toggle()
        return
    for n in 2:
        if page_flip(n).has_point(p): flip(n*2-1)
        elif command(n).has_point(p): take(n==1)
    for n in PAGES:
        var choice:=index-index%PAGES+n
        if row(n).has_point(p) and choice<choices.size(): select(choice)
    if plate().has_point(p):
        var nearest:=18.
        for k in choices:
            if p.distance_to(pin(k))<nearest:
                nearest=p.distance_to(pin(k))
                select(choices.find(k))

func map_page() -> void:
    var start:=title_area()
    draw_rect(Rect2(Vector2.ZERO,get_viewport_rect().size),Color("152238b6"))
    frame(Rect2(start,Vector2(580,332)))
    caption(start+Vector2(12,29),trip.here.name+"   ·   "+("The salt run" if trip.ward==5 else trip.here.subtitle),493,20,GOLD,TITLE)
    frame(dismiss())
    caption(dismiss().position+Vector2(0,23),"Close",52,12)
    draw_texture_rect(preview,plate(),false)
    draw_rect(plate(),GOLD,false)
    var here: Vector2=(plate().position+plate().size*trip.at/trip.bounds).round()
    for n in choices.size():
        var key:=choices[n]
        var p:=pin(key)
        if n==index: draw_arc(p,10,0,TAU,24,GOLD,2.)
        draw_circle(p,5,INK)
        draw_circle(p,3,MINT if trip.known(key) else GOLD)
    draw_circle(here,5,Color("522a2b"))
    draw_circle(here,3,Color("fff7e4"))
    for n in 2:
        frame(page_flip(n))
        caption(page_flip(n).position+Vector2(0,24),"<" if n==0 else ">",46,17,GOLD)
    var page:=floori(index/float(PAGES))
    caption(start+Vector2(399,64),"Stops  %d / %d"%[page+1,ceili(choices.size()/float(PAGES))],116,13)
    for n in PAGES:
        var i:=page*PAGES+n
        if i>=choices.size(): break
        var key:=choices[i]
        var r:=row(n)
        frame(r,index==i)
        caption(r.position+Vector2(0,21),("✓  " if trip.known(key) else "")+trip.title(key),216,13,GOLD if i==index else PALE)
    var active:=choices[index]
    for n in 2:
        frame(command(n))
        var label: String="Walk" if n==0 else ("Retrace" if trip.known(active) else "Unlearned")
        if not touch and (n==0 or trip.known(active)): label=("E  " if n==0 else "R  ")+label
        caption(command(n).position+Vector2(0,24),label,107,13,GOLD if n==0 or trip.known(active) else Color("a5a6a9"))
    caption(start+Vector2(0,312),trip.hint(),580,14,MINT)

func _draw() -> void:
    if not trip.visiting: return
    var size:=get_viewport_rect().size
    art.draw(self,trip,origin(),size,t,pose,friend,heading,partner_pose)
    if plan:
        map_page()
        return
    var j:=trip.j
    var timed:=j.learning.loops>=j.day.REVEAL or j.day.LIMIT-j.day.minutes<=60.
    frame(Rect2(12,11,166,55 if timed else 40))
    caption(Vector2(12,36),trip.here.name,166,21,GOLD,TITLE)
    if timed:
        var remaining:=ceili(j.day.LIMIT-j.day.minutes)
        caption(Vector2(12,56),"%dh %02dm left"%[floori(remaining/60.),remaining%60],166,12,MINT)
    if not trip.paper.is_empty():
        dialogue(size)
        return
    frame(map_button())
    caption(map_button().position+Vector2(0,25),"Trails" if touch else "M   Trails",90,14,GOLD)
    var key: Variant=trip.near()
    if key!=null or not trail.is_empty():
        var x:=floorf(size.x*.5)
        frame(Rect2(x-163,size.y-52,326,36))
        var words: String
        if not trail.is_empty():
            words=trip.title(destination)+"   ·   Move to stop"
        elif key!=null: words=("A    " if touch else "E    ")+trip.label(key)
        caption(Vector2(x-163,size.y-29),words,326,13,GOLD)
    if touch: controls(size)
