extends RefCounted
## Hand-pixelled field marks. Use the same silhouettes on the page and
## in the world. The novice sees the patches but can't distinguish species.
const Grove := preload("res://field/woodland.gd")
const Sense := preload("res://field/awareness.gd")
const INK := Color("302039")
const CAP := [
    "     ###     ",
    "   ##hlm##   ",
    "  #hlllmms#  ",
    " #hlmlmmssb# ",
    " #llmmmsssb# ",
    "#lmmsmsbbbbb#",
    "#msbbbggggg# ",
    " #gggggwgg#  ",
    "  ###whs##   ",
    "    #whs#    ",
    "    #hls#    ",
    "   #whls#    ",
    "   #wllsb#   ",
    "   #######   "]
const STAG := [
    "    ##          ",
    "  ##hl###    ## ",
    " #hllllmm####m# ",
    " #llmmmmmmmmms# ",
    "  #mmsmsmssss#  ",
    "   #sswbwbwb#   ",
    "    #wbwbwb#    ",
    "     #hws##     ",
    "     #hls#      ",
    "     #hls#      ",
    "    #whms#      ",
    "    #hlms#      ",
    "   #hllms#      ",
    "   #######      "]
const GREY := ["eee5d6","c7c6c5","a7a2a4","85828d","635d74","49445b","aca2aa"]
const COPPER := ["fff1b1","ffcb53","ffa03d","dc5222","922739","5e1830","bc6139"]
const SILVER := ["f5ffff","c3fff9","82d6dd","578ccf","49569b","332758","94afb9"]
const BOAR := [
    "             ##  # ##   #             ",
    "        ##  #sd##s#ds###d###          ",
    "         #s#sroosssossdssdsd###    ## ",
    "   ##  ##dsorrrrroossrssssssssd## #s# ",
    "    #ssdssoorrrrssrrrorrrrrrssssd##d# ",
    "     #srrrro#ssssssrrroorrrrssssd#d#  ",
    "    #srooors#h##ddddssrroooorrrssd#   ",
    "   #sroorrss#ohh#dddsrrroooooorrssd#  ",
    "   #srrrrrsss#ss#ddssrroooooooorrss#  ",
    "  #sroorrsddss##ddssrrrooooooorrssd#  ",
    "  #ss###sssddddssdsrrrrorrrroorrssd#  ",
    " #ssoow#sddssdsdssdrrrrrrssrrrssssd#  ",
    " #roorssddssdsddsddssrrrrsssssrssd#   ",
    "#ooooossssdsddsdsddddssssddddssssd#   ",
    "#hphhpsswssdd#dssdddddssdd#ddsssd#    ",
    "#p#pppswwsd#d#ddssd####### #ddssd#    ",
    "#pppphwwdd#d##ddssd#  #dd#  #dssd#    ",
    " ##wwww###dd# #dss#   #dd#  #dsd#     ",
    "   #### #dd#  #dsd#   #dd#  #dsd#     ",
    "        #dd#  #dsd#   #dd#  #dsd#     ",
    "       #dd#  #sdd#   #dd#  #sdd#      ",
    "       ####  #####   ####  #####      "]
static var cache := {}

static func sprite(key: String, rows: Array, colors: Dictionary) -> Texture2D:
    if key not in cache:
        var image := Image.create(rows[0].length(),rows.size(),false,Image.FORMAT_RGBA8)
        for y in rows.size():
            for x in rows[y].length():
                var glyph: String = rows[y][x]
                if glyph!=" ": image.set_pixel(x,y,Color(colors[glyph]))
        cache[key] = ImageTexture.create_from_image(image)
    return cache[key]

static func boar() -> Texture2D:
    return sprite("boar",BOAR,{"#":"211327","s":"553047","r":"8b4740","o":"ba6b45",
        "d":"36233a","w":"fff4c9","h":"f6a174","p":"b7494c"})

static func mushroom(c: Node2D, p: Vector2, gills: bool, skill: int, scale := 1) -> void:
    var palette := GREY if skill<2 else (SILVER if gills else COPPER)
    var colors := {"#":"301e34"}
    for i in 7: colors["whlmsbg"[i]] = palette[i]
    var tex := sprite(str(gills)+str(skill),STAG if gills and skill>=3 else CAP,colors)
    var bounds := tex.get_size()*scale
    var start := p-Vector2(floorf(bounds.x*.5),bounds.y)
    c.draw_texture_rect(tex,Rect2(start,bounds),false)
    if skill==0 or (gills and skill>=3): return
    if gills:
        for i in 4:
            c.draw_rect(Rect2(start+Vector2(3+2*i,7)*scale,Vector2(scale,2*scale)),Color("fffdec"))
    else:
        for pt in [Vector2(3,3),Vector2(8,2),Vector2(6,4),Vector2(10,4)]:
            c.draw_rect(Rect2(start+pt*scale,Vector2(2*scale,scale)),Color("ffffcd"))

