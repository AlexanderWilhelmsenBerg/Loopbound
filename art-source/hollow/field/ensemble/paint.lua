-- Aseprite 1.3. Scale the painted studies onto the field grid once, then
-- register each pose to the baked Blender motion and hand-finished clothes.
local dir, refs, lib=app.params.dir,app.params.refs,app.params.lib
local pc=app.pixelColor
local function loadRef(file) return Image{fromFile=refs.."/"..file..".png"} end
local function save(pic,name) pic:saveAs(dir.."/"..name..".png") end
local function round(v) return math.floor(v+.5) end
local function rgb(s)
    return pc.rgba(tonumber(s:sub(1,2),16),tonumber(s:sub(3,4),16),tonumber(s:sub(5,6),16),255)
end
local colors={}
for code in ("29132b 411c32 502238 6c2e39 903b33 ad492f c75532 ed7340 f39851 ffbd5d ffd04a ffdf91 fff2ce eab569 c88847 995032 6f372c 391e2e 63363b 8b5043 994631 bd6542 db7c54 f69969 fcb684 fdd49c 271936 3c2944 62354c 83416a b4576b e2312b f84e32 95242d 152539 143c45 1c5259 29737a 36919a 6dbdbc 363054 494476 645884 274582 365aaa 577bd2 7a91db 65764a 435131 314126 a66344 d08554 e9ad73 976858 c49775 e7c299 f4debb 7a6874 aca5a0 e2d4b9"):gmatch("%x+") do
    local c=rgb(code)
    table.insert(colors,{pc.rgbaR(c),pc.rgbaG(c),pc.rgbaB(c),c})
end
local function ink(r,g,b)
    local best,col=1e9,0
    for _,v in ipairs(colors) do
        local dist=(r-v[1])^2+(g-v[2])^2+(b-v[3])^2
        if dist<best then best=dist col=v[4] end
    end
    return col
end
local function cut(source,rect,h,w)
    local x,y,sw,sh=table.unpack(rect)
    w=w or round(h*sw/sh)
    local out=Image(w,h)
    for p in out:pixels() do
        local r,g,b,n=0,0,0,0
        for i=-1,1 do for j=-1,1 do
            local a=x+math.floor((p.x+.5+i*.12)*sw/w)
            local v=y+math.floor((p.y+.5+j*.12)*sh/h)
            local c=source:getPixel(a,v)
            local u,t,s=pc.rgbaR(c),pc.rgbaG(c),pc.rgbaB(c)
            local paper=math.abs(u-85)<24 and math.abs(t-115)<21 and math.abs(s-125)<22 and t>u+13
            local shade=p.y>h*.81 and t>u+13 and t>s-18 and u<51 and t<68
            if not paper and not shade then r=r+u g=g+t b=b+s n=n+1 end
        end end
        if n>=5 then p(ink(r/n,g/n,b/n)) end
    end
    return out
end
local function frame(doc,k,duration)
    if k>1 then doc:newEmptyFrame(k) end
    doc.frames[k].duration=duration
end
local function layer(doc,name,first)
    local l=first and doc.layers[1] or doc:newLayer()
    l.name=name
    return l
end
local function put(doc,l,k,pic)
    if not pic:isEmpty() then doc:newCel(l,k,pic,Point(0,0)) end
