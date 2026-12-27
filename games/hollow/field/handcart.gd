extends RefCounted
## Non-blocking travel vignette. The journey already paid for the selected
## road. Only the short presentation is transient, like a portrait reply.
const PALETTE := {
    "o":Color("231924"),"w":Color("925237"),"y":Color("ffca70"),"l":Color("fff0c9"),
    "g":Color("518274"),"r":Color("bd4540"),"s":Color("483948"),"c":Color("92ceb5")
}
const LOFT := [
    "      y      ","     oro     ","    orwro    ","   orwrwro   ","  orrrwrwro  ",
    " orwwwwwwwro ","oyyyyyyyyyyyo"," owsssyssswo ",
    " owsoyyyoswo "," owsyylyyswo "," owsyyyyyswo "," owyyyyyyywo "," owsssyssswo ",
    " owwwwwwwwwo "," oylwlllwlwo "," owlowwollwo "," owlwooollwo "," owwwo owwwo "
]
const LOAD := [
    "    wo   yo  wo   ","  oylyo oylooyyo  ","  oyyyoyyylyyyyo  ",
    " oyyyyyyyyyyyyyyo "," owwwwwwwwwwwwwwo "," oyyyyyyyyyyyyyyo ",
    "  owwwowwwowwwwo  ","   oooo   oooo    ","   oyoosssosyo    ","    oo     oo     "
]
const CART := [
    "                    oo   ","                  ogggoo ","                  olyo   ","                  owo    ",
    "   oooo         oogggo   ","  olyyocccccco  ologgo   ","  owwwogggggggoo ooggwo  "," oyyyyyyyyyyyyyoooooowwo ",
    " owwwwwwwwwwwwoo   ooo   ","     ooooo        oo oo  ","     ooyo         oo oo  ","      oo          oo  oo "
]
const COTTAGE := [
    "     o    oo   ","    oro   wo   ","   oryroo wwoo ","  oyrrwrrrrrro ",
    " oryrrwwrrwrwro","oyrwrrrwrrrrwro","ooooooowooooooo"," owllwolwwlllwo",
    " ollylowoyowowo"," ollwlowolowowo"," ollylowooooowo"," owwwwowwwwowwo"
]

static func stamp(canvas: Node2D, at: Vector2, rows: Array) -> void:
    for y in rows.size():
        for x in rows[y].length():
            var key: String = rows[y][x]
            if key!=" ": canvas.draw_rect(Rect2(at+Vector2(x,y),Vector2.ONE),PALETTE[key])

static func draw(canvas: Node2D, anchor: Vector2, age: float, clear: bool) -> void:
    canvas.draw_set_transform((anchor-Vector2(174,74)).round(),0,Vector2(2,2))
    canvas.draw_rect(Rect2(0,0,174,37),PALETTE.o)
    canvas.draw_rect(Rect2(1,1,172,35),PALETTE.y,false,1)
    var daylight := smoothstep(5.,8.,canvas.route.journey.day.phase()*24.)*(1.-smoothstep(17.,21.,canvas.route.journey.day.phase()*24.))
    canvas.draw_rect(Rect2(2,2,170,32),Color("243054").lerp(Color("86bbb5"),daylight))
    canvas.draw_rect(Rect2(2,8,170,18),Color("714d72").lerp(Color("ffcc82"),daylight))
    for i in 12:
        var x := 6+i*14
        canvas.draw_rect(Rect2(x,4+i*7%5,1 if daylight<.5 else 7,1),PALETTE.l)
    for i in 34:
        var top := 9+(i*13+int(i/3))%8
        canvas.draw_rect(Rect2(2+i*5,top,5,23-top),Color("254654"))
        canvas.draw_rect(Rect2(3+i*5,top-2,3,5),Color("365462"))
        canvas.draw_rect(Rect2(4+i*5,top-3,1,2),PALETTE.g)
    for x in [10,29,46,97,124,149]:
        stamp(canvas,Vector2(x,11),COTTAGE)
    for i in 29:
        canvas.draw_rect(Rect2(2+i*6,20+i%2,2,3),Color("386247"))
        canvas.draw_rect(Rect2(3+i*6,20+i%2,1,1),PALETTE.y)
    stamp(canvas,Vector2(80,5),LOFT)
    canvas.draw_rect(Rect2(2,23,170,12),Color("795144"))
    canvas.draw_rect(Rect2(2,25,170,9),Color("bd8054"))
    for i in 43: canvas.draw_rect(Rect2(4+i*11%164,25+i*5%9,3,1),Color("dc9f65") if i%3 else PALETTE.w)
    if clear and age<1.5:
        var offset := floori(fposmod(age,.74)*8.)
        for direction in [-1,1]:
            for i in 7:
                var shift := 8+offset-roundi(pow((i-3)*.47,2))
                canvas.draw_rect(Rect2(86+shift*direction,12+i,1,1),PALETTE.l)
    var pull := smoothstep(.3 if clear else 2.85,1.2 if clear else 3.8,age)
    stamp(canvas,Vector2(76-roundf(16*pull),23-roundf(12*pull)),LOAD)
    var distance := 133.*smoothstep(0.,4.45,age) if clear else 44.*smoothstep(0.,1.65,age)+89.*smoothstep(3.4,5.45,age)
    stamp(canvas,Vector2(5+roundf(distance),21+int(distance/3.)%2),CART)
    canvas.draw_set_transform(Vector2.ZERO)

static var peal: AudioStreamWAV

static func ring(parent: Node) -> void:
    if AudioServer.get_driver_name()=="Dummy": return
    if not peal:
        # Two strikes on the same casting. Short inharmonic partials decay
        # faster than the body. No audio work runs in the frame loop.
        var samples := PackedByteArray()
        samples.resize(22050*4)
        for i in 27500:
            var t := i/22050.
            var wave := sin(1473.*t)*exp(-4.*t)+.48*sin(3087.*t)*exp(-6.*t)+.3*sin(5871.*t)*exp(-12.*t)
            var amplitude := roundi(wave*4800.*minf(1.,t*150.))
            for n in [i,i+16317]:
                samples.encode_s16(n*2,samples.decode_s16(n*2)+amplitude)
        peal = AudioStreamWAV.new()
        peal.format = AudioStreamWAV.FORMAT_16_BITS
        peal.mix_rate = 22050
        peal.data = samples
    var sound := AudioStreamPlayer.new()
    parent.add_child(sound)
    sound.stream = peal
    sound.finished.connect(sound.queue_free)
    sound.play()
