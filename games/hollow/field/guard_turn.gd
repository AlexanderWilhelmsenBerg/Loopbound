extends RefCounted
## Western Watch. The gate and the parry and combat atlases all use the
## same one-pixel drawings. World positions are between the heels.
const COLORS := {
    "#":"20152a","d":"352038","m":"583346","s":"744052",
    "q":"313351","p":"475674","g":"718ba2","h":"abced4","l":"fffae2",
    "c":"efa448","b":"a75830","r":"703123","f":"ffd093","t":"b96846",
    "w":"f89a5d","o":"482738","n":"8b4936","a":"de7844",
    "u":"14304a","v":"1b5966","i":"3f988b","y":"81d3ad",
    "R":"841e39","S":"c02e39","T":"f3543b","U":"ff9760"
}

# Bell-rimmed helm, cheek plates and a sun-faded watch pennant. The eye
# sits underneath the rim so a blink never breaks the metal silhouette.
const HEAD := [
    "..........####........",
    "........##lcbb###.....",
    "......##hhcbrghhg#....",
    ".....#llhhcbghgggp#...",
    "....#lhhggcbhgggpgp#..",
    "...#hhggppcbgggpppgp#.",
    "...#ggppppcbppppqqgp#.",
    "..#pqqqqqqcbqqqqqqpp#.",
    ".##ggghhhhlcgggggpppq#",
    "#lhhhllhhhlhgggggpgpg#",
    ".####################.",
    "...#rrrttttbb#pccp#m#.",
    "...#dddrwwwtt#gcbq#od#",
    "...#l#qdffww#hgppq#o#.",
    "...#l#cfffww#gpqq#mo#.",
    "...#fffwffwt#pgqq#od#.",
    "..#fwwtwttt#hgppq#d#..",
    "..#rrnnnrrr#gppq#od#..",
    "...#arrrodr#pqgq#d#...",
    "...#fwt#rno#pgq#d#....",
    "...#orrnrood###o#.....",
    "....#nnrooddd###......",
    ".....#ood###..........",
    "......###............."
]
const PENNANT := [
    ".....#######.....",
    "...##UTTTTTT##...",
    "..#TTSSSSSSSSS##.",
    ".#SSR###RRSSSSSS#",
    "#RR##...##RRSS##.",
    "#R#.......####...",
    ".#..............."
]
const COAT := [
    "...############...",
    "..#UTSSSRRRRRRd#..",
    ".#TRRRSSTTSSRdd#..",
    ".#RRcbRRRRRddd#d#.",
    "#hg#llc####dhgpqd#",
    "#lhhcbghhg#hgpqqd#",
    "#hhhcgggggppgqqqd#",
    "#gghcggpgpppqqqqd#",
    "#phgcppppqqqqqqd#.",
    ".#ggbggppqqqppd#..",
    ".#qqbqqqqqqddd#...",
    ".#bbbcbbbnnoood#..",
    ".#rlclbr#bbbnnd#..",
    ".#dlcldo#ncbnr#d#.",
    ".#i###iv#nnrr#id#.",
    "#yv#qq#iv####vvud#",
    "#iv#pqg#ivvvvvuud#",
    "#vc#qqp#cciiiiuud#",
    "#c######bbccccccd#",
    "##......####bbbb#.",
    "............####.."
]
const PAULDRON := [
    "....#####...",
    "..##lhhhg#..",
    ".#llhggggp#.",
    "#hgggggppgp#",
    "#gppppppqqp#",
    "#qlccggpppq#",
    ".#bbbccccbc#",
    ".#dqqqbbbr#.",
    "..########.."
]
const BOOT := [
    "..######..","..#hhgpp#.","..#gpqqq#.","..#nrrrd#.",
    "..#bcbnn#.","..#rrnrd#.","..#nnord#.",".#nbrrrd#.",
    "#cbbnrrd#.","#nrrrood#.","#########."
]
const GRIP := [".####..","#cwwbn#","#wnabr#","#bnrrd#",".#ord#.","..###.."]
const SPEARHEAD := [
    "..#..",".#l#.",".#h#.",".#lg#","#lhp#","#lhp#","#hgp#",".#p#.",".#c#."
]

static func ink(page: Image, at: Vector2i, rows: Array, far := false) -> void:
    for y in rows.size():
        for x in rows[y].length():
            var symbol: String = rows[y][x]
            if symbol==".":
                continue
            var color := Color(COLORS[symbol])
            page.set_pixelv(at+Vector2i(x,y),color.darkened(0.33) if far else color)

static func line(page: Image, a: Vector2i, b: Vector2i, width: int, shade: Color) -> void:
    var steps := maxi(1,maxi(absi(b.x-a.x),absi(b.y-a.y)))
    var radius := width>>1
    for i in steps+1:
        var p := Vector2i(Vector2(a).lerp(Vector2(b),float(i)/steps).round())
        page.fill_rect(Rect2i(p-Vector2i.ONE*radius,Vector2i.ONE*width),shade)

