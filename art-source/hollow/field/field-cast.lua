-- Aseprite field costume pass. Reuse the finished rig's registration, boots,
-- shoulder turns and gait. Each character has an independent portrait layer.
local dir = assert(app.params.dir)
local hero = app.open(assert(app.params.hero))
local function rgb(s)
    return app.pixelColor.rgba(tonumber(s:sub(1,2),16),tonumber(s:sub(3,4),16),tonumber(s:sub(5,6),16),255)
end
local shades = {
    H='16435a',J='20757c',D='45b4ab',P='98589e',V='e7afe2',E='399768',A='8dda71',
    ['#']='1c132b',a='391c32',b='622438',c='9c392c',d='cb5429',e='f38738',f='ffc36c',
    G='185245',g='39965e',l='84dc86',y='ffca51',i='fff4bd',m='d88435',
    x='252039',U='a04542',T='db7651',S='ffad70',L='ffce8b',I='ffe7b1',
    n='21132a',o='216456',r='bc4d3d',w='fff4d8',p='743039',k='5f3a49',
    q='887788',v='c3c4c1',s='f3edd1',t='965136',u='c58b4e',j='503448'
}
local palette={}
for c,s in pairs(shades) do palette[c]=rgb(s) end
local function draw(im,x,y,map,flip,inks)
    inks=inks or palette
    for line in map:gmatch('[^\r\n]+') do
        for i=1,#line do
            local c=inks[line:sub(i,i)]
            local u=x+(flip and #line-i or i-1)
            if c and u>=0 and u<64 and y>=0 and y<64 then im:drawPixel(u,y,c) end
        end
        y=y+1
    end
end
-- Local portraits facing north through south. The clasp is added afterwards.
local faces={
[[.........######..........
......###cddddd##........
.....#cdeeeeeddcc##......
....#cdefedeedddccc#.....
...#cdeeddcddcedddcc#....
..#cdeedccddccdceddcc#...
..#dedccddeeddccdeedc#...
.#cddccdeefeedddccddcc#..
.#ccccddedddeeddcccdcc#..
.#cbccdeddccdddcdcbbcc#..
.#bbccddcccddcccccbbbc#..
.#bcbcccccbccddccbbcbba#.
.#abbbccdccbcccbbccbbba#.
.#abbcbbccdbbbbcddcbbaa#.
.#aabccdcbcccbbccbbbaba#.
.#baabbbcdcbbccbbbbaaba#.
.#abaabbcccbbcbcbbaabaa#.
.#abbbaabbbbbbbbaabbaba#.
..#abbbaaabbbaaaabbaba#..
..#aabbbbbaaaabbbbbaba#..
...#aaaabbbbbbbaaaaba#...
...#aaaaabbbbbbaaaaa#....
....##aaabbbbbaaaa##.....
......##aaabaaaa##.......
........########.........]],
[[.........######..........
......###cddedd##........
.....#cddeffedddc##......
....#cddeeedcddcdcc##....
...#cddeedccdeddccdcc#...
..#ccdeedccdfeedddcdcc#..
..#cdddcceefedddcccdcc#..
.#cdcccdeedddcccdeddccc#.
.#ccdcdedddddccdeedccbc#.
.#cbccddcddccccddcccbba#.
.#bbccdcccccbbccddcbaa#..
.#bcbccccbbbbccdccbaaa#..
.#abcbcccccbbccbbcbba#...
.#abbccbbcccbabbbccba#...
.#abbbccbbabbbaabbbaa#...
.#aabbccbaaabbbacUTSa#...
.#abaabbbaabbaaabTLTa#...
.#abbaaabbbabbbabaUT#....
.#aaabbaaaaabbbaaabb#....
..#aabbbbaaabbbabaaa#....
...#aabbbbaabbaaabb#.....
...#aabbaaaaaaaaab#......
....##aabaaabaaaa#.......
......##aaaaaa###........
........######...........]],
[[..........#####..........
.......###cdded##........
......#ccdeeffeed##......
.....#cdeeeddeeedcc#.....
....#cdedcccdccddccc#....
...#cdecccdeddccddcdc#...
..#cddccdeefddccddcddc#..
..#ccccdeeddcddcddeedc#..
.#bcccdedcccddeeedccccc#.
.#bcbdedccddeedcccddcc#..
.#bccdcbbccddccbbccdc#...
.#bbccccbcccbbccbccb#....
.#acbbccbbabbcbbcbUUT#...
.#abbbaabbbabcbbcaSSS#...
.#abbaabbUTTbbbbaSSLL#...
.#aabbabSTLSabbbTppn#....
.#abaaabUSTTbabSTwnn#....
.#abbaaaUUUTbabSTwon#....
..#abaabbaUUTbaTTSwSL#...
..#aaaabbaUUTabUTSSST#...
...#aabbbaaUTabUTSLT#....
...#aaaabaa#UaaTSrp#.....
....##aaaa###aUTSSL#.....
......###a#..##UTT#......
.........#.....###.......]],
[[............####.........
........####dded###......
......##decdeffeedc#.....
.....#cdeefedddceedd##...
....#ceeeddcdddddccded#..
...#cedcccddeffeddccdc#..
..#cddccdeeedddceeedcdd#.
..#dcbcdedcbcccdcccddcdd#
.#cdbccdccbcddecbaccdddc#
.#bccddbaccdecbaTaccbccc#
.#bcddbbccddbbTTTUaabbca#
.#bcdcacddbbUTLLLSUTabb#.
.#bccaaccbUTSLLIILSUTUa#.
#cbbbabcbaTpppSLILSppp#..
#bbbaTUbbaTSSSpLLISpST#..
.abaaSLTaUT#nnnLLISnnn#..
.abaaUTSaUTswnnSLISwnn#..
.#abUTTSaUTsnonSLISnon#..
.#abuaUaaUTSwoSSSILSwS#..
.#baaabbaUTTrsSLLISrT#...
#abbabcbbaUTSSSLLLTS#....
#abaacbaaa#UTSLppSS#.....
.##.#ba#.a##UTSSLS#......
....#a#.....#UTSS#.......
.....#.......####........]],
[[...........####..........
.......####deed##........
.....##cdeeffeeedc#......
....#deeedccdddeeed##....
...#deedccdedccecdedc#...
..#dedcddeffedcdeddccc#..
..#dccdeeddcdceeddccdc#..
.#dccdedccdcdedccddccdc#.
.#dcbddcbcdedcccbbcdccdb#
#ccbddcbcedccTTcbbadcbbc#
#cbcdcbcdcbbUTSbcbaacbba#
#bbcbbcccbUTSLSTUbcabcba#
#abbacbbUTSLIIILSTUbaaba#
.abbaUbpppSLLILLSpppUba#.
.abbaUTSSSpLIILLpSSTUba#.
.#bSUUnnnnSLIILLSnnnnTUa#
.#aSTUswnnSLIILLSnnwsTSa#
.#aUTUsnonSLIILLSnonsTUa#
.#auaUSwoSSSLILSSSowSUua#
.#abaUTrSSSSLILSSSSrTaba#
#aba#aUTSSSLLLLLSSSTU#ab#
#ab#..#UTSSSpppSSSTU#.#a#
.#a....#UTSSSLSSSTU#...#.
..#.....##UTSSSTU##......
..........#######........]]
}
local blossom=[[...###.....
..#www#..#.
#.#wiw#.#l#
#wwisi#lg#.
#wiwymiww#.
.#wymyiwi#.
..#wiwi##..
.#iwiwi#...
.#si#iw#...
..##.##....]]
local function recolor(im,map)
    for p in im:pixels() do
        local c=map[p()]
        if c then p(c) end
    end
end
local function ramp(coat,scarf,pants)
    local map={}
    for i,c in ipairs({"20203b","164256","216378","3f9799","68c4b3","8b1f35","d82f32","ff4d35","ffac43","ed5225","70424b","b78b76","ebd8ad","fff3ce"}) do
        local dest=(coat..scarf..pants):sub(i,i)
        map[rgb(c)]=assert(palette[dest])
    end
    return map
end
local moss=ramp("xHHJD","HJDDJ","jxkt")
local function base(k,colors)
    local im=Image(64,64)
    for i=2,3 do
        local cel=hero.layers[i]:cel(k)
        if cel then im:drawImage(cel.image,cel.position) end
    end
    recolor(im,colors)
    return im
end
local function makeLayer(doc,name)
    local layer=doc:newLayer()
    layer.name=name
    return layer
end
local function add(doc,layer,k,im)
    if not im:isEmpty() then doc:newCel(layer,k,im,Point(0,0)) end
end
local function append(sheet,im,x,y)
    sheet:drawImage(im,Point(x*64,y*64))
end
local companion=Sprite(64,64,ColorMode.RGB)
local rear=companion.layers[1]
rear.name="Back braid"
local uniform=makeLayer(companion,"Teal cape and boots")
local fringe=makeLayer(companion,"Embroidered overskirt")
local portrait=makeLayer(companion,"Wren")
local front=makeLayer(companion,"Braid and apple blossom")
local sheet=Image(22*64,48*64)
local idle=Image(8*64,64)
local floor=math.floor
local function round(x) return floor(x+.5) end
local function braid(im,x,y,d,phase,bend)
    local dx=({-1,-1,-1,-1,-1,1,1,1})[d+1]
    local side=({0,9,13,12,11,12,13,9})[d+1]
    local start=x+side*dx
    local knots={{0,"aabccbbaa"},{1,"#bcedcca#"},{2,"#bdeccba#"},{3,"#bbcddba#"},{4,".#abbba#."}}
    for j=6,0,-1 do
        local drift=round(math.sin(phase-.63*j)*(.45+j*.36))
        local u=start+drift+round(dx*j*(.30+bend*1.27))
        local v=y+j*3-round(bend*j*.88)
        if j==6 then
            draw(im,u-3,v+2,[[.##ya#.
#aiwiw#
.#aca#.
.#bcd#.
#bcdca#
#abca#.
.###...]],dx<0)
        end
        for _,row in ipairs(knots) do draw(im,u-4,v+row[1],row[2],j%2==1) end
    end
end
-- Directional locks are separate from the silhouette of the face. The tips
-- lag the head, while the collar and satchel stay anchored to the torso.
local plume=[[........######...
......##cdeeff##.
....##cefeeddcba#
...#cdeeeccbccca#
..#cdeedcbacdcba#
.#cdecdccabdcba#.
.#decccbbccbaa#..
#cdccccdecbba#...
#cccbdedcbba#....
#bbcdddcbba#.....
.#bcddcbba#......
.#accbbaa#.......
..#abba##........
...#aa#..........
....##...........]]
local lock=[[..........##...........
.......###dd##.........
.....##cdefedd##.......
...##cdeefdcdedc##.....
..#cdeeedccddeedcc#....
.#cddeddcbdedcccdc#....
#ccdedcccdedccbcddc#..#
#bdeccbdeddccbbcdeec##d
#cccbbdeddccbaabccddddc
#bbbbdedccbba..abccccba
.abcdddcbba......aaaa#.
.acddccbaa.............
.accbba................
.bbaa..................
.a.....................]]
local ribbon=[[....##...
...#wi#..
..#ws#...
..#iw#...
.#ww#....
.#is#....
#ww#.....
#si#.....
#is#.....
#s#......
.#.......]]
local function silk(im,x,y,side,t,bend)
    -- Two petal-shaped tails turn back on themselves as the stride accelerates.
    for strand=0,1 do
        for j=16,0,-1 do
            local reach=(.56+.34*bend)*(strand==0 and 1 or .86)
            local u=x+side*round(j*reach)
            local v=y+round(j*(.69-.28*bend)+math.sin(t-j*.31+strand)*j*.19)+strand*4
            draw(im,u-2,v,j<14 and [[.#HJ#
#JDD#
#Dli#
#ym#.]] or [[.#J#.
#Dly#
.iy#.]])
        end
    end
end
local function wren_detail(tail,face,lace,brooch,x,y,d,bend,swing,phase)
    local mid=x+12
    local side=d>4 and 1 or -1
    -- Bright iris and cheek glints stay visible at the field's 1:1 scale.
    if d==4 then
        draw(face,x+6,y+15,[[#nnn......nnn#
swnn......nnws
snEn......nEns
SwAE......EAwS
.Tr........rT.]])
    elseif d==3 or d==5 then
        draw(face,x+(d==3 and 11 or 2),y+15,[[#nnn....nnnn
swnn....nnws
snEn....nEns
SwAE....EAwS
.Tr......rT.]],d==5)
    elseif d==2 or d==6 then
        draw(face,x+(d==2 and 16 or 5),y+15,[[#nnn
.wnn
.wEn
.wAE
.Tr.]],d==6)
    end
    local profile=d==2 or d==6
    local back=d==0 or d==1 or d==7
    local offset=({0,8,11,10,7,10,11,8})[d+1]
    local crown=mid+side*offset
    local top=math.max(0,y-2)
    silk(tail,mid+side*7,math.min(31,y+24),side,phase,bend)
    local plait=back and brooch or tail
    braid(plait,mid,y+11,d,phase,bend)
    draw(plait,crown-8+side*2,top,plume,side==1)
    draw(plait,crown-4+side*(6+round(bend)),y+8+swing,ribbon,side==1)
    if not back then
        draw(face,mid+(profile and (side<0 and -8 or -15) or -11),y-1,lock,side==1)
        -- Slanted side lock and flyaway at the crown.
        draw(face,mid+side*(d==4 and 9 or 5)-2,y+11,[[..#cc#
.#cdc#
#bccb#
#bcca#
#abcb#
.abbc#
..#bc#
...#ba
....a#]],side<0)
        draw(face,mid+(side<0 and 0 or -10),top,[[....####...
..##ceecd#.
.#cec#..#d#
#cdca....##]],side==1)
    end
    if d==3 or d==5 then
        draw(face,mid+(d==3 and -1 or -16),y+3,[[.#deedc#.........
..#cddeedc##.....
...#ccddefee##...
....#bcccddeedc##
.....#bbcccddeec#
.......#abbcccca.
.........#aaaa#..]],side==1)
    end
    draw(brooch,crown-5,y+5,blossom,side==1)
    local hem=math.min(32,y+24)
    local shift=profile and -side*3 or 0
    local u=32+shift
    if back then
        draw(lace,21,hem-1,[[.#HHHHHHHHHHHHHHHHHH#.
#HJJJJJJJJJJJJJJJJJJH#
#JDDDJJJJJJJJJJJDDDJJ#
#JDDDDJJJJJJJJJDDDDJJ#
#JDDDHHJDDDDDJHHDDDJH#
#JDJHHHJDHHHDJHHHHDJH#
#JHHHJJHDHHHDHJHHHHJH#
#HHHJJHHJDHDJHHJJHHHH#
#HHJHHHHHDDDHHHHHJHHH#
#HHHHHHHHJJJHHHHHHHHH#
#ymHHHHHJHHHJHHHHHmyy#
.aayymmHHDHDHHmmyyaa.#
...##aaymHHHmyya##....
.......#ayyya#........
.........###..........]])
    else
        draw(lace,u-10,hem,[[..#JJDDDDDJJJJJJJ#..
.#JDlDDJiwwwwiiJJH#.
#HDlDDJHviwwwsHHHDJ#
#JDDDJHHHdymyHHHHHJ#
#DDJJHHH#tty##JHHHy#
#DJHHHH#tuya.#HHmy#.
#JHHHm#tuya..#mm#...
#HHmy#tuy#...###....
#myy#tuya...........
.###tuua............]],side==1)
        draw(lace,side<0 and 19 or 35,36+swing,[[..######..
.#tuuyuut#
#tuuutuut#
#ttttmytt#
#atttmtta#
.#atttta#.
..######..]],side==1)
    end
    draw(lace,u-9,hem-2,[[..#qvsswsssqqq#...
.#vsiwwiisssvvq#..
#qviwwwwwwiiisvq#.
.#qvsssiwwssvvq#..
..##qqvvssvvqq#...]],side==1)
    if not back then draw(lace,u-side*3-3,hem,[[..#yy#..
.#ymdy#.
.#yedy#.
..#my#..
...##...]],side==1) end
end
local function pose(d,p)
    local k=d*132+p+1
    local cel=hero.layers[4]:cel(k)
    local x,y=cel.position.x+2,cel.position.y+2
    local mid=x+12
    local phase=math.pi*2*(p<24 and p/24 or (p-24)/18)
    local bend=(p>=24 and p<42) and 1.15 or (p<24 and .56 or .1)
    local swing=(p<42 and round(math.sin(phase*2)) or 0)
    local body=base(k,moss)
    local face,lace,brooch,tail=Image(64,64),Image(64,64),Image(64,64),Image(64,64)
    draw(face,x,y,faces[1+math.min(d,8-d)],d>4)
    -- Pleats hang from the turning hip, clear of the arms on side views.
    local hip=32+round(math.sin(phase)*.9)
    local span=(d==2 or d==6) and 6 or 8
    local bottom=math.min(46,y+41)
    for j=0,6 do
        local w=span-2+floor(j*.52)
        for a=-w,w do
            local c=math.abs(a)==w and "#" or j==6 and "a" or j==5 and ((a+10)%4==0 and "i" or "y") or
                (a%5==1 and "H" or a%5==2 and "J" or a%5==3 and "D" or "J")
            lace:drawPixel(hip+a,bottom-6+j,palette[c])
        end
    end
    wren_detail(tail,face,lace,brooch,x,y,d,bend,swing,phase)
    local complete=Image(64,64)
    local layers={{rear,tail},{uniform,body},{fringe,lace},{portrait,face},{front,brooch}}
    for _,pair in ipairs(layers) do
        add(companion,pair[1],k,pair[2])
        complete:drawImage(pair[2],Point(0,0))
    end
    append(sheet,complete,p%22,(p//22)*8+d)
    if p==42 then append(idle,complete,d,0) end
end
app.transaction(function()
    for d=0,7 do
        for p=0,131 do
            local k=d*132+p+1
            if k>1 then companion:newEmptyFrame(k) end
            companion.frames[k].duration=hero.frames[k].duration
            pose(d,p)
        end
    end
    for _,tag in ipairs(hero.tags) do
        companion:newTag(tag.fromFrame.frameNumber,tag.toFrame.frameNumber).name=tag.name
    end
end)
sheet:saveAs(dir.."/wren.png")
idle:saveAs(dir.."/wren-idle.png")
companion:saveAs(dir.."/Wren.aseprite")
companion:close()
-- The chamber frame uses the same costume at rest, with the braid loose
-- against the stone and the lashes closed.
local sleeping=Image(64,46)
local atRest=Image(idle,Rectangle(192,0,64,64))
for y=0,59 do
    for x=5,55 do
        local c=atRest:getPixel(x,y)
        if y>=18 and y<=21 and x>=32 and x<=42 then
            if c==palette.n or c==palette.w or c==palette.o or c==palette.E or c==palette.A then c=(y==20 and palette.n or palette.S) end
        end
        local u=35-x+(y>28 and 15 or 17)
        if u>=0 and u<46 then sleeping:drawPixel(y+2,u,c) end
    end
end
sleeping:saveAs(dir.."/wren-prone.png")
idle:resize(1536,192)
idle:saveAs(dir.."/wren-preview.png")

-- Colour keys in order: coat, scarf, breeches, hair. The hats are authored
-- in portrait coordinates so a hat and brow always breathe together.
local looks={
 {"Maren","xGGgl","klgyi","jtsv","aajjbk","sprig",5},
 {"Poll","xjktm","abdem","xjkt","abccde","goggles",3},
 {"Sema","xjkqv","bmyii","jkqv","jkqvsi","spectacles",3},
 {"Serah","xxkqv","bcdem","xjkm","xkqqvs","crest",5},
 {"Bess","xabcU","utyyi","jjkt","abccdm","band",3},
 {"Orren","xjttu","Gglii","kjkt","jkqvsi","straw",5},
 {"Bram","xbtum","Gggli","jktv","btumyi","short",3},
 {"Witch","xjbkq","Gggll","jxkq","xjkqvs","witch",5},
 {"Miller","xjtuv","umtmi","jktv","abttum","straw",3},
 {"Assayer","xxGqv","kjqvi","xjjk","abjkqv","beard",5},
 {"Ferryman","xkGgl","kqyvi","xjkt","abtumv","band",5},
 {"Watchkeeper","xxkqv","Gglvi","xkqt","jktuqv","helm",3},
 {"Toren","xjGgl","xtmyi","jktv","abttuc","hood",3},
 {"Vane","xjkqv","kvmys","jkvs","jkqvsi","mantle",5},
 {"Sentry","xxkqv","abcdm","xkkq","abktuv","visor",4},
 {"Lookout","xjbtm","xkqvs","xjtk","xjkkqt","mask",3},
 {"Teamster","xjktu","qvssi","kjkt","aabccd","wrap",3},
 {"Captain","xjktu","abrrd","xjkk","axjjkq","pelt",3},
 {"Cook","xjktu","bmmyy","jktm","bjjkqv","band",3},
 {"Bowyer","xxGgl","Ggllg","jktm","aabcde","hood",5},
 {"East spear","xxkqv","abbcd","xxjk","ajkqqv","helm",3},
 {"East shield","xjttu","ccddm","xjkt","bbctuu","shield",5}
}
local accessories={
    kerchief=[[.....##########......
...##gglllggggg##....
..#lgliiggggggggg#...
.#lgilggggGGGGGggg#..
.#llggggGGGgglgGGG#..
#gggGGGgggliilllgGG#.
#GGgglliiyylggggggG#.
#ggllggggGGGG######..
#GGGG#######.........]],
    goggles=[[..##......####...##..
.#mm#....#yyyy#.#mm#.
#myym####miiiiymyvym#
#yviymmmmyivvvyymvvm#
#mvvymtttmvvvvmmmvvm#
.#mm######mmmmm##mm#.]],
    helm=[[.........####.........
.......##vvvq##.......
.....##vvsqqqqq##.....
....#svvkqvqqkqqq#....
...#svqkkqvqqkkkqq#...
..#vvqkkkqvqqkkjkqq#..
..#vqkkkqqvqkkkjkkq#..
.#qvqqqqqvvvqqqkkjkq#.
.#qkkkqqvvqqqqqqqqkq#.
#qqvvvsviysvvvqqqqqqk#
#qqqkkqkktqqqqkkkkkkk#
.####################.]],
    straw=[[........######..........
......##yiiyyy##........
.....#iyyyymmyym#.......
.....#yyymmyyymt#.......
....#bbGGggggGGbb#......
....#aaaGGGGGaaaa#......
..##ymmyyiiiiyyymm##....
.#yiyyymmyyymmyyymmm#...
#yymttyyyymmttmmmtttt#..
#mtuttmmmmtttuttuuutt#..
.####################...]],
    band=[[..#####..............
.#cdddd#######.......
#cdefeeddcddcc######.
#dccccccccccccddcccb#
#cbbaaaaaaaaaaaaabbb#
.##..........#######.]],
    witch=[[...............####....
...........####qqvk#...
.........##qqqkkqq#....
........#vqqkkk###.....
.......#qqqkkkj#.......
......#qvkkkkjk#.......
.....#qvkkjjjjjk#......
....#qvkkjjjkkkkk#.....
...#GGgggggliilgGG#....
...#GGGGGGGmyymGGG#....
..#qvqqqkkkkyykkqkk#...
##vqqqvvsvvvqqqqqqqk##.
#kkqvvqqqqqkkkjjjjkkk#.
.###kkkkkkkkkkkkk####..
....#############......]],
    hood=[[........#######........
.....###ggllggg##......
....#lgllgggggggg##....
...#gggggggGGGGGggg#...
..#ggGGggggGGGGGGGgg#..
.#ggGGGgglllllgggGGGg#.
.#gGGgliiyyyyyyillgGG#.
#gGGgiyymmmmmmmmyyigGG#
#GGgyyaaaaaaaaaaayygGG#
#Ggyya...........ayygG#
#Ggya.............aygG#
#Ggya.............aygG#
#Ggya.............aygG#
#Ggya.............aygG#
#Ggy...............ygG#
#Ggy...............ygG#]],
    beard=[[.kqqkkkkkkkkkq.
.kqvvqkqqqvqvk.
.#qvskkkksvvq#.
..#qvvvsqvvq#..
...#qqvsvvq#...
.....#qvvq#....
......#qq#.....
.......##......]],
    spectacles=[[.mmmmm..mmmmm.
m....tmmt....m
m....m..m....m
.mmmm....mmmm.]],
    mask=[[#xxkkqqqqqqqqqkkxx#
.#kkkkkkkkkkkkkkk#.
..#xjjjjkkkkkjjx#..
...#xxxxjjjjxxx#...
.....##xxxxxx#.....
.......######......]]
}
local folder=app.fs.filePath(app.params.hero).."/field"
-- Final-size accents in the same ink ramps as Kestrel. Draw the two feet
-- independently of the idle key so a breathing torso never slides the soles.
-- Sculpt the hairline in portrait coordinates so every view still follows
-- the moving head bone. These locks turn with the face, unlike costume props.
local function portrait_pass(im,d,c,id,n,lift)
    local turn=d==5
    local function stroke(x,y,lines)
        local w=#lines:match("[^\n]+")
        draw(im,20+(turn and 25-w-x or x),3+lift+y,lines,turn,c)
    end
    local style=({3,1,2,2,4,1,2,3,1,4,1,0,0,4,0,2,3,4,1,0,0,2,1,2,3,4,0,0})[id]
    if style==1 then
        stroke(-1,11,[[..#cccba.
.#cddcba.
.#ddccba.
#cdcbbaa.
#ccbbbab.
#cbabbaa.
#ababcba.
#abcddcb#
.#abcccb#
..#abba#.
...###...]])
    elseif style==2 then
        stroke(-3,2,[[......#...##.....
....##d###de##...
#..#ccdecdeefd##.
#c#ddefeeedddcbb.
.#cdedddccddcbb..
..#dccbcccccbb...
.##bbaccddcbba...
#cdccceddcba.....
.##dbbcccba......
...#baaaa........]])
        stroke(12,5,[[.ddeedc#.....
..cddeedc##..
...cccddeee##
....bacccddc#
......abcbba.
........aaa..]])
    elseif style==3 then
        stroke(-4,12,[[...#abcca.
..#bcdcca.
.#bcddcba.
.#cddcaba.
#ccdcabba.
#bccabcca.
#bcbaccba.
#bbaabcca.
#abbaabba.
.#abbaa#..
..#bcba#..
..#ccca#..
..#dccba#.
.#cdcba#..
#cbaa##...
#a##......]])
        stroke(4,17,[[.m.
.iy
.y.
.y.
iwi
.y.]])
    elseif style==4 then
        stroke(0,14,[[.bcdcca.
#cddcba.
#cdcca..
#ccba...
#bba....
#ab.....
.#......]])
        stroke(11,13,[[bbaaa...
..aba...]])
    end
    -- Different irises and lashes, a single catchlight, a short blink.
    local amber=id==7 or id==17 or id==6 or id==24
    c.O=amber and palette.m or (id%2==0 and palette.J or palette.k)
    c.R=amber and palette.y or (id%2==0 and palette.D or palette.u)
    local function eye(x,mirror)
        local lash=mirror and "nnnn" or "#nnn"
        if n==4 then
            stroke(x,15,[[SSSS
STSS
annn
STTT]])
        elseif mirror then
            stroke(x,15,lash.."\nnnws\nnOns\nSRwS")
        else
            stroke(x,15,lash.."\nswnn\nsnOn\nSwRS")
        end
    end
    if d==4 then eye(6,false) eye(16,true)
    else eye(11,false) eye(19,true) end
    -- Weathered faces. Keep the cheek and jaw planes readable below the hats.
    if id==2 or id==11 or id==12 or id==17 or id==19 or id==21 or id==22 or id==26 then
        stroke(10,19,[[.TTS.....T.
..UTTTSTTb.
..bUUUUUa#.
..#abbcba#.
...#abba#..
....####...]])
        stroke(10,13,[[aab.....aa.
..aa....b..]])
    elseif id==15 or id==28 then
        stroke(5,13,[[abbb........bbba
..aab......baa..]])
    elseif id==7 or id==24 then
        stroke(10,19,[[.rSUr...r.
..S..LLS..
....ppS...]])
    end
end

-- The far boot stands a little higher, the toe of the other turns out.
-- A heel stays at y=55 across every breathing pose.
local function grounded(body,wide,flip)
    for y=45,63 do for x=13,50 do body:drawPixel(x,y,0) end end
    local spread=wide and 2 or 0
    draw(body,flip and 31+spread or 21-spread,42,[[..#xkkkj#...
..#xqkkjx#..
..#kkqkjx#..
..#xkkkkx#..
..#xjjjjx#..
..#tumtm#...
..#uyutj#...
..#jtttj#...
..#jttutj#..
..#xjtuuut#.
..#xjjjttt#.
..#xxjjjxx#.
...#######..]],flip)
    draw(body,flip and 20-spread or 32+spread,43,[[..#xjkkkj#..
..#xkqvqx#..
..#xkqqkx#..
..#xjkkjx#..
..#tuummt#..
..#tmiyuj#..
...#tuutj#..
...#jtmtj#..
..#xjttut##.
..#jjtmuuut#
..#xjjttttt#
..#xxxxjjxx#
...########.]],flip)
end

local function outfits(draw, palette, faces, hats)
    local feet=grounded
    local function wardrobe(i,body,item,lift)
        if i>12 or i==8 then return end
        feet(body,i==2 or i==4 or i==10 or i==12,i==1 or i==4 or i==6 or i==10)
        -- Hem, apron or coat tails cover the waist. Keep a visible gap between boots.
        if i==2 or i==9 or i==10 then
            draw(item,19,28+lift,[[..####...........###...
.#uvvq#.........#qvv#..
#vssvvq#.......#vvvvq#.
#svvqkk#uuuuuuk#vvqkk#.
#vvqkk#ytummmtmy#qkkk#.
.#kjj#utuyyyyyttu#jj#..
.#tut#utuyyyymttu#tt#..
.#utu#ttummmmtttu#tu#..
.#jtt#ttutttttttu#tt#..
.#UUT#ttuuuuutttu#UU#..
.#TSL#ttttttttttu#ST#..
..#T#jyymtttttmyyj##...
...#tj###########jt#...
...#tuuuuumymuuuutu#...
...#tjtttttittttjjj#...
...#jtuuuttttttttjj#...
..#jtttttttttttttjkj#..
..#jttttttjtttttjjkj#..
..#jtttjtjjttjjjjjkj#..
..#ktjjjjjjjjjjjjjkk#..
...#################...]])
            if i==2 then
                draw(item,36,28+lift,[[......#####.
..####svvq#.
.#vvvvssvq#.
.#qqvvqqkk#.
..##kkjt##..
....#ut#....
...#ut#.....
..#ut#......
.#STL#......
.#UT#.......
..##........]])
            end
        elseif i==1 or i==3 or i==5 or i==6 or i==7 then
            local inks={}
            for key,value in pairs(palette) do inks[key]=value end
            local colors=({[1]="Ggl",[3]="HJv",[5]="bde",[6]="ktu",[7]="HJD"})[i]
            inks.A,inks.B,inks.C=palette[colors:sub(1,1)],palette[colors:sub(2,2)],palette[colors:sub(3,3)]
            draw(item,20,38,[[...#AAAtmmmyyttAAA#...
..#AAABtttyiyttBAAA#..
..#ABBBCAAtttAABCBA#..
..#ABBCBAAABBBAABBA#..
..#ABBCBBAABCBBAABA#..
.#ABBBCBBAABCBBAABAA#.
.#ABABCBAAABBCBAABAA#.
.#ABABCBAAABBCBAABAA#.
#AABABBAAABABCBAABAAA#
#AABABBAAABABBBAAABAA#
#AABABAAAABAABBAAABAA#
#AABAAAAAABAABBAAAAAA#
.#yyymmmmmmmmmmmmmyy#.
..#AAAAAAAAAAAAAAAA#..
...################...]],false,inks)
            if i==3 then
                draw(item,29,32+lift,[[...#########..
..#tssssssst#.
.#tuivvvvvity#
.#tuikkkksity#
.#tuivvvvvity#
.#tuikkkksity#
.#tuivvvvvity#
.#tuissssssmy#
..#uuttttyum#.
...#UUTS####..
....####......]])
            end
        else
            draw(item,20,38,[[...#kqvvqqkkkqqvk#....
..#xttyytttmyytttj#...
..#xxkqvqqkvqqvkkx#...
..#vqkkqvvqkkvvqqv#...
.#vsqqk#qvqk#qvqkvq#..
.#vqkqk#qqqk#qqkkqq#..
.#qqkkx#kkkk#kkxxkq#..
.#kqkx#xjtxj#kxx#xk#..
..###..####..##..##...]])
        end
        if i==3 then draw(item,27,18+lift,hats.spectacles) end
        if i==6 or i==9 then draw(item,i==6 and 20 or 29,22+lift,hats.beard,i==6) end
        if i==9 then
            draw(item,16,3+lift,[[.........#########.........
.......##ffiiiyyyu##.......
......#iiyyyymmyymmu#......
.....#yyyymmyyyyyymmu#.....
.....#yyyymmmyymmmmmu#.....
....#ttttttttttttttttt#....
..##ymmmmmmmmmmmmmmmmmy##..
.#iiiyyymmmmyyyyymmmmyyym#.
#yymmmmmuuuuuuuuuuuuumyyyy#
.##uttttttttttttttttttuu##.
...#####################...]])
        end
    end

    local function resident(i,n,cloth,head,item)
        local lift=({0,0,-1,-1,0,0})[n+1]
        local turn=i==2 or i==4 or i==5
        local hair=({"ajtumf","abctue","axjkkq","axjkqt","axjkqP","xjkkqv"})[i]
        local c={}
        for key,value in pairs(palette) do c[key]=value end
        for k=1,6 do c[("abcdef"):sub(k,k)]=palette[hair:sub(k,k)] end
        if i==2 or i==4 then c.U,c.T,c.S,c.L,c.I=palette.b,rgb('924437'),rgb('c16a45'),rgb('e59358'),rgb('f7ae6a') end
            draw(head,20,3+lift,faces[i==6 and 5 or 4],turn,c)
        portrait_pass(head,i==6 and 4 or (turn and 5 or 3),c,i+22,n,lift)
        feet(cloth,i==4 or i==6,turn)
        if i==1 or i==3 or i==5 then
            local textile=({[1]="jtuym",[3]="abPVr",[5]="xjkqP"})[i]
            local fabric={}
            for key,value in pairs(palette) do fabric[key]=value end
            for k=1,5 do fabric[tostring(k)]=palette[textile:sub(k,k)] end
            draw(cloth,19,38,[[....#222233335555222#....
...#22233311111113322#...
...#22333134443333322#...
...#23331134433313322#...
..#2233213443332133322#..
..#2333213433332123322#..
..#2332113433232113322#..
.#233321343332332133222#.
.#233211333322332123322#.
.#232211333322332212322#.
#23322133332122322123222#
#22211233321122322112222#
#55555555555555555555555#
.#222211122211222222222#.
..#####################..]],false,fabric)
        else
            draw(cloth,22,39,[[.##################.
#ttuuttuuttiyiuuttt#
#ttttttttttmymttttt#
.##################.
.#xxjjjkkkxxkkkkxx#.
.#xxjkkkx###xkjkkx#.
..#xkkkx#...#xkkkx#.
...#####.....#####..]])
        end
        -- These are separate drawings over the layered costume studies.
        if i==1 then
            draw(item,20,4+lift,[[.....#####.............
....#yiyym#####........
...#iiyyytmyyyy##......
..#yiyymttttmyiiy#.....
.#yiyymtyyiuutyiyu#....
#yiyymtyiiiiyutmmyy#...
#ymmmtyiyymmyyyutmym#..
#mmttymmyyyumumyyttm#..
#ttyymmtmtumtttutmmu#..
.#ttttttttt....tttt#...
..####.............#...]])
            for _,x in ipairs({19,39}) do
                draw(item,x,21+lift,[[.###..
#uut#.
#ymt#.
#myyt#
.#umt#
#ymt#.
#myyt#
.#umt#
#ymt#.
#myyt#
.#ut#.
.#Gr#.
.#rr#.
.#ym#.
.#mt#.
..##..]],x==39)
            end
            draw(item,24,26+lift,[[.###..........###.
#glg##......##ggl#
#glllg######ggllg#
#GglgllgiigllgggG#
.#GggGGmyymGGggG#.
..#GGGGGyyGGGGG#..
...#####mm#####...]])
            draw(item,32,35+lift,[[.....#tm#.
....#uut#.
...#uyyu#.
..#uiiyyu#
.#uyyymmu#
.#ummmmut#
.#utmttut#
..#ttttt#.
...#####..]])
        elseif i==2 then
            draw(item,21,4+lift,[[..#....###......#...
.#t####ett##..##u#..
#uumtuuuuutt##tut#..
.#uyuuuutttuuttuu#..
..#yuuuttttuuutttt#.
.#uttuttccttcttctt#.
#tcccttctccttcctt#..
.#cccttcbctcbbcc#...
..#bbb#..#b#..##....]])
            draw(item,21,27+lift,[[..#qv#........#vv#..
.#vssq#......#vssv#.
#vvqk#u######u#kvvq#
#qk##myHHHHHHym##kq#
#HH#myHJDDDDJHym#HH#
#HJ#myHJDDJJJHym#JH#
#JD#yyHJJJJJJHyy#DH#
#HH#yyHHHHHHHHyy#HH#
#TS#tuuuuymuuuut#ST#
.##.######i#####.##.]])
            draw(item,36,32+lift,[[..######..
.#tmyyym#.
#ym#..#ym#
#yt#..#ym#
#yt#..#ym#
#mu#..#ym#
#my####my#
.#ymmmmy#.
..#tyyt#..
...####...]])
        elseif i==3 then
            draw(item,17,0+lift,[[....######.....
..##qvvqqk##...
.#kvvqqkkkkk#..
#jqqqkkjkkjjj#.
#kqqkkjkjjjjj#.
#kqkkkjjjjjjj#.
#jkkkjjjjjjj#..
.#jjjjjtttyymm#
..#jttymyiiymy#
...#yymmmmmm##.
....########...]])
            draw(item,22,19+lift,[[#...#
y...y
m...m
y...y
i...i
m...m]])
            draw(item,21,27+lift,[[...##...........##..
..#PV##.......##VP#.
.#PVVPP##...##PPVVP#
#PPPPbPPP###PPPbPPP#
#PPbb#bPPiyiPPb#bbP#
#Pbb#..#myiym#..#bb#
#bb#....#ymy#....#b#
#UU#.....###.....#U#]])
            draw(item,33,31+lift,[[.#########.
#svvssvvsq#
#swsvvssvq#
#swsqvssvq#
#swsvvssvq#
#svsqvssvq#
#svsvvssvq#
#vvvvvvvqq#
#vssssssvq#
.#STLSSST#.
..#######..]])
        elseif i==4 then
            draw(item,19,3+lift,[[.......###########......
.....##JJDDDDDDDJJ##....
...##JDJJJJJDDDJDJJJ#...
..#JJJHJDJJJDJHJHHJJH#..
.#JDJHHJJJJJJJJJJHHJH#..
.#JJHJHJHHJHHJHHJHHHHH#.
#HHHHHHHHHHHHHHHHHHHHH#.
#JJJDDJDDJDDJDDJDDJDJJH#
#DDJJDJDJDJDJDJDJJJJJJH#
#JJHJJHJJHJJHJJHJJHJHHH#
.######################.]])
            draw(item,22,22+lift,[[.kj#......#j#.
.jkj##..##kk#.
.#jkqjttjkkj#.
.#jkkjkkkjjk#.
..#jjqjjjkj#..
...#jjkkjj#...
....##jj##....
......##......]])
            draw(item,21,30+lift,[[#qq#...#t#....#qq#..
#svq#...#mu#.#qvsv#.
#vvk#....#yu#.#qvv#.
#qqk#.....#yu##kqq#.
#kk#.......#yu##kk#.
#TS#........#ym#ST#.
.#U#.........#tm##..]])
        elseif i==5 then
            c.g,c.l,c.G,c.y,c.i,c.m=palette.P,palette.V,palette.j,palette.e,palette.y,palette.b
            draw(item,20,1+lift,hats.hood,true,c)
            draw(item,19,26+lift,[[####.............###...
#er##..........##rre##.
#derc###.....##rdeercc#
.#ccderr#####rdeedccc#.
..#ccderrreeeedccccc#..
...#bcccddddccccbbb#...
...#dbbbbccccbbb##.....
..#er#...#######.......
.#er#..................
#er#...................
###....................]])
            draw(item,33,36+lift,[[.#######.
#PPPPPPP#
#PDPPPDP#
#PDDPDDP#
#PPDDDPP#
#PPPJJPP#
.#######.]])
        else
            draw(item,17,2+lift,[[.........##########..........
.......##sssvvvqqqq##........
.....##vssvvvqqqqqkkq##......
....#qsvvsvqqqqqqqkkkqk#.....
...#qsvvvsvvqqqqqqqkkkqk#....
...#vsvvvsvqqqqqqqqkkkqk#....
..#qsvvvvsvqqqqqqqqkkkqkk#...
..#qvvvvvsvqqqqqqqkkkqqkk#...
..#kkkkyyiyymmmmmmmyyykkk#...
.#vsvvqqqqmmiyymmmqqqqvvvq#..
#sssvvvvqqqqqqqqqqqqqvvvqqk#.
#vvvqqqqqqqqqqqqqqqqqqqqkkk#.
.##kkkkkkkkkkkkkkkkkkkkkk##..
...######################....]])
            draw(item,20,26+lift,[[..####...........####...
.#svvq##.......##qvsv#..
#svvvqkk#######kkqvvsq#.
#vvqqkkHJDDDHHHHHkqvvq#.
#qqkkkHHJDDJJJHHHkkqqk#.
#kkkx#JHJyyyyyJJH#xkkk#.
.#qq#HHHmmyiymmHHH#qq#..
.#vq#HHHHHymyHHHHH#vq#..]])
            draw(item,32,31+lift,[[.##########.
#utttttttju#
#usssssssju#
#uskkksvsju#
#usssssssju#
#uskkkkssju#
#ussssvssju#
#uskkkkvsju#
#usssssssju#
#uyyyyyyyju#
.#tttttttt#.
..########..]])
        end
    end
    return wardrobe,resident
end
local tailor,finish=outfits(draw,palette,faces,accessories)
local cast=Sprite(64,64,ColorMode.RGB)
local costume=cast.layers[1]
costume.name="Field clothes"
local head=makeLayer(cast,"Faces")
local gear=makeLayer(cast,"Work clothes and tools")
local actors=Image(6*64,#looks*64)
local line=Image(8*64,4*64)
-- Dramatic silhouettes for the six field portraits: Maren's coils,
-- Serah's swept crest, the captain's pelt and the two hired hands.
local function details(i,face,item,lift)
    if i==1 then
        for _,x in ipairs({18,35}) do
            draw(face,x,2+lift,[[...######...
..#kjjaaa#..
.#jkaajkjaa#
#jja##ajjja#
#k#aaajkja##
#jajkaaabb##
#ajjjaaabja#
.##aaaaaa##.
...######...]],x==18)
        end
        draw(item,18,5+lift,[[.......#############.......
.....##gllggGGggllll##.....
....#lllggGGglllgGgggl#....
...#lggGGglllgGgggGGlgG#...
..#ggGGglllgGggGGGglllG#...
..#GGglllgGGggGGglgggGG#...
.#GgllggGGggGGggGGaaGGG#...
.#gggGGggGGGaa##..aa.#G#...
.#GGGGGGaaa#..........#....
..####aa...................]])
        draw(item,33,8+lift,[[......V..VP..
...VV.P.VV...
...PPgVVP.VP.
.VP..VgPgVP..
..VP.gPgP....
...gVglg..lg.
....PgGgglg..
.....gGgg....
....lgG......]])
        draw(item,36,21+lift,[[.ym.
y..m
i..m
.ym.]])
        draw(item,19,27,[[....siiwiiisss....
..gllggvsiisvggg..
.gllggGGvssvgllgg.
glggGGlggvvgGGgllg
ggGGlgGggvgGGgGggG
GGllgGggvsgGglgGGG
gllgGGgvswGGgGlgGG
llgGggsvwwsgGGGlgG
ggGGGvswwwsvGGGGlg
GGGGvswwwwssvGGGGg]])
    elseif i==4 then
        draw(item,18,1+lift,[[..........##..............
......##.#sq##...##.......
...###vs#sssvv###sq#......
..#vssssvssvvqssssv##.....
.#ssvviissvvqqvsssvsq###..
.#svvsssvvqqqvssvvvqqvsq#.
#vqvsssvvqqvvssvqqqvvqqk#.
#qvssvvqkvvsssqqqvqqqkk#..
#vsvvqqvssssvvqvssvqkkq##.
#vvqqvsssvvvqqvsvqqkkqvvq#
#qqvvssvvqqkkqvvvqqkqvvq#.
#vqssvvqqkkkkqqqqkkqvvqk#.
#qvvqk##..##kkqqkkqvvqk#..
#qqk#........#kkqqvvqkk#..
.qk#..........#kqqvqkk#...
.#............#kqvqqk#....]])
        draw(item,17,26,[[....#rddrrbbabbbbbrddc#..
...#brreerrrbbrrrreddrb#.
..#bcrrreddddrrrrrdrrrb#.
.#rrrbbcrrrrrrrrcbbbrcb#.
#rbb#svvbbcrrrcbbbsqq#bb#
#ba#ssvqqkbbbbbbqvsvvq#b#
#a#svvqkkqvvvvqkvsvvqqk#a
.#vvqkkyykkkkkkyvvqkkky#.
.#qqkyymqvvqqqqkyyyyyym#.
..#yymkqvvsvvvqqkkkkkk#..]])
        draw(item,36,34,[[#bbcrr#
.#brrb#
.#brdc#
..#brr#
...#bb#
....#b#]])
    elseif i==16 then
        draw(item,17,1+lift,[[...........#######.......
........###qqkkkkk##.....
......##qqkkkxxkkkkq##...
....##qqkkkxxxxxxkkktt#..
...#qqqkuuukxxxxxxktuyt#.
..#qqkkxxtkxxxxxxktut#...
.#qkkkuuukxxxxxxktu#.....
.#kkkxxtkxxxxxxktu#......
#kkkxxxxxxxxxxktu#.......
#qkkxxxxxxxxxktu#........
#kkxxxxxxxxktut#.........
#kxxxxxxxxktu#...........
#xxxxxxxxktu#............
#xxxxxxktut#.............
#xxxxxktut#..............
#xxxxktut#...............
#xxkktt#.................
#xkktt#..................
#kktt#...................
#ktt#....................
#tt#.....................
#t##.....................
###......................]])
        draw(item,14,19,[[.isi..is..
#sqs.#vv#.
.iki..q#..
..t...t...
..t..t....
...t.t....
...tt.....
..#kttk#..
..#jkkj#..
..#jttj#..
..#jttj#..
..#jttj#..
..#jttj#..
...####...]])
    elseif i==17 then
        draw(item,18,3+lift,[[.........##########......
......###yyyyyymmmm##....
....##yizzzyyyymmmmym#...
...#yizyymmmmyyyyyymmm#..
..#yyymmmmyyyyyymmtttmm#.
.#yymmmyyyyyymmttmmmmmm#.
#yymmyyyyyymttmmmmmmttt#.
#ymyyyyymmtmmmmmttttta#..
#myyyymmmmmmttttaabb#....
#ymmmmmttttaabbbb#.......
#mmtttaaabbbba#..........
##mm#aaab#...............
.#yy##...................
#yyym#...................
#mmtyy#..................
#mt#tmm#.................
.#..###..................]])
        draw(item,32,22+lift,[[.ba..#####.
.#aabbbba#.
.#abaSSSa#.
..#abbaaa#.
...#aaa##..
....###....]])
    elseif i==18 then
        draw(item,13,1+lift,[[..............##.......##.........
.........##..#kk#######kq#........
........#q###kjjxxjjkkqqk##.......
........#kkjkxxxxjjkkkqkkjk##.....
......###jxjjjjjxxjkkkqjjjjjk#....
....##kjjjkkkkjxxxjkkqjxxjjjj#....
.....#kkkkjjjjxxxjkkkqjxxjjja#....
.....#jjjjjxxjjjjkkkjajxjxxaa#....
...##kjxxxxjjkkjjkkaajxxjaaa#.....
..#kkxxjjkkkkjjjjaaajxxaa##a#.....
##kjjkkkkjjjjaaaaaaaxxa#...##.....
.#kkkkjjjaaaa######.aaa#..........
..##jjxxjjjjja#.....#aa#..........
...#xxxkkkkja#.......#a#..........
....#kjjjjaa#.........#...........]])
        draw(item,28,21+lift,[[#jj#.....ajjjjja.
#xjk#aajjjjjjjjj#
.#xjkjjjjaaaUUUa#
..#jjjjjaUTTTSUT#
...#jjjjjaaaajka#
...#xjjjkjjjkqqk#
....#xxjkkkqqvvk#
.....##xjjkkqvq#.
.......###jjkq#..
..........####...]])
        draw(item,14,24,[[....##..##.................#......
...#si##vv#.............##.iq#....
..#siisvsiv##.........##isviis#...
.#svsviwvsiiv#.......#vsivisvsq#..
#svsvvwsvvsssvq#...##vssvvssvsvq#.
#vqvvqsvvqqvsvvq###qsvvqqvqvqsvq#.
.#qvqvqvvvyqqvvqqkqqqvqqqqvqvqq#..
.#bqqqqqqyyyqqqqkkkqqkrrbbrrbbb#..
#brbbrbbyymyyrbrrrrrrrrrrrbbbbb#..
#bcrrrbyymezmybbrrrrrrrbbbrbbbc#..
#brrdrrbyymyyrbbbbbbbbbbrrrdrrb#..
#brdrrbrbyyybrrrbrrrrrrrbbcrrrb#..
#brcrbrbbrbybrrrrrrrrrrbbrbcrrb#..
#brcbbbbaabbbtttmmmmttbbbrbbbrb#..
#brbrbaa#aabtumtumtumtu#abbbrbb#..
#rbbrba#...#utmutmutmut#..#brbb#..
#rbrrba#...#tumtumtumtu#..#brbb#..
#bbrrba#...#mtumtumtumt#..#brbb#..
#abcrba#...############...#brbb#..
#abrrba#..................#bcb#...
#brrbba...................#bb#....
#brbaa#....................##.....
#bbaa#............................
##..#.............................]])
    end
end
-- Four non-speaking camp workers. Eight-way travel stays on the main
-- character sheets. These loops have six held poses for the field clock.
local function camp_work(role,im,n,lift)
    if role=="Cook" then
        -- Apron, spoon and a tasting bowl.
        draw(im,25,27,[[#si#.....#si#
#vw######vwi#
#vswwwwwsivq#
.qsiisissvv#
.qsisssssvv#
#vssssssssqv#
#vsssssivsvq#
#vssssisvsvq#
#qvssissvsvq#
#qvssissssvq#
#qvsisssssvq#
#qvvssissvvq#
#qvvsssssvvq#
.##########.]])
        local h=({0,2,4,3,1,0})[n+1]
        draw(im,38,26-h,[[......#uu#
.....#uuut
.....#utt#
....#ut##
...#ut#
..#ut#
.#ut#
#ut#]])
        draw(im,35,31,[[.#..ss..#..
..#siiis#..
#qvsvvvsvq#
#kqqqqqqqk#
.#kqvvvqk#.
..#kkkkk#..
...#####...]])
        draw(im,23,25+lift,accessories.beard)
    elseif role=="Bowyer" then
        local tuck=({0,1,2,2,1,0})[n+1]
        -- Keep the recurved limbs and string readable at native scale.
        draw(im,13,17+tuck,[[.......##.
......#tu#
.....#ut#q
....#ut#.q
...#ut#..q
..#ut#...q
..#ut#...q
.#ut#....q
.#ut#....q
.#ut#....q
#mu#.....q
#uu#.....q
#tt#.....q
#wv#.....q
#vv#.....q
#qq#.....q
#tt#.....q
#uu#.....q
#mu#.....q
.#ut#....q
.#ut#....q
.#ut#....q
..#ut#...q
..#ut#...q
...#ut#..q
....#ut#.q
.....#ut#q
......#tu#
.......##.]])
        draw(im,15,32+tuck,"#SSSTttttt#\n#TTTumtttj#\n.#########.")
        draw(im,40,18,[[..s..s.
..qq.vv
..qt.qt
...t..t
...ut.t
...utt.
..#tut#
.#umtt#
.#jukk#
.#jukj#
.#jukj#
.#jukj#
.#jukj#
.#jkkj#
..####.]])
    elseif role=="East shield" then
        draw(im,17,27+lift,[[.....#######.....
...##vvvvvvq##...
..#vkjjjjjjjkq#..
.#vktuuutuuttkq#.
.#qktuuututttkq#.
#vqtuttqqqttttkq#
#vqtuqvswvqtttkq#
#vqtqvsivvqqttkq#
#vqtqsvvvqqkttkq#
#qqtuqvvqqktttkq#
#qktttqkkkttttkq#
.#qktttttttttkq#.
.#qqkjttttttkkq#.
..#qqkkkkkkkkq#..
...##qqqqqqq##...
.....#######.....]])
        draw(im,21,7+lift,accessories.band,true)
    end
end
local function person(i,n)
    local a=looks[i]
    local d=a[7]
    local kind=a[6]
    local k=(i-1)*6+n+1
    local lift=({0,0,-1,-1,0,0})[n+1]
    local body=base(d*132+43,ramp(a[2],a[3],a[4]))
    local face,item=Image(64,64),Image(64,64)
    local c={}
    for code,value in pairs(palette) do c[code]=value end
    for j=1,6 do c[("abcdef"):sub(j,j)]=palette[a[5]:sub(j,j)] end
    if i==1 or i==2 or i==5 or i==10 or i==12 or i==17 or i==21 then
        c.U,c.T,c.S,c.L,c.I=palette.b,rgb('924437'),rgb('c16a45'),rgb('e59358'),rgb('f7ae6a')
    end
    if i==18 then c.U,c.T,c.S,c.L,c.I=palette.t,palette.U,palette.T,palette.S,palette.L end
    local h=faces[d==4 and 5 or 4]
    draw(face,20,3+lift,h,d==5,c)
    portrait_pass(face,d,c,i,n,lift)
    if i>12 or i==8 then grounded(body,i==15 or i>=18,d==5) end
    local hat=kind=="visor" and "helm" or kind
    if accessories[hat] then
        local y=({helm=1,witch=0,band=8,kerchief=3,hood=1,beard=22,straw=0,spectacles=19,goggles=8,mask=22})[hat]
        local x=({spectacles=28,goggles=24,beard=21,mask=25})[hat] or 21
        draw(item,x,y+lift,accessories[hat],d==5)
    end
    if kind=="mantle" then
        draw(item,22,22+lift,accessories.beard)
        draw(item,22,29,[[.iy#.........#yi.
..iy#.......#yi..
...iy#.....#yi...
....iy#...#yi....
.....iy#.#yi.....
......iygyi......
.......igi.......
........i........]])
    elseif kind=="visor" then
        draw(item,23,21+lift,[[#vvvvvvqqqqqqqqqk#
.#kqkqkqkqkqkqkk#.
..#kqkqkqkqkqkk#..
...##qqqqqqkk##...
.....########.....]])
    elseif kind=="goggles" then
        draw(item,27,31,[[.##.....##.
.utm...mtu.
.tmuuuuumt.
.#ttttttt#.
.#tuuuuut#.
.#utttttu#.
.#ttttttt#.
.#utttttu#.
.#ttttttt#.
.#ummmmmm#.
.#########.]])
    elseif i==1 or i==7 or i==8 or i==10 then
        draw(item,39,31+lift,[[...##.
..#ii#
.#iyg#
#glgG#
.#gyi#
..#g#.
.#gt#.
.#tt#.]],d==5)
    end
    if kind=="helm" or kind=="visor" then
        draw(item,16,19+lift,"..#..\n.#s#.\n.#v#.\n.#q#.\n"..string.rep(".#t#.\n",32).."..#..")
    end
    -- Reading glasses, records, work tools and uniform crests distinguish
    -- the residents even when the camera can see several of them together.
    if i==3 or i==7 then
        draw(item,34,32+lift,[[..########.
.#uiiiisiy#
.#uwwvvwiy#
.#uwkqqwiy#
.#uwwwwwiy#
.#uwqqkwiy#
.#uwwwwwiy#
.#uiiiisiy#
..#ttttty#.
...######..]])
    elseif i==15 then
        draw(item,31,0+lift,[[....#######...
...#eeedddc##.
..#edbbccdddc#
.#dd#..#bcddc#
.#ca#...#accc#
.###.....##ab#
...........##.]])
        draw(item,20,28,[[..###....
.#svvqq#.
#svvvqqk#
#vvqqqkk#
#yymmmmm#
.#kkkkk#.
..#####..]])
    elseif i==5 or i==11 then
        draw(item,34,33,[[..#####....
.#iymyym#..
#yt#..#um#.
#mu.#m#yt#.
#tt.#y#ym#.
.ymuuiymt#.
.#myyymt#..
..#tt###...
...##......]])
    elseif i==8 or i==14 then
        draw(item,12,12+lift,"...#...\n..#g#..\n.#gig#.\n#ylily#\n.#gig#.\n..#y#..\n.uyym#.\n..#u#..\n"..string.rep("..#t#..\n",36))
        draw(item,24,38,[[.#kkqqqqqqkkk#..
.#kkqvkkqvkkk#..
.#kkqvkkqvkkk#..
.#kkqvkkqvkkk#..
#kkkqvkkqvkkkk#.
#kkqvkkkqvkkkk#.
#kkqvkkkqvkkkk#.
#kqvkkkkkqvkkk#.
#qvkkkkkkkqvkk#.
#yymmmmmmmmmyy#.
.#############..]])
    end
    details(i,face,item,lift)
    tailor(i,body,item,lift)
    camp_work(a[1],item,n,lift)
    if k>1 then cast:newEmptyFrame(k) end
    cast.frames[k].duration=n==4 and .1 or .38
    add(cast,costume,k,body)
    add(cast,head,k,face)
    add(cast,gear,k,item)
    body:drawImage(face,Point(0,0))
    body:drawImage(item,Point(0,0))
    append(actors,body,n,i-1)
    if n==0 then append(line,body,(i-1)%8,(i-1)//8) end
end
app.transaction(function()
    for i=1,#looks do
        for n=0,5 do person(i,n) end
    end
    for i,a in ipairs(looks) do
        cast:newTag(1+(i-1)*6,i*6).name=a[1]
    end
end)
cast:saveAs(dir.."/Cast.aseprite")
actors:saveAs(dir.."/people.png")
cast:close()

-- Work over the four-layer costume drawings at the same scale as the rig.
-- Use the first cell as the body anchor, so the boots stay planted.
local studies=app.open(app.fs.joinPath(folder,"residents","villagers-paint.aseprite"))
local source=Image(studies.spec)
source:drawSprite(studies,1)
studies:close()
local localCast=Sprite(64,64,ColorMode.RGB)
local costumeBase=localCast.layers[1]
costumeBase.name="Tailoring"
local portraits=makeLayer(localCast,"Faces and hair")
local objects=makeLayer(localCast,"Tools and headwear")
local locals=Image(384,384)
local names={"Nell","Tavi","Ada","Ivo","Rue","Garran"}
app.transaction(function()
    for i,name in ipairs(names) do
        for n=0,5 do
            local k=(i-1)*6+n+1
            if k>1 then localCast:newEmptyFrame(k) end
            local cloth,head,item=Image(64,64),Image(64,64),Image(64,64)
            local lift=({0,0,-1,-1,0,0})[n+1]
            -- A one-pixel cool contour separates dyed cloth from sunlit grass.
            for y=25,44 do for x=20,44 do
                local ink=source:getPixel(x,(i-1)*64+y)
                if app.pixelColor.rgbaA(ink)>0 then
                    local v=y+(y<37 and lift or 0)
                    for _,q in ipairs({{-1,0},{0,1},{1,0},{0,-1}}) do
                        local u,w=x+q[1],v+q[2]
                        if cloth:getPixel(u,w)==0 then cloth:drawPixel(u,w,palette.x) end
                    end
                    local function channel(color) return math.min(255,math.max(0,math.floor(color*1.28-26))) end
                    cloth:drawPixel(x,v,app.pixelColor.rgba(channel(app.pixelColor.rgbaR(ink)),
                        channel(app.pixelColor.rgbaG(ink)),channel(app.pixelColor.rgbaB(ink)),255))
                end
            end end
            finish(i,n,cloth,head,item)
            -- A dropped shoulder and the return of a sleeve precede each breath.
            local sleeve=({0,-1,-1,0,1,1})[n+1]
            draw(item,21,33+sleeve,[[.###.
#kqk#
#yyu#
#ttj#
#USL#
#UTS#
.###.]])
            localCast.frames[k].duration=n==4 and .1 or .38
            add(localCast,costumeBase,k,cloth)
            add(localCast,portraits,k,head)
            add(localCast,objects,k,item)
            cloth:drawImage(head,Point(0,0))
            cloth:drawImage(item,Point(0,0))
            append(locals,cloth,n,i-1)
            if n==0 then append(line,cloth,i-1,3) end
        end
        localCast:newTag((i-1)*6+1,i*6).name=name
    end
end)
localCast:saveAs(dir.."/Neighbors.aseprite")
localCast:close()
locals:saveAs(dir.."/villagers.png")
line:resize(1536,768)
line:saveAs(dir.."/line.png")
hero:close()
