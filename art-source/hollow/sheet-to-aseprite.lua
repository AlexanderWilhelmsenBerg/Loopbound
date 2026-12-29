-- Generate a fresh layered study from paint_source.gd. Keep later manual edits
-- in the native document. Only use this script when rebaking changed motion.
local src = assert(app.params.dir, "Specify the Godot capture directory")
local out = assert(app.params.out, "Specify a new output basename")
assert(not app.fs.isFile(out..'.aseprite'), "Choose a new file to preserve manual edits")
local art = Image{fromFile=src..'/rig.png'}
local body = Image{fromFile=src..'/body.png'}
local joints,clips = {},{}
local steps,cols = 132,22
assert(art.width==cols*64 and art.height==8*64*(steps//cols))
assert(art.width==body.width and art.height==body.height)
-- The Crest joint rests 11 design pixels above the Head socket.
for line in io.lines(src..'/head.csv') do
    local row,f,x,y,hair,clip,phase,length=line:match("(%d+),(%d+),(%d+),(%d+),([%d%.%-]+),(%w+),(%d+),(%d+)")
    local d,p=tonumber(row),tonumber(f)
    joints[d*steps+p+1]={tonumber(x),tonumber(y),tonumber(hair)-11}
    if d==0 and phase=='0' then clips[#clips+1]={name=clip,start=p,length=tonumber(length)} end
end
local function rgba(hex)
    return app.pixelColor.rgba(tonumber(hex:sub(1,2),16),tonumber(hex:sub(3,4),16),tonumber(hex:sub(5,6),16),255)
end
local swatch = {
    ["#"]="180F21",["2"]="42232D",["3"]="692A34",["4"]="96372D",["5"]="C4512A",["6"]="F27D32",["7"]="FFD06A",
    U="913937",T="C76541",S="F5995E",L="FFC478",I="FFDF99",n="171327",a="247580",e="FFF4CB",b="592527",g="71D2AE"
}
local heads = {
[[.........##..............
........#65###...........
.......#655554##.........
.....##545566655###......
....#554334455566554#....
...#65434455444554554#...
..#554345654343445444#...
..#5445565443344433444#..
.#444554443345544433453#.
.#34554334455543344433#..
.#454433455544333443243#.
#3443345554433344443233#.
.#433455443323444432343#.
.#344543323234433223433#.
.#343332232344433233433#.
#23332232334332233343232#
.#23223322343322333322##.
..#3233332333322333222#..
..#333322333322333222#...
...#2#332232332223322#...
...#.#2322#33222#22##....
......#22#.##222#.#......
.......#....#22#.........
.............##..........
.........................]],
[[.............#...........
..........##45##.........
.......###455555###......
......#544445566555#.....
.....#455543445566555#...
....#45455554333445654#..
...#445554433443344554#..
..#43344543344554334444#.
..#34434334455443344554##
.#4344334454433445444###.
.#334334454332344444##...
.#343234443223345543#....
#3233234334443223344#....
.#322334332344432233#....
.#223334333233433223#....
..#22333433223332U23#....
..#322333333222UTST2#....
.#2322233333223TTLSU#....
..#2#2233223322UUST#.....
...##22322223223UU#......
.....#23#2222##22#.......
......###2#22#..#........
.........#.##............
.........................
.........................]],
[[.........##..............
........#56#.............
......##4556#####........
.....#44445555556###.....
....#444556665444446#....
...#44556544455554446#...
..#4445444345554445555#..
..#44443444433455655444#.
.#344334455543344566554##
.#344333444554433344445##
.#2344323344455443333###.
#3234332233444455444##...
.#2223332233344334454##..
..#32333332344322344###..
.#232233U22332233STS#....
..##2233TSTTU233TLST#....
...#2222ULSTU23TSbbb#....
...#2#223UTTU23TSenn#....
....#.#222UTUU2TSenn#....
.......#223UUTUTSeeaS#...
.......#2#22UTUTTSLS#....
........#.#2UUTTTTSb#....
..........#2##UTTSS#.....
...........#..#UUTT#.....
...............####......]],
[[...........##............
..........#45#...........
........##4455###........
......##445655555##......
.....#4556655544455#.....
....#456655544554455#....
...#45455443344555444#...
..#4544433455444456654#..
..#44334455554433445655#.
.#3334455543433333444444#
.#334455443334443343334#.
#234444433233445543222#..
.#34433322323444554322#..
.#3433222332233344432#...
.#232U3322332TTU33432#...
..#2TTL232UTTSSSSUT32#...
...#LST22UTTbbbSTbnT#....
...#UUS23TTTennSSneT#....
...#2#UU23TTenaLSneT#....
....#.#U23UTeeeLSSe#.....
.......#U2TTSSSSSLT#.....
........#UUTSSUbSS#......
.........#UUTSSLL#.......
..........##USTU#........
............####.........]],
[[.............##..........
............#65#.........
........####6544##.......
......##6655544444#......
.....#6555554445554#.....
....#655445665444454#....
...#55445677544434454#...
..#4445676544344443454#..
.#455675543445554434443#.
#5655443344555444343443#.
.##4333445544333444433#..
..#33445544332445534332#.
.#344543332TT4454333432#.
.##444332TTS34443233332#.
...#32TSSLT343STSSU332#..
...#3UUUTTL33STSSTU23#...
..#T2UbbbnSLSSnbbbU22#...
..#LUUSennSLSTnneSUTL#...
..#TTUSenaSILSaneSUTT#...
...##UTSegSILSgeSTU##....
.....#UTSSSTLSSSTU#......
......#TTSSbbUSTT#.......
.......#TSLLSSTU#........
........#UTTTTU#.........
.........######..........]],
[[............##...........
...........#65#..........
........###6544##........
.....###665554444#.......
....#66675554455554#.....
...#7555455554333454#....
..#554456664433433454#...
.#44456775434455433454#..
#455677544455544433453#..
#6554443455444344323443#.
.##33345443334443234453#.
...#3455433454432234432#.
..#455433345443323443322#
..###4333T4433323343222#.
....#2TST332UU22333U323#.
....#USTLTSSLTU232LTT2#..
....#nbSLnbbbTU22TSL2#...
....#neSTnneTTT32USU2#...
....#anSLaneSTT32UU#2#...
....#gSSLgaeSTTU2U#.#....
....#TSSSTSSSTT2U#.......
.....#SSbUSSTTUU#........
......#SLSSSTUU#.........
.......#UTSSU##..........
........#####............]],
[[..............##.........
.............#65#........
........#####6554##......
.....###65555554444#.....
....#666755544445554#....
...#65554445554334454#...
..#5544567754444434454#..
.#44567765433455443344#..
#5666554433455544433443#.
#5444333455544433323453#.
.##33345544433223344432#.
...#45544332223344433323#
..#45433322334444333222#.
..###322T3233444333323#..
....#UTST32U2322U332232#.
....#TSLT332UTTST3322##..
....#bbbST32UTSLU2222#...
....#nneSL32UTTU322#2#...
....#nneSL2UUTU222#.#....
...#SaeeSTUTUU322#.......
....#SLSTTUTU22#2#.......
....#bSTTTTUU2#.#........
.....#SSTTU##2#..........
.....#TTUU#..#...........
......####...............]],
[[...........#.............
.........##54##..........
......###555554###.......
.....#555665544445#......
....#65554433444554#.....
...#5544455554344554#....
..#544456654433444454#...
.#44566754433455433454#..
#455554443344544333444#..
.##44433445544334433443#.
...###34554433344432343#.
....#345433234544332333#.
....#4433223444334323323#
....#332234443233433223#.
....#322334332333433322#.
....#32U23332233433322#..
....#2TSTU222333333223#..
....#USLTT3223333322232#.
.....#TSUU2233223322#2#..
......#UU32232222322##...
.......#22##2222#32#.....
........#..#22#2###......
............##.#.........
.........................
.........................]]
}
local function paint_head(direction)
    local map=heads[direction]
    local img=Image(25,25)
    local y=0
    for row in map:gmatch("[^\r\n]+") do
        assert(#row == 25, row)
        for x=0,24 do
            local key=row:sub(x+1,x+1)
            if key~='.' then
                img:drawPixel(x,y,rgba(swatch[key]))
            end
        end
        y=y+1
    end
    assert(y==25)
    -- Break the flat cap of the original mass into a swept, layered crest.
    -- These hand-placed locks rotate with each distinct painted heading.
    local crest={
        {{12,3,'6'},{13,3,'7'},{14,4,'6'},{13,5,'5'}},
        {{13,2,'7'},{14,3,'6'},{15,3,'7'},{14,4,'5'}},
        {{11,2,'6'},{12,2,'7'},{13,3,'6'},{12,4,'5'}},
        {{13,2,'7'},{14,3,'6'},{15,3,'7'},{14,4,'5'}},
        {{11,2,'6'},{12,2,'7'},{13,3,'6'},{12,4,'5'}},
        {{12,2,'7'},{13,3,'6'},{14,3,'7'},{13,4,'5'}},
        {{10,2,'6'},{11,2,'7'},{12,3,'6'},{11,4,'5'}},
        {{13,2,'6'},{14,2,'7'},{15,3,'6'},{14,4,'5'}}
    }
    for _,p in ipairs(crest[direction]) do img:drawPixel(p[1],p[2],rgba(swatch[p[3]])) end
    return img
end
local doc=Sprite(64,64,ColorMode.RGB)
local base=doc.layers[1]
base.name="Godot reference"
local clothes=doc:newLayer()
clothes.name="Body"
local finish=doc:newLayer()
finish.name="Cloth and leather"
local portrait=doc:newLayer()
portrait.name="Face and hair"
local glints=doc:newLayer()
glints.name="Light and shadow"
local directions={'N','NE','E','SE','S','SW','W','NW'}
local offsets={{-12,-20},{-12,-20},{-11,-21},{-11,-21},{-12,-21},{-13,-21},{-13,-21},{-12,-20}}
local colors={}
local groups={}
local function ramp(hex,role,source)
    for id in source:gmatch("%x+") do
        local n = rgba(id)
        colors[n]=rgba(hex)
        groups[n]=role
    end
end
ramp('190f23','ink','13091e 291221 1f0c26 0c021c 280c26 1f0c2f 1f0c1c 110d26 220d23 271326')
ramp('20203b','low','0c284c 11182f 11132c 171b35 0c1639 17253b 1f2232')
ramp('164256','fold','1f4268 0c3955 395b5e')
ramp('216378','teal','1f637b')
ramp('3f9799','sky','42848e')
ramp('d82f32','red','bd3026 bd301c')
ramp('8b1f35','brick','941f26 73162f 732816 5b0c2f 5b0c1c 6b1f1c')
ramp('ff4d35','silk','f7521c ff4a39')
ramp('ffac43','flame','ff732f')
ramp('ebd8ad','linen','d6cdaa')
ramp('b78b76','knee','c59484')
ramp('70424b','linenShadow','504649 574b4f 5c4d4c 6b424c 84424c 844242 543c41')
ramp('fff3ce','gleam','eedebd ffe6b3')
ramp('e2833d','ochre','ee9442 e68c39 e68c26 d66b39 d66b2f')
ramp('ffc252','gold','ffbd2f ffcd39 ffa54c ffad5e')
ramp('3d2031','glove','42162f 391639 391626 422839 4a1f26 4a1f1c 4a1626 390226 452223')
ramp('5b2b3a','boot','522839 633039 4a343e 4a282f 521f1c')
ramp('7f332b','russet','7c3026 73302f 6b3026 8c3926')
ramp('a44e2c','leather','9c4a26 9c4a2f b55b2f ad5b2f')
ramp('db8550','skin','d68455 cd6b42 f77c42')
ramp('a95138','umber','a5524c a53942 a56b4c c55b42')
ramp('f2b76c','skinLight','e6ad8e')
local function polish(d,pose,x,y)
    local cloth=Image(64,64)
    local light=Image(64,64)
    local function role(i,j)
        if i<0 or i>=64 or j<0 or j>=64 then return '' end
        return groups[pose:getPixel(i,j)]
    end
    local function color(i,j,c)
        if i>=0 and j>=0 and i<64 and j<64 and pose:getPixel(i,j)~=0 then
            cloth:drawPixel(i,j,rgba(c))
        end
    end
    for it in pose:pixels() do
        local pixel=it()
        local i,j=it.x,it.y
        if colors[pixel] then cloth:drawPixel(i,j,colors[pixel]) end
        local key=groups[pixel]
        if key=='linen' then
            if role(i,j-1)=='linenShadow' or role(i,j-1)=='ink' then color(i,j,'ae8168')
            elseif role(i-1,j)=='knee' and role(i+1,j)=='linen' then color(i,j,'faedca') end
        elseif key=='teal' then
            if role(i-1,j-1)=='sky' then color(i,j,'348492')
            elseif role(i+1,j)=='fold' and role(i+1,j+1)=='low' then color(i,j,'164256')
            elseif role(i,j+1)=='ochre' or role(i,j+1)=='gold' then color(i,j,'17374e') end
        elseif key=='sky' then
            if role(i,j-1)=='ink' or role(i-1,j)=='ink' then color(i,j,'68c4b3') end
        elseif key=='ochre' or key=='gold' then
            if role(i-1,j)~=key and role(i+1,j)==key and role(i-1,j-1)~='linen' then
                color(i,j,'ffe394')
            end
        elseif key=='boot' and j>=50 then
            if role(i,j+1)=='ink' then color(i,j,'3d2031')
            elseif role(i-1,j)=='ink' then color(i,j,'b85a32') end
        elseif key=='leather' and j>50 then
            if role(i-1,j)=='ink' then color(i,j,'b85a32') end
        elseif key=='skin' and role(i,j+1)=='glove' then
            color(i,j,'bd643f')
        end
    end
    -- Reflected light is painted in clusters on the outward planes.
    local function mark(dx,dy,c)
        light:drawPixel(x+dx,y+dy,rgba(c))
    end
    local accents = {
        {{6,7},{7,7},{8,6},{9,6},{10,6},{12,3}},
        {{8,4},{9,4},{10,4},{12,5},{13,5}},
        {{9,4},{10,4},{11,4},{12,5},{14,7}},
        {{7,4},{8,4},{9,4},{6,5},{7,5},{10,8},{11,8}},
        {{9,6},{10,6},{8,7},{7,7},{5,8}},
        {{5,8},{6,8},{7,7},{8,7},{9,6},{10,6}},
        {{5,7},{6,7},{7,7},{8,6},{9,6}},
        {{5,7},{6,7},{7,7},{8,6},{9,6}}
    }
    for i,point in ipairs(accents[d]) do
        mark(point[1],point[2],i==2 and 'ffcd79' or 'ed873e')
    end
    if d==6 then
        mark(11,17,'fff8d4');mark(7,19,'ffca7b');mark(17,17,'ee9551')
    elseif d==4 then
        mark(12,17,'fff5cc');mark(15,19,'ffcf85');mark(6,16,'e48a53')
    elseif d==5 then
        mark(7,17,'ffe9b6');mark(16,17,'ffe8b5');mark(11,19,'ffcd80')
    end
    -- Separate highlight for the lower edge of the red neckerchief.
    for j=y+23,y+30 do
        for i=x+4,x+19 do
            local c=role(i,j)
            if (c=='red' or c=='silk') and role(i+1,j)=='red' and (role(i,j+1)=='brick' or role(i,j+1)=='low') then
                color(i,j,'ed5225')
            end
        end
    end
    -- A brass pin follows the shoulder seam on the camera-facing side.
    local pin=({0,0,5,4,5,13,13,0})[d]
    if pin>0 then
        for j=y+25,y+31 do
            local r=role(x+pin,j)
            if r=='red' or r=='silk' then
                color(x+pin,j,'ffc252')
                color(x+pin+1,j,'fff3ce')
                break
            end
        end
    end
    return cloth,light
end
-- Pixel animation of the locks. Anchor the brows, jaw and cheeks. The crest
-- follows its 3D driver. The long fringe and the nape settle a beat later.
local function animate_locks(face,light,x,y,d,spring,lag,pitch)
    local hair=Image(29,29)
    local glints=Image(64,64)
    local sign=({0,1,1,1,0,-1,-1,-1})[d]
    local function round(v) return math.floor(v+.5) end
    for b=-2,24 do
        for a=-2,26 do
            local tip=math.min(1,math.max(0,(math.abs(a-12)-6)/5))
            local crown=math.min(1,math.max(0,(13-b)/9))
            local loose=tip*math.min(1,math.max(0,(17-b)/7))
            local dy=round(math.max(-1,math.min(2,-(spring*crown*(1-tip)+lag*loose))))
            local dx=round(-sign*(spring*.52*crown+lag*.31*loose) + sign*pitch*(16-b)/12)
            local i,j=a-dx,b-dy
            if i>=0 and i<25 and j>=0 and j<25 then
                hair:drawPixel(2+a,2+b,face:getPixel(i,j))
                glints:drawPixel(x+a,y+b,light:getPixel(x+i,y+j))
            end
        end
    end
    return hair,glints
end
app.transaction(function()
    for d,name in ipairs(directions) do
        local base_head=paint_head(d)
        for _,clip in ipairs(clips) do
            for n=0,clip.length-1 do
                local p=clip.start+n
                local k=(d-1)*steps+p+1
                if k>1 then doc:newEmptyFrame(k) end
                doc.frames[k].duration=(n%3==1) and 0.034 or 0.033
                local rect=Rectangle((p%cols)*64,(math.floor(p/cols)*8+d-1)*64,64,64)
                local raw=Image(art,rect)
                local pose=Image(body,rect)
                doc:newCel(base,k,raw,Point(0,0))
                doc:newCel(clothes,k,pose,Point(0,0))
                local x=joints[k][1]+offsets[d][1]
                local y=joints[k][2]+offsets[d][2]
                local lag=joints[k][3]
                if n>0 then lag=joints[k-1][3]
                elseif clip.name=="Walk" or clip.name=="Run" then lag=joints[k+clip.length-1][3]
                elseif clip.name:find('Stop') then
                    local run=clip.name:find('Run')
                    local start=run and 24 or 0
                    local count=run and 18 or 24
                    lag=joints[(d-1)*steps+start+(clip.name:sub(-1)=='L' and count or count/2)][3]
                end
                local folds,light=polish(d,pose,x,y)
                local pitch=0
                if clip.name=='RunStart' then pitch=1.65*math.sin(math.pi*n/12)^2
                elseif clip.name:find('RunStop') then pitch=-1.24*math.sin(math.pi*math.min(1,n/13))^2 end
                local head,glint=animate_locks(base_head,light,x,y,d,joints[k][3],lag,pitch)
                doc:newCel(portrait,k,head,Point(x-2,y-2))
                if not folds:isEmpty() then doc:newCel(finish,k,folds,Point(0,0)) end
                if not glint:isEmpty() then doc:newCel(glints,k,glint,Point(0,0)) end
            end
        end
    end
    for row,name in ipairs(directions) do
        for _,clip in ipairs(clips) do
            local start=(row-1)*steps+1+clip.start
            doc:newTag(start,start+clip.length-1).name=clip.name.." "..name
        end
    end
    base.isEditable=false
    base.isVisible=false
    clothes.isEditable=false
end)
doc:saveAs(out..'.aseprite')
print('Painted '..#doc.frames..' cels')