static func face(cell: Image, top: Vector2i, flutter: int, blink: bool) -> void:
    ink(cell,top+Vector2i(12,flutter),PENNANT)
    ink(cell,top,HEAD)
    if blink:
        ink(cell,top+Vector2i(4,13),["wwww","dddd"])

static func shortbow(cell: Image, body: Vector2i) -> void:
    var arc := [Vector2i(6,-41),Vector2i(12,-35),Vector2i(15,-28),Vector2i(15,-22),Vector2i(12,-16),Vector2i(6,-10)]
    line(cell,body+arc[0],body+arc[-1],1,Color("ffdf9e"))
    for width in [3,1]:
        for i in arc.size()-1:
            line(cell,body+arc[i],body+arc[i+1],width,Color(COLORS["#"]) if width==3 else Color("e69a50"))
    ink(cell,body+Vector2i(14,-28),["#l#","#c#","#R#","#S#","#R#","#c#"])

static func leg(cell: Image, hip: Vector2i, foot: Vector2i, front: bool) -> void:
    var knee := foot+Vector2i(-1 if front else -3,-9)
    line(cell,hip,knee,7,Color(COLORS["#"]))
    line(cell,hip,knee,5,Color(COLORS.m if front else COLORS.d))
    line(cell,hip+Vector2i(0,1),knee+Vector2i(0,1),2,Color(COLORS.d))
    ink(cell,foot-Vector2i(5,10),BOOT,not front)
    ink(cell,knee-Vector2i(3,3),[".####.","#lhgg#","#hgpq#","#gqqd#",".###.."],not front)

static func arm(cell: Image, shoulder: Vector2i, elbow: Vector2i, hand: Vector2i) -> void:
    for width in [6,4]:
        line(cell,shoulder,elbow,width,Color(COLORS["#"] if width==6 else COLORS.v))
        line(cell,elbow,hand,width,Color(COLORS["#"] if width==6 else COLORS.n))
    line(cell,elbow+Vector2i.UP,hand+Vector2i.UP,1,Color(COLORS.c))
    ink(cell,elbow-Vector2i(2,2),[".###.","#hgg#","#gpq#","#qqd#",".###."])

# Rows 0 and 1 march. Rows 2 and 3 breathe with a brief blink on hold.
static func source(stride: float, east: bool, elapsed: float) -> Rect2:
    var idle := stride<=0. or stride>=1.
    var col := floori(stride*16)%8
    if idle:
        var phase := fposmod(elapsed,2.9)
        col = mini(6,floori(phase/.4)) if phase<2.8 else 7
    return Rect2(col*64,((2 if idle else 0)+int(east))*64,64,64)

static func sheet() -> Texture2D:
    var image := Image.create(64*8,64*4,false,Image.FORMAT_RGBA8)
    for i in 16:
        var frame := Image.create(64,64,false,Image.FORMAT_RGBA8)
        var idle := i>=8
        var p := TAU * i / 8.0
        var shift := 3 if idle else roundi(cos(p)*6)
        var foot := 0 if idle else roundi(sin(p)*4)
        var rise := roundi(sin(p)) if idle else roundi(cos(p*2))
        var body := Vector2i(32,56+rise)
        var grip := Vector2i(17,33+rise)
        shortbow(frame,body)
        leg(frame,body+Vector2i(3,-16),Vector2i(34+shift,55+mini(foot,0)),false)
        leg(frame,body+Vector2i(-3,-16),Vector2i(30-shift,56-maxi(foot,0)),true)
        ink(frame,body+Vector2i(-9,-33),COAT)
        arm(frame,body+Vector2i(3,-27),body+Vector2i(0,-17),grip)
        ink(frame,body+Vector2i(-2,-30),PAULDRON)
        face(frame,body+Vector2i(-12,-53),roundi(cos(p)),i==15)
        var tip := grip-Vector2i(2,28)
        line(frame,tip+Vector2i(0,6),grip+Vector2i(2,22-rise),3,Color(COLORS["#"]))
        line(frame,tip+Vector2i(0,6),grip+Vector2i(2,22),1,Color(COLORS.a))
        ink(frame,tip-Vector2i(2,0),SPEARHEAD)
        ink(frame,grip-Vector2i(3,2),GRIP)
        var at := Vector2i(64*(i%8),128 if idle else 0)
        image.blit_rect(frame,Rect2i(0,0,64,64),at)
        frame.flip_x()
        image.blit_rect(frame,Rect2i(0,0,64,64),at+Vector2i(0,64))
    return ImageTexture.create_from_image(image)