end
local function paste(im,part,x,y) im:drawImage(part,Point(x,y)) end
local names={"Kestrel","Wren","Nell","Tavi","Ada","Ivo","Rue","Garran"}
local function portraits()
    local pair=loadRef("leads-dialogue")
    local rest=loadRef("neighbours-dialogue")
    local crops={{183,0,532},{902,0,532},{104,0,331},{598,0,313},{1074,0,386},
        {85,502,354},{545,499,364},{1043,502,317}}
    local s=148
    local sheet=Image(8*s,s)
    local doc=Sprite(s,s,ColorMode.RGB)
    local art=layer(doc,"Dialogue paintings",true)
    local preview=Image(s*4,s*2)
    for k,crop in ipairs(crops) do
        local image=Image(s,s)
        local src=k<=2 and pair or rest
        for p in image:pixels() do
            local r,g,b=0,0,0
            for i=0,2 do for j=0,2 do
                local x=crop[1]+math.floor((p.x+(i+.5)/3)*crop[3]/s)
                local y=crop[2]+math.floor((p.y+(j+.5)/3)*crop[3]/s)
                local a=src:getPixel(x,y)
                r=r+pc.rgbaR(a) g=g+pc.rgbaG(a) b=b+pc.rgbaB(a)
            end end
            p(pc.rgba(round(r/9),round(g/9),round(b/9),255))
        end
        frame(doc,k,.4)
        put(doc,art,k,image)
        paste(sheet,image,(k-1)*s,0)
        paste(preview,image,((k-1)%4)*s,((k-1)//4)*s)
    end
    -- Aseprite extends the last tag when appending frames, so tag only
    -- after the complete timeline exists.
    for k,name in ipairs(names) do doc:newTag(k,k).name=name end
    doc:saveAs(dir.."/Dialogue.aseprite")
    doc:close()
    save(sheet,"dialogue")
    preview:resize(s*8,s*4)
    save(preview,"portraits")
end

local function residents()
    local source=loadRef("neighbours-field")
    local doc=Sprite(64,64,ColorMode.RGB)
    local ground=layer(doc,"Planted boots and hemlines",true)
    local torso=layer(doc,"Costumes and expressions")
    local gesture=layer(doc,"Work and gestures")
    local sheet=Image(384,384)
    local line=Image(384,64)
    -- Crop, height, standing centre, and the visible moving part of the job.
    local people={
        {{22,147,346,461},49,176,279,221,374,319},
        {{390,112,244,495},50,514,462,380,630,517},
        {{674,111,389,497},51,823,907,134,1060,317},
        {{1068,138,308,470},51,1218,1172,333,1312,510},
        {{1393,137,400,471},49,1574,1663,307,1790,527},
        {{1805,136,346,473},51,1992,1805,392,1910,458}
    }
    local eyes={{191,260,263,292},{481,247,579,279},{816,242,894,266},
        {},{1550,243,1636,264},{1962,251,2025,268}}
    for i,job in ipairs(people) do
        local crop=job[1]
        local sprite=cut(source,crop,job[2])
        local x0=32-round((job[3]-crop[1])*sprite.width/crop[3])
        local y0=56-sprite.height
        for n=0,5 do
            local k=(i-1)*6+n+1
            local base,upper,item=Image(64,64),Image(64,64),Image(64,64)
            local lift=({0,0,-1,-1,0,0})[n+1]
            local action=({0,-1,-1,0,2,1})[n+1]
            for p in sprite:pixels() do
                if p()~=0 then
                    local a=crop[1]+(p.x+.5)*crop[3]/sprite.width
                    local b=crop[2]+(p.y+.5)*crop[4]/sprite.height
                    local x,y=x0+p.x,y0+p.y
                    local c=p()
                    local eye=eyes[i]
                    if n==4 and eye[1] and a>eye[1] and a<eye[3] and b>eye[2] and b<eye[4] and pc.rgbaR(c)<76 then
                        c=b>eye[4]-9 and rgb("33182f") or (i==2 and rgb("bd6542") or rgb("f69969"))
                    end
                    local work=a>job[4] and b>job[5] and a<job[6] and b<job[7]
                    if work then
                        local offset=action
                        if i==3 and b<224 then offset=-math.floor(n*.5) end
                        item:drawPixel(x,y+offset,c)
                        if offset~=lift and b>240 and p.y>0 and p.y+1<sprite.height and
                            sprite:getPixel(p.x,p.y-1)~=0 and sprite:getPixel(p.x,p.y+1)~=0 then
                            upper:drawPixel(x,y+lift,c)
                        end
                    elseif y>=42 then
                        base:drawPixel(x,y,c)
                    else
                        upper:drawPixel(x,y+lift,c)
                        if lift<0 and y==41 then upper:drawPixel(x,y,c) end
                    end
                end
            end
            frame(doc,k,n==4 and .1 or .38)
            for _,entry in ipairs({{ground,base},{torso,upper},{gesture,item}}) do
                put(doc,entry[1],k,entry[2])
                paste(sheet,entry[2],n*64,(i-1)*64)
                if n==0 then paste(line,entry[2],(i-1)*64,0) end
            end
        end
    end
    for i=1,#people do doc:newTag(6*i-5,6*i).name=names[i+2] end
    doc:saveAs(dir.."/Neighbours.aseprite")
    doc:close()
    save(sheet,"villagers")
    line:resize(1536,256)
    save(line,"neighbours")
end
portraits()
residents()

local model=app.open(lib.."/Kestrel.aseprite")
local friend=app.open(lib.."/field/Wren.aseprite")
local turns=loadRef("turns")
local pair=loadRef("leads-field")
-- Drawings ordered N, NE, E, SE, S. Half-turns keep the near eye and far cheek.
local headBoxes={
    {{1178,33,195,154},{846,32,198,157},{496,31,203,161},{164,240,405,311},{175,33,192,165}},
    {{1163,515,216,174},{828,518,222,171},{470,515,231,173},{718,244,460,311},{155,514,232,179}}
}
local function head(woman,d)
    local row=math.min(d,8-d)+1
    local src=row==4 and pair or turns
    local part=cut(src,headBoxes[woman and 2 or 1][row],woman and 23 or 22,woman and 29 or 27)
    -- Fourth study has Wren looking towards Kestrel, all others face east.
    if (d>4)~=(row==4 and woman) then part:flip(FlipType.HORIZONTAL) end
    return part
end
local function baseLayer(doc,index,k)
    local pic=Image(64,64)
    local cel=doc.layers[index]:cel(k)
    if cel then paste(pic,cel.image,cel.position.x,cel.position.y) end
    return pic
end
local function anchors(k)
    local c=model.layers[4]:cel(k)
    return c.position.x+14,c.position.y+27
end
local function plait(flow,d,p,x,y)
    -- Hair follows the cadence of the matching stride. Contact phases are
    -- identical across the loop and the first left/right braking pose.
    local phase,energy=0,0
    local starts={0,24,42,54,69,84,96,114,132}
    for i=1,8 do
        if p>=starts[i] and p<starts[i+1] then
            local elapsed=p-starts[i]
            local run=i==2 or i>=6
            energy=run and 1 or .54
            phase=2*math.pi*elapsed/(run and 18 or 24)
            if i==3 or i==6 then energy=energy*elapsed/12 end
            if i==4 or i==5 or i>=7 then
                if i==5 or i==8 then phase=phase+math.pi end
                energy=energy*math.max(0,1-elapsed/13)
            end
        end
    end
    local dx=({-7,-9,-10,-10,10,10,10,9})[d+1]
    local side=dx<0 and -1 or 1
    local ramp={rgb("29132b"),rgb("552137"),rgb("89302d"),rgb("b44529"),rgb("e06930"),rgb("fec580")}
    for j=6,0,-1 do
        local sway=math.sin(phase-j*.71)*j*.43*energy
        local a=round(x+dx+side*j*(.42+energy*1.24)+sway)
        local b=round(y-12+j*(3.28-energy*.94)+math.cos(phase*2-j*.4)*energy)
        for v=-3,3 do for u=-4,4 do
            local k=u*(j%2==0 and 1 or -1)
            local r=(k+v*.38)^2+v*v*1.5
            if r<18 then
                local h=r>10 and 1 or v>=1 and 2 or k>1 and 3 or k<0 and 4 or 3
                if v==-1 and k==-1 then h=5 end
                if j==5 and math.abs(v)<2 and h~=1 then h=v==0 and 6 or 4 end
                if j==6 and math.abs(u)>2 then h=0 end
                if h>0 then flow:drawPixel(a+u,b+v,ramp[h]) end
            end
        end end
    end
end

-- Keep the painted hand paths and prop masks. Register the new heads to
-- the bent neck during the search and match all four contact cels exactly.
local function interactions(hero)
    local acts=app.open(lib.."/field/Interactions.aseprite")
    local function replace(layer,k,pic)
        local old=acts.layers[layer]:cel(k)
        if old then acts:deleteCel(old) end
        put(acts,acts.layers[layer],k,pic)
    end
    local north=head(false,0)
    for k=2,35 do
        local hair=acts.layers[4]:cel(k)
        local bounds=hair.image:shrinkBounds()
        local part=north:clone()
        part:resize(27,bounds.height+1)
        local pic=Image(64,64)
        paste(pic,part,bounds.x-1,bounds.y-1)
        replace(4,k,pic)
    end
    local side=baseLayer(hero,4,175)
    for k=56,62 do
        local body=baseLayer(acts,1,k)
        for y=0,22 do for x=0,63 do body:drawPixel(x,y,0) end end
        replace(1,k,body)
        replace(4,k,side:clone())
    end
    for _,k in ipairs({1,36,55,63}) do
        local pose=Image(64,64)
        pose:drawSprite(hero,k<55 and 43 or 175)
        replace(3,k,pose)
    end
    acts:saveAs(dir.."/Interactions.aseprite")
    acts:close()
end

local function motion(woman)
    local doc=Sprite(64,64,ColorMode.RGB)
    local back=layer(doc,"Trailing locks",true)
    local body=layer(doc,"Rig and work clothes")
    local trim=layer(doc,"Hem and clasp")
    local face=layer(doc,"Portrait")
    local front=layer(doc,"Highlights")
    local sheet=Image(1408,3072)
    local cards=Image(512,192)
    for d=0,7 do
        local profile=head(woman,d)
        local left=d>=5
        local rear=d==0 or d==1 or d==7
        for p=0,131 do
            local k=d*132+p+1
            local x,y=anchors(k)
            frame(doc,k,model.frames[k].duration)
            local under,over=Image(64,64),Image(64,64)
            local coat=baseLayer(woman and friend or model,2,k)
            local cape=baseLayer(woman and friend or model,3,k)
            local hair=Image(64,64)
            local crown=model.layers[4]:cel(k).image:shrinkBounds()
            local bob=math.max(-1,math.min(1,crown.y-2))
            local bias=({0,1,2,1,0,-1,-2,-1})[d+1]
            -- Inverse sampling keeps the crown solid during a one-pixel bounce.
            for v=-1,profile.height-1 do
                local src=v-round(bob*math.max(0,1-v/15))
                if src>=0 and src<profile.height then
                    for u=0,profile.width-1 do
                        local c=profile:getPixel(u,src)
                        if c~=0 then hair:drawPixel(x+bias-profile.width//2+u,y-profile.height+v,c) end
                    end
                end
            end
            if woman then
                plait(rear and over or under,d,p,x+bias,y)
                -- The ivory ribbon ties the high ponytail at the nape.
                if rear then
                    local tie=x+bias+(d==0 and -7 or d==1 and -9 or 9)
                    for u=-2,2 do over:drawPixel(tie+u,y-13,rgb("ffe3ae")) end
                end
            end
            local complete=Image(64,64)
            for _,a in ipairs({{back,under},{body,coat},{trim,cape},{face,hair},{front,over}}) do
                put(doc,a[1],k,a[2])
                paste(complete,a[2],0,0)
            end
            paste(sheet,complete,p%22*64,(p//22*8+d)*64)
            for i,pose in ipairs({42,6,29}) do
                if p==pose then paste(cards,complete,d*64,(i-1)*64) end
            end
        end
    end
    for _,tag in ipairs(model.tags) do
        doc:newTag(tag.fromFrame.frameNumber,tag.toFrame.frameNumber).name=tag.name
    end
    local key=woman and "Wren" or "Kestrel"
    if not woman then interactions(doc) end
    doc:saveAs(dir.."/"..key..".aseprite")
    doc:close()
    save(sheet,key)
    if woman then
        local prone=Image(64,46)
        for v=0,59 do for u=10,55 do
            local c=cards:getPixel(3*64+u,v)
            if u>=33 and u<=44 and v>=16 and v<=21 and c~=0 then
                c=(v==20 and (u<37 or u>40)) and rgb("42172d") or rgb("ffa271")
            end
            prone:drawPixel(v+2,55-u,c)
        end end
        save(prone,"wren-prone")
    end
    save(cards,key.."-review")
    cards:resize(1536,576)
    save(cards,key.."-3x")
end
motion(false)
motion(true)
friend:close()
model:close()
