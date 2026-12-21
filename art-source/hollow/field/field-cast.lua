-- Aseprite field costume pass. Reuse the finished rig's registration, boots,
-- shoulder turns and gait. Each character has an independent portrait layer.
local dir = assert(app.params.dir)
local hero = app.open(assert(app.params.hero))
local function rgb(s)
    return app.pixelColor.rgba(tonumber(s:sub(1,2),16),tonumber(s:sub(3,4),16),tonumber(s:sub(5,6),16),255)
end
local shades = {
    ['#']='1c132b',a='391c32',b='622438',c='9c392c',d='cb5429',e='f38738',f='ffc36c',
    G='185245',g='39965e',l='84dc86',y='ffca51',i='fff4bd',m='d88435',
    x='252039',U='a74b3e',T='d57c51',S='f4a663',L='ffcf89',I='ffe4ae',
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
[[..........#####..........
.......###cdedd##........
......#cdefefeedc##......
.....#cdeecdddeeddc#.....
....#cdedcccdcdccddc#....
...#cdeccddedcddccdcd#...
..#cdccdeefedccdeddcdc#..
..#cccdeedddcdeefeedcc#..
.#bccdeedccdeeddccdddcc#.
.#bcddccbcdddcbbccdddcc#.
.#bccdcbcdecbbcccdcccca#.
.#cbccccdccbbcccdccbbba#.
.#abcbbcbbaccddcbUbbab#..
.#abbbbabbbcccbUTSUcbT#..
.#ababbabbcbbUTSLLSTSS#..
.#abaaUTbbbaUpppLSSppS#..
.#aabSTLabbaTwnnLLSnnS#..
.#aabUTTabbUTwonLLSoon#..
..#abUUUbaaUTwwSLLSSwT#..
..#abbaUbaaTTrSSSISrS#...
..#aabbabaaUTSSSSSLS#....
...#abbabab#UTSSrpS#.....
....#aaaaa##aUTSLLT#.....
.....##aa#..##UTTT#......
.......##.....####.......]],
[[.........######..........
......###ddeeec##........
.....#cdeeffeeddc##......
....#cdeeddddeedccc#.....
...#cdeedcccdccdedcc#....
..#cdddcdeedcddcddcdc#...
..#ddccdeefedcedccddc#...
.#cdccdeeddcdeefedccdc#..
.#ccdeddccdeeeddccdecc#..
.#cddccbcdddcbbccddccc#..
.#bcccbcdccbbcccdccbbb#..
.#cbccdecbbccdcbcccbba#..
.#abbbdcbbcccbTbbccaba#..
.#abbccbcccbUTSTUbbaba#..
.#ababbcbUTSLLSSSTbbab#..
.#abaUTpppSLSSpppSUbaa#..
.#aSTUTwnnSLSSnnwSUUTa#..
.#aUTUTwonSLSSnowSTSUa#..
.#aaUUTSwwSLLSwwSSTUaa#..
.#abaUTrSSSLISSrSTUaba#..
..#abaUTSSSSSSSSTUaba#...
..#aba#UTSSppSSTU#aba#...
...#aa##UTSLLSTU##aa#....
....#a#.##UTTTU#.#a#.....
.....#....#####...#......]]
}
local blossom=[[...#g#....
..#lg#..#.
.#ii#.#lg#
#iwi##gg#.
.#iywli#..
#wwymwi#..
.#iwi##g#.
..#i#.#l#.
...#...#..]]
local function recolor(im,map)
    for p in im:pixels() do
        local c=map[p()]
        if c then p(c) end
    end
end
local function ramp(coat,scarf,pants)
    local map={}
    for i,c in ipairs({"20203b","164256","216378","3f9799","68c4b3","7c1d33","c62e29","f15825","ff8f37","ed5225","70424b","b78b76","ebd8ad","fff3ce"}) do
        local dest=(coat..scarf..pants):sub(i,i)
        map[rgb(c)]=assert(palette[dest])
    end
    return map
end
local moss=ramp("xGGgl","Gglil","jktm")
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
local uniform=makeLayer(companion,"Moss cape and boots")
local fringe=makeLayer(companion,"Embroidered overskirt")
local portrait=makeLayer(companion,"Wren")
local front=makeLayer(companion,"Braid and apple blossom")
local sheet=Image(22*64,48*64)
local idle=Image(8*64,64)
local floor=math.floor
local function round(x) return floor(x+.5) end
local function braid(im,x,y,d,phase,bend)
    local dx=({-1,-1,-1,-1,1,1,1,1})[d+1]
    local side=({0,5,8,8,7,8,8,5})[d+1]
    local start=x+side*dx
    local knots={{0,"aabccbbaa"},{1,"#bcddcca#"},{2,"#bcdccba#"},{3,"#bbcddba#"},{4,".#abbba#."}}
    for j=4,0,-1 do
        local drift=round(math.sin(phase-.63*j)*(.5+j*.46))
        local u=start+drift+round(dx*j*(.41+bend))
        local v=y+j*3-round(bend*j*.63)
        if j==4 then
            draw(im,u-3,v+2,[[.##ya#.
#aGlgG#
.#aca#.
.#bcd#.
#bcdca#
#abca#.
.###...]],dx<0)
        end
        for _,row in ipairs(knots) do draw(im,u-4,v+row[1],row[2],j%2==1) end
    end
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
    local side=({-1,-1,-1,-1,-1,1,1,1})[d+1]
    braid((d==0 or d==1 or d==7) and brooch or tail,mid,y+15,d,phase,bend)
    draw(brooch,mid+side*8-5,y+7+swing,blossom,side==1)
    -- Pleats hang from the turning hip, clear of the arms on side views.
    local hip=32+round(math.sin(phase)*.9)
    local span=(d==2 or d==6) and 6 or 8
    local bottom=math.min(46,y+41)
    for j=0,6 do
        local w=span-2+floor(j*.52)
        for a=-w,w do
            local c=math.abs(a)==w and "#" or j==6 and "a" or j==5 and ((a+10)%4==0 and "i" or "y") or
                (a%5==1 and "G" or a%5==2 and "g" or a%5==3 and "l" or "g")
            lace:drawPixel(hip+a,bottom-6+j,palette[c])
        end
    end
    if d==3 or d==4 or d==5 then
        draw(lace,mid+(d==3 and 2 or d==5 and -6 or -2),y+25,[[.mm..
myim.
.yym.
..m..]])
    end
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
local sleeping=Image(64,36)
local atRest=Image(idle,Rectangle(192,0,64,64))
for y=2,57 do
    for x=13,49 do
        local c=atRest:getPixel(x,y)
        if y>=18 and y<=21 and x>=32 and x<=42 then
            if c==palette.n or c==palette.w or c==palette.o then c=(y==20 and palette.n or palette.S) end
        end
        local u=35-x+(y>28 and 16 or 18)
        if u>=0 and u<36 then sleeping:drawPixel(y+2,u,c) end
    end
end
sleeping:saveAs(dir.."/wren-prone.png")

-- Colour keys in order: coat, scarf, breeches, hair. The hats are authored
-- in portrait coordinates so a hat and brow always breathe together.
local looks={
 {"Maren","xGGgl","klgyi","jtsv","abtuys","kerchief",5},
 {"Poll","xjktm","abdem","xjkt","abccde","goggles",3},
 {"Sema","xjkqv","bmyii","jkqv","jkqvsi","spectacles",3},
 {"Serah","xxkqv","bcdem","xjkm","abcdee","helm",5},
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
 {"Teamster","xjGtq","bbcdm","jktm","bttumv","hood",5}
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
local cast=Sprite(64,64,ColorMode.RGB)
local costume=cast.layers[1]
costume.name="Field clothes"
local head=makeLayer(cast,"Faces")
local gear=makeLayer(cast,"Work clothes and tools")
local actors=Image(6*64,#looks*64)
local line=Image(9*64,128)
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
    if i==2 or i==5 or i==10 or i==12 or i==17 then
        c.U,c.T,c.S,c.L,c.I=palette.b,palette.t,palette.U,palette.T,palette.S
    end
    if n==4 then c.w,c.o=c.S,c.S end
    local h=faces[d==4 and 5 or 4]
    draw(face,20,3+lift,h,d==5,c)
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
    if kind=="helm" or kind=="visor" or kind=="mask" then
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
    elseif i==4 or i==15 then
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
    if k>1 then cast:newEmptyFrame(k) end
    cast.frames[k].duration=.27
    add(cast,costume,k,body)
    add(cast,head,k,face)
    add(cast,gear,k,item)
    body:drawImage(face,Point(0,0))
    body:drawImage(item,Point(0,0))
    append(actors,body,n,i-1)
    if n==0 then append(line,body,(i-1)%9,(i-1)//9) end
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
line:saveAs(dir.."/line.png")
cast:close()
hero:close()
