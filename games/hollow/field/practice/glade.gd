extends RefCounted
const Crown := preload("res://field/crown.png")
const Ground := preload("res://field/ground.png")
const Motion := preload("res://motion.gd")
const Actor := preload("res://action_studio/actor.gd")
const Signs := preload("res://field/practice/signs.gd")
const Roads := preload("res://field/practice/lessons.gd")
const INK := Color("152233")
const HARE := [
    "        ##  ##        ",
    "       #wl##wl#       ",
    "       #wp##wp#       ",
    "       #wp##wp#       ",
    "        #wl#wl#       ",
    "      ###wwll#        ",
    "     #wwwlllld###     ",
    "    #w#wwllwwwwll##   ",
    "   #ll#wwlwwllllld##  ",
    "   #ppwwlwwllllddd#w# ",
    "    ###wlwllddlldd##  ",
    "       #wlldllldd#    ",
    "      #w#dd#wwwdd#    ",
    "      ###  ######     "
]
const FOX := [
    "      ##  ##                    ",
    "      #r##pr#                   ",
    "     ##rrrpr#                   ",
    "    #orrrrdr##                  ",
    "   #wr#rrrdorr####              ",
    "  #wwwrrrorrrrrrrr###           ",
    " ##wwwwoorrrrrrrrrrdr##         ",
    "  ###wwwrrrrddrrrrr#rrr##       ",
    "     #wwrrdddddrrrd##orrr##     ",
    "      #wrd###  #rd#  #orrrww### ",
    "      #rd#     #rd#   #drdwww#  ",
    "      #dd#     #dd#    ######   ",
    "     ####     ####              "
]
const FUR := {"#":"25182a","w":"ffeab9","l":"be9476","d":"5e3544","p":"e2816d","r":"cb5026","o":"ff9c40"}
const EXITS := [Vector2(141,110),Vector2(320,105),Vector2(499,110)]
const START := Vector2(320,239)

static func backdrop() -> Sprite2D:
    var floor_sprite := Sprite2D.new()
    floor_sprite.texture = Ground
    floor_sprite.centered = false
    floor_sprite.scale = Vector2(640,360)/Ground.get_size()
    var mat := ShaderMaterial.new()
    mat.shader = preload("res://field/practice/glade.gdshader")
    floor_sprite.material = mat
    floor_sprite.z_index = -1
    return floor_sprite

static func tree(c: Node2D, point: Vector2, kind: int, tint: Color, scale: float) -> void:
    var src := Rect2(Vector2(kind%3,floori(kind/3.))*Vector2(224,208),Vector2(224,208))
    c.draw_texture_rect_region(Crown,Rect2((point-Vector2(112,180)*scale).round(),(src.size*scale).round()),src,tint)

static func forest(c: Node2D, fork: bool, index: int, t: float, night: float) -> void:
    var tint := Color.WHITE.lerp(Color("5877ad"),night)
    for i in 7:
        tree(c,Vector2(i*106,66),posmod(i*3+index,9),tint.darkened(.31),.89)
    if fork:
        for side in [-1,1]:
            tree(c,Vector2(320+side*79,133),posmod(index+side*2,9),tint,.63)
            tree(c,Vector2(320+side*247,236),posmod(index+side*3,9),tint,.92)
    else:
        tree(c,Vector2(171,139),index%9,tint,.94)
        tree(c,Vector2(465,135),(index+4)%9,tint,.86)
    for i in 24:
        var pos := Vector2(fposmod(i*153.+t*7.,650.),175+sin(i*17.+t*.8)*83)
        c.draw_rect(Rect2(pos.round(),Vector2(2,2)),Color(1.,.95,.53,.56+.39*sin(i+t*2.)))

static func foreground(c: Node2D, index: int) -> void:
    for side in [-1,1]:
        tree(c,Vector2(320+side*330,315),posmod(index+side,9),Color("748e97"),1.24)
        tree(c,Vector2(320+side*231,430),posmod(index+side*2,9),Color("526779"),1.35)

static func shade(c: Node2D, p: Vector2, width: float) -> void:
    c.draw_set_transform(p,0,Vector2(1,.28))
    c.draw_circle(Vector2.ZERO,width,Color("15132f91"))
    c.draw_set_transform(Vector2.ZERO)

static func hero(c: Node2D, role: int, foot: Vector2, direction: int, walk: bool, t: float) -> void:
    var cell := Motion.cell(int(t*30.)%24 if walk else 0,direction)
    shade(c,foot,15.)
    c.draw_texture_rect_region(Actor.FIELD[role],Rect2(foot.round()-Vector2(32,56),Vector2(64,64)),Rect2(Vector2(cell)*64,Vector2(64,64)))

static func animal(c: Node2D, i: int, pos: Vector2, t: float, small := false) -> void:
    var tex := Signs.boar() if i==0 else Signs.sprite("hazel"+str(i),HARE if i==1 else FOX,FUR)
    var scale := 2 if small else 3
    var size := tex.get_size()*scale
    var jump := 0. if small else roundf(maxf(0.,sin(t*3.))*3.)
    shade(c,pos,size.x*.42)
    c.draw_texture_rect(tex,Rect2(pos-Vector2(size.x*.5,size.y+jump),size),false)

static func print_mark(c: Node2D, p: Vector2, which: int, tint: Color) -> void:
    if which==2:
        for i in 4:
            c.draw_circle(p+Vector2(i*3-4,-4+absi(i-2)),1.4,tint)
        c.draw_circle(p+Vector2.DOWN*2,3.,tint)
    else:
        for side in [-1,1]:
            c.draw_rect(Rect2(p+Vector2(side*3,-5),Vector2(3,8 if which==0 else 11)),tint)
            c.draw_rect(Rect2(p+Vector2(side*3,7),Vector2(2,2)),tint)

static func trail(c: Node2D, state: Dictionary, m: Dictionary) -> void:
    var key := Roads.track_key(state)
    var answer: int = Roads.book.animals[state.animal].path[state.fork]
    for i in 3:
        var exit: Vector2 = EXITS[i]
        var known := key in m and i==answer
        var wrong := key+"_"+str(i) in m
        for k in 3:
            var foot := START.lerp(exit,.36+.15*k)+Vector2(4 if k%2 else -4,0)
            print_mark(c,foot.round(),state.animal,Color("fff0a4") if known else Color("65332ebc"))
        c.draw_circle(exit,17,Color("122336"))
        c.draw_arc(exit,16,0,TAU,28,Color("f9cc84"),2)
        c.draw_string(ThemeDB.fallback_font,exit+Vector2(-14,6),"×" if wrong else ("✓" if known else str(i+1)),HORIZONTAL_ALIGNMENT_CENTER,28,17,Color("fff5cd"))
