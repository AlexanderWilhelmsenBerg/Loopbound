extends RefCounted
## Profile turn for the Western Watch. Each row is one field pixel. Both
## facings share the same ink and foot contacts on the 64-pixel field grid.
const COLORS := {
    "#":"1b1126","d":"2f2033","m":"513347","s":"715266","g":"8e808b","h":"c9c6c4",
    "l":"fff1cd","c":"f2a242","b":"945132","r":"bf4f24","f":"ffcd87","t":"366478"
}
const TURN := [
    "...............########",
    "............###ccrrrbb#",
    ".........###hh#r###rrb#",
    ".......##lhgg#b#g#####",
    "......#lhgmsgg#msg#",
    ".....#hhgmmsgg#mmsg#",
    "....#hsgmsgggggsmmsg#",
    "...#gssgggggggssssmsg#",
    "...#gggggghggggggsssg#",
    "..#ghhhhhlchhhgggggss#",
    "..#sggggggcgggsssssmmd#",
    "..#####################",
    "...#mmbrrrbbbbmmmmmmmd#",
    "...#rfffffrbmmmsmmdmmd#",
    "...#ffflfffbmmsmsmdmmd#",
    "..#ddddffffrbmmmsmdmmd#",
    "..#f#lf#fffbbmmmsmdmmd#",
    "..#f###ffffbbmmmsmdmmd#",
    ".#fffrfffffbmmssmmdmmd#",
    ".#bbbbrrbbbmmsmmmmdmmd#",
    "..#gsgssgsmmgmmsmdmmd#",
    "..#ssgssgsmgmmsmmddd#",
    "...#mmmmssmmmdddddd#",
    "....#########rrrbd#",
    ".....#ttttbbbbbbbmd#",
    "....#ddttt#ggggsmdmd#",
    "....#mmm##hhgggssm#d#",
    "....#ddm#lhggssmmsm#d#",
    "....#dm#lhggssmmmmm#d#",
    "....#dd#cggssmmmmmm#d#",
    "....#md#bbccbbbbbbb#d#",
    "....#md##mmmmmmmd##dd#",
    "....#mm#bbbbbbbd#mmdd#",
    "....#dd#rrbbbbbd#mdd#",
    "....##bcbbbbbd##mmd#",
    "..##bccbbbbb##dddd#",
    ".#ffrrbbbd##bcbbbb#",
    ".#rfbbbd##mm#mmmmm#",
    "..######mmdd#mmmmd#",
    "....#rbbmmdd#mmmmd#",
    "....#bbmmmmm#mmmmmd#",
    "....#dd###bbbbbbbb#",
    ".....##...########"
]
const BOOT := [
    ".######..", ".#gssm#..", ".#ssmm#..", ".#mmmm#..", ".#ccbb#..",
    ".#cfbb#..", ".#brbb#..", ".#brmb#..", "##cbmm#..", "#bbbmm#..", "#######.."
]

static func ink(page: Image, at: Vector2i, rows: Array, far := false) -> void:
    for y in rows.size():
        for x in rows[y].length():
            var symbol: String = rows[y][x]
            if symbol==".":
                continue
            var color := Color(COLORS[symbol])
            page.set_pixelv(at+Vector2i(x,y),color.darkened(0.33) if far else color)

static func sheet() -> Texture2D:
    var image := Image.create(64*8,128,false,Image.FORMAT_RGBA8)
    for i in 8:
        var frame := Image.create(64,64,false,Image.FORMAT_RGBA8)
        var p := TAU * i / 8.0
        var shift := roundi(cos(p)*5)
        var foot := roundi(sin(p)*3)
        ink(frame,Vector2i(26-shift,45+mini(foot,0)),BOOT,true)
        ink(frame,Vector2i(29+shift,46-maxi(foot,0)),BOOT)
        ink(frame,Vector2i(20,3),TURN)
        for y in range(21,57):
            for x in range(17,20):
                frame.set_pixel(x,y,Color("8f563f") if x==18 else Color("201426"))
        ink(frame,Vector2i(16,18),["..#..",".#h#.","#hlg#",".#g#.",".###."])
        ink(frame,Vector2i(16,38),[".####.","#ffrf#","#brbb#",".###.."])
        image.blit_rect(frame,Rect2i(0,0,64,64),Vector2i(64*i,0))
        frame.flip_x()
        image.blit_rect(frame,Rect2i(0,0,64,64),Vector2i(64*i,64))
    return ImageTexture.create_from_image(image)