# Rounded toe points in the direction of travel. A missing piece on
# the outside of one shoe identifies the same mount across the creek.
const SHOE := [
    "   ddddd   ",
    "  ddddddd  ",
    " ddduuuddd ",
    " ddh   udd ",
    "ddh     udd",
    "ddh     udd",
    "ddh     udd",
    " ddh   udd ",
    " ddh   udd ",
    " hhh   hhh "]
const SOIL := {"d":"552d28","u":"ad6237","h":"ffe292"}

static func horseshoe(c: Node2D, mark: Transform2D, chipped: bool, scale := 1.) -> void:
    var tex: Texture2D
    if chipped:
        if "chipped" not in cache:
            var rows := SHOE.duplicate()
            for row in [4,5]: rows[row] = "ddh        "
            sprite("chipped",rows,SOIL)
        tex = cache.chipped
    else:
        tex = sprite("shoe",SHOE,SOIL)
    c.draw_set_transform(mark.origin,mark.get_rotation(),Vector2.ONE*scale)
    c.draw_texture(tex,Vector2(-5,-5))
    c.draw_set_transform(Vector2.ZERO)

static func pursuit(c: Node2D, j: RefCounted, view: Rect2) -> void:
    for id in j.horseshoes:
        var marks: Array = j.visible_marks(id)
        for i in marks.size():
            if view.has_point(marks[i].origin):
                horseshoe(c,marks[i],i%4==1)
                if Sense.active(j): Sense.shimmer(c,marks[i].origin,c.elapsed)

static func footprint(c: Node2D, at: Vector2, heading: float, scale := 1.) -> void:
    c.draw_set_transform(at,heading,Vector2.ONE*scale)
    for off in [1,0]:
        var color := Color("ffc966") if off else Color("532a30")
        c.draw_rect(Rect2(-2,off-4,4,5),color)
        c.draw_rect(Rect2(-1,off-5,2,1),color)
        c.draw_rect(Rect2(-2,off+2,4,2),color)
    c.draw_set_transform(Vector2.ZERO)

static func broken_twig(c: Node2D, at: Vector2) -> void:
    for d in [-1,1]:
        var end := at+Vector2(d*11,-d*6)
        var start := at+Vector2(d*2,d*2)
        c.draw_line(start,end,INK,4)
        c.draw_line(start,end,Color("ac4e28"),2)
        c.draw_line(start,start+Vector2(d*2,-2),Color("ffe59a"),2)
        c.draw_line(end,end+Vector2(3,-7),INK,2)
        c.draw_line(end+Vector2(2,-5),end+Vector2(4,-9),Color("d7ee63"),3)

static func trail(c: Node2D, view: Rect2, start: Vector2, end: Vector2, skill: int) -> void:
    var vec := end-start
    var axis := vec.normalized().orthogonal()
    for i in range(2+2*skill):
        var spot := (start+vec.normalized()*i*15+axis*(4 if i%2 else -4)).round()
        if not view.has_point(spot): continue
        if i==5: broken_twig(c,spot)
        else: footprint(c,spot,vec.angle()+PI*.5)
        if Sense.active(c.route.journey): Sense.shimmer(c,spot,c.elapsed)

static func field(c: Node2D, route: RefCounted, view: Rect2, t: float) -> void:
    var j = route.journey
    var rank: int = j.tracking()
    if j.learning.hollow_prints(j.facts)>0:
        trail(c,view,Vector2(1925,1748),Vector2(1804,1774),rank)
        trail(c,view,Vector2(2718,1621),Vector2(2610,1687),rank)
    if rank>=2: trail(c,view,Vector2(1228,1156),Vector2(1120,1128),rank)
    if rank>=3: trail(c,view,Vector2(2642,1096),Vector2(2742,1014),rank)
    if rank>=4: trail(c,view,Vector2(2770,1588),Vector2(2885,1626),rank)
    if j.visited.is_empty(): return
    if view.has_point(Grove.CAMP_BED):
        mushroom(c,Grove.CAMP_GILLS,true,j.learning.fungi)
        mushroom(c,Grove.CAMP_SPOTS,false,j.learning.fungi)
    if "pack" in j.facts and "boar" not in j.facts and view.has_point(route.BOAR):
        var tex := boar()
        var p: Vector2 = route.BOAR
        c.lighting.cast_shadows(c,p,p,tex,Rect2(Vector2.ZERO,tex.get_size()),Vector2(19,22))
        var h := 22+roundi(sin(t*3))
        c.draw_texture_rect(tex,Rect2(p.x-19,p.y-h,38,h),false)
