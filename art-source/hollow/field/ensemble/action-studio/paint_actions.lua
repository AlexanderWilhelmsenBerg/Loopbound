-- Aseprite 1.3. Build editable field cels from Blender projections.
-- Render mode reopens the edited masters without rebuilding their layers.
local pc=app.pixelColor
local dir,refs,dst=app.params.dir,app.params.refs,app.params.dst
local names={"Walk","Run","Sneak","Write","ManaControl","Glyphs","Evocation","Life","Magitek","ManaFusion","Transmutation"}
local views={"N","NE","E","SE","S","SW","W","NW"}
local layers={"Trailing locks","Far arm","Boots and breeches","Tunic and scarf","Pleats and trim",
              "Portrait","Journal","Near arm","Quill and glints","Foreground hair","Hand socket"}
local sizes={24,18,16,16,16,16,16,16,16,16,16}
local function read(file)
    local f=assert(io.open(file,"r"))
    local src=f:read("*a")
    f:close()
    return json.decode(src)
end
local paths=app.params.mode~="export" and read(dir.."/joints.json")
local round=function(v) return math.floor(v+.5) end
local sin,cos,pi=math.sin,math.cos,math.pi
local function rgb(s)
    return pc.rgba(tonumber(s:sub(1,2),16),tonumber(s:sub(3,4),16),tonumber(s:sub(5,6),16),255)
end
local function set(s)
    local a={}
    for col in s:gmatch("%x+") do a[#a+1]=rgb(col) end
    return table.unpack(a)
end
local INK,DARK,SHADOW,BOOT,CUFF,BRASS,LIGHT,PAPER,SKIN,BLUSH,CREAM,SAND,SEA,DEEP,JADE,TEAL,ICE,RED =
    set("190f23 29132b 3d2031 7f332b a44e2c ffc252 ffe394 fff3ce fcb684 db7c54 ebd8ad b78b76 216378 20203b 45b4ab 16435a 8edfc7 d82f32")
local function image() return Image(64,64,ColorMode.RGB) end
local function dot(im,x,y,c)
    x,y=round(x),round(y)
    assert(x>=0 and x<64 and y>=0 and y<64,"outside sprite at "..x..","..y)
    im:drawPixel(x,y,c)
end
local function disk(im,x,y,r,c)
    for a=-r,r do for b=-r,r do
        if a*a+b*b<=r*r+r*.5 then dot(im,x+a,y+b,c) end
    end end
end
local function stroke(im,x,y,u,v,r,c)
    local n=math.max(1,math.ceil(math.max(math.abs(u-x),math.abs(v-y))))
    for j=0,n do disk(im,x+(u-x)*j/n,y+(v-y)*j/n,r,c) end
end
local function span(im,x,y,len,c)
    for u=0,len-1 do dot(im,x+u,y,c) end
end
local function copy(doc,index,k)
    local im=image()
    local cel=doc.layers[index]:cel(k)
    if cel then im:drawImage(cel.image,cel.position) end
    return im
end
local function put(doc,index,k,im)
    if not im:isEmpty() then doc:newCel(doc.layers[index],k,im,Point(0,0)) end
end
local function pattern(im,x,y,side,rows,palette)
    for j,row in ipairs(rows) do for i=1,#row do
        local c=palette[row:sub(i,i)]
        if c then dot(im,x+side*(i-1),y+j-1,c) end
    end end
end
local leather={["#"]=INK,d=DARK,m=SHADOW,b=BOOT,c=CUFF,g=BRASS,h=LIGHT,s=SKIN,a=BLUSH}
local function boot(im,x,y,side,front)
    pattern(im,x-3*side,y-5,side,{
       ".######..","#dgggmm#.","#mccbmd#.","#dbcbbd#.","#dmmdmd#.",
       ".#mbgcb#.",".#bchccb#",".#mmmbbm#","..######."},leather)
    if front then span(im,x-2,y+1,3,CUFF) end
end
local function legs(im,pose,d,sit,w,side)
    if sit then
        -- Interlocking ankles and folded knees, with the lower boot tucked under.
        for _,s in ipairs({-1,1}) do
            local x=32+s*9
            stroke(im,32,49,x,51,4,INK)
            stroke(im,32,49,x,51,3,w and SHADOW or CREAM)
            stroke(im,x,52,32-s*4,55,3,INK)
            stroke(im,x,52,32-s*4,55,2,BOOT)
            stroke(im,x,51,32-s*3,54,0,CUFF)
            span(im,x-1,51,3,BRASS)
        end
        return
    end
    local near=pose.bootR[3]<pose.bootL[3] and "R" or "L"
    for _,leg in ipairs({near=="R" and "L" or "R",near}) do
        local foot,knee=pose["boot"..leg],pose["knee"..leg]
        local s=leg=="L" and side or -side
        local x,y=round(foot[1]),round(foot[2])
        local a,b=round(knee[1]),round(knee[2])
        local hx,hy=pose.hips[1]+s*2,pose.hips[2]
        for r=3,2,-1 do
            local ink=w and (leg==near and SHADOW or DARK) or (leg==near and CREAM or SAND)
            local col=r==3 and INK or ink
            stroke(im,hx,hy,a,b,r,col)
            stroke(im,a,b,x,y-3,r,col)
        end
        stroke(im,a-1,b-2,a-2,b,0,w and BOOT or PAPER)
        span(im,a,b,2,w and DARK or SAND)
        boot(im,x,y,(d==0 or d==4) and s or side,leg==near)
    end
end
local function arm(im,pose,s,hx,hy,w,open)
    local a,b=table.unpack(pose["shoulder"..s])
    local c,e=table.unpack(pose["elbow"..s])
    local u,v=c*.7+hx*.3,e*.7+hy*.3
    stroke(im,a,b,c,e,3,INK)
    stroke(im,c,e,hx,hy,3,INK)
    stroke(im,a,b,c,e,2,w and SEA or TEAL)
    stroke(im,a-1,b-1,(a+c)/2-1,(b+e)/2,1,w and JADE or SEA)
    stroke(im,c,e,hx,hy,2,BLUSH)
    span(im,c-2,e-1,5,DARK)
    span(im,c-2,e-2,5,BRASS)
    dot(im,c-1,e-2,LIGHT)
    stroke(im,u,v,hx,hy,2,SHADOW)
    stroke(im,u-1,v-1,hx-1,hy-1,1,BOOT)
    span(im,u-1,v,2,BRASS)
    disk(im,hx,hy,2,DARK)
    disk(im,hx,hy-1,1,open and SKIN or CUFF)
    span(im,hx-1,hy,2,open and BLUSH or BOOT)
    dot(im,hx-1,hy-1,open and PAPER or BRASS)
    if open then span(im,hx-1,hy-2,3,SKIN) end
end
local function journal(book,quill,x,y,dx,dy,side,phase)
    local col={["#"]=INK,d=SHADOW,p=PAPER,s=SAND,l=LIGHT,g=BRASS,b=BOOT}
    pattern(book,x-9*side,y-4,side,{
        ".########.########.","#bppppppb#bppppppb#","#pssspppsdsppssspp#",
        "#pppppppsdsppppppp#","#pssssppldlpsssppp#","#pppppppldlppppppp#",
        "#bssspppldlppssssb#",".#bbssssgbgssssbb#.","..######bdb######..","........###........"},col)
    for j=0,math.floor(phase*4)%5 do dot(book,x+side*(2+j),y+1,BOOT) end
    local u,v=x+side*dx,y+dy
    stroke(quill,u,v,u+side*6,v-10,1,DARK)
    stroke(quill,u+side*2,v-4,u+side*6,v-10,1,CREAM)
    stroke(quill,u,v,u+side*5,v-9,0,BRASS)
    stroke(quill,u+side*4,v-7,u+side*7,v-12,0,PAPER)
    dot(quill,u,v,INK)
end
local eyes={
    {{42},{37},{31,36},{27},{22}},
    {{43},{37},{28,32},{27},{22}}
}
local function shut(face,w,d)
    if d<2 or d>6 then return end
    local y=(d==2 or d==6) and 20 or (d==4 and (w and 19 or 21) or 20)
    for _,x in ipairs(eyes[w and 2 or 1][d-1]) do
        for v=y-1,y+2 do for u=x-1,x+1 do
            if pc.rgbaA(face:getPixel(u,v))>0 then dot(face,u,v,SKIN) end
        end end
        span(face,x-1,y+1,3,DARK)
        dot(face,x+1,y,BOOT)
    end
end
local function paint(doc,ref,w,d,k,name,f,j)
    local p=f*2*pi/16
    local rest=d*132+43
    local side=d>=5 and -1 or 1
    local rear=d==0 or d==1 or d==7
    local sit=name=="ManaControl"
    local sneak=name=="Sneak"
    local write=name=="Write"
    local cast=name=="Evocation"
    local raised=name=="Glyphs" or cast
    local tx,ty=round(j.chest[1]-32),round(j.chest[2]-30)
    local dx,dy=round(j.head[1]-32),round(j.head[2]-24)
    local swing=round(1.5*sin(p-.8))
    local art={}
    for n=1,#layers do art[n]=image() end
    local body,trim,face=copy(ref,2,rest),copy(ref,3,rest),copy(ref,4,rest)
    if name=="Life" or sit or write or f==14 and not raised then shut(face,w,d) end
    -- Preserve source locks, hair ornaments and jaw pixels. Bob the tips
    -- independently of the face using the animated crest joint.
    local tip=round((j.crest[1]-j.head[1])*.21)
    for pt in face:pixels() do
        if pc.rgbaA(pt())>0 then
            local offset=round(math.max(0,(15-pt.y)/12)*tip)
            dot(art[6],pt.x+dx+offset,pt.y+dy,pt())
        end
    end
    for _,pair in ipairs({{1,1},{5,10}}) do
        local img=copy(ref,pair[1],rest)
        for pt in img:pixels() do
            if pc.rgbaA(pt())>0 then
                local lag=math.max(0,pt.y-14)/21
                dot(art[pair[2]],pt.x+dx+lag*swing,pt.y+dy,pt())
            end
        end
    end
    legs(art[3],j,d,sit,w,side)
    local coat=art[4]
    local mid=32+tx
    local profile=d==2 or d==6
    -- Repaint the hidden tunic below the original shoulders. Keep the
    -- original centre seam, belt, scarf knot, hem and travelling tails.
    stroke(coat,mid,25+ty,32,39+ty,6,INK)
    stroke(coat,mid,25+ty,32,39+ty,5,TEAL)
    span(coat,26,38+ty,13,BOOT)
    span(coat,26,39+ty,13,SHADOW)
    if not rear then span(coat,31,38+ty,3,BRASS) end
    for pt in body:pixels() do
        local x,y=pt.x,pt.y
        if pc.rgbaA(pt())>0 and y<42 then
            local tail=(profile or d%2==1) and (x-32)*side < -11
            if tail then
                dot(art[1],x+tx,y+ty+round(swing*math.min(1,(math.abs(x-32)-11)/10)),pt())
            elseif (math.abs(x-32)<7 or y<31 and math.abs(x-32)<10) and y>=20 then
                dot(coat,x+tx,y+ty,pt())
            end
        end
    end
    if w then
        art[5]:drawImage(trim,Point(tx,ty))
    elseif not rear then
        stroke(coat,mid-4,27+ty,mid+4,27+ty,1,RED)
        span(coat,mid-3,26+ty,4,BLUSH)
    end
    if sit then
        for n=4,5 do
            for pt in art[n]:pixels() do
                if pt.y>48 then pt(0) end
            end
        end
    end
    local a,b=round(j.handR[1]),round(j.handR[2])
    local c,e=round(j.handL[1]),round(j.handL[2])
    if write then
        local x,y=32+side*(profile and 10 or (rear and 9 or 5)),38+ty
        local u=round(2+2*sin(2*p))
        local v=round(1+cos(4*p))
        a,b=x+side*(u+2),y+v-2
        c,e=x-side*7,y+2
        journal(art[7],art[9],x,y,u,v,side,f/16)
    elseif sit then
        a,b=mid-side*2,46+round(sin(p))
        c,e=mid+side*2,b
    elseif raised then
        local reach=cast and math.max(0,1-math.abs(f-8)/4) or 0
        if d~=0 and d~=4 then a=a+side*(name=="Glyphs" and 4 or round(5*reach)) end
        if name=="Glyphs" then
            b=b-3
            if d==4 then a=math.min(24,a-7)
            elseif d~=0 then a=32+side*math.max(13,(a-32)*side) end
        end
        if d==0 then b=b-3 end
    end
    a=math.min(60,math.max(3,a))
    c=math.min(60,math.max(3,c))
    local back=rear and not sneak
    arm(art[(d==4 or sit and not rear) and 8 or 2],j,"L",c,e,w,not sneak and not write)
    arm(art[back and 2 or 8],j,"R",a,b,w,not sneak and not write)
    if rear and write then
        -- The book is held in front of the chest and seen edge-on from behind.
        art[2]:drawImage(art[7])
        art[2]:drawImage(art[9])
        art[7],art[9]=image(),image()
    end
    for i=1,10 do put(doc,i,k,art[i]) end
    return a,b
end

local function generate(who)
    local ref=app.open(refs.."/"..who..".aseprite")
    local doc=Sprite(64,64,ColorMode.RGB)
    for i,label in ipairs(layers) do
        local l=i==1 and doc.layers[1] or doc:newLayer()
        l.name=label
        if i==#layers then l.isVisible=false end
    end
    local tags={}
    local k=0
    for d=0,7 do
        for n,name in ipairs(names) do
            local start=k+1
            for f=0,sizes[n]-1 do
                k=k+1
                if k>1 then doc:newEmptyFrame(k) end
                doc.frames[k].duration=n<3 and .033 or (n==3 and .10 or .083)
                local j=paths[name][f+1][d+1]
                local a,b
                if n<3 then
                    local idx=d*132+(n==2 and 24 or 0)+f+1
                    for i,target in ipairs({1,4,5,6,10}) do put(doc,target,k,copy(ref,i,idx)) end
                    a,b=round(j.handR[1]),round(j.handR[2])
                else
                    a,b=paint(doc,ref,who=="Wren",d,k,name,f,j)
                end
                local mark=Image(1,1)
                mark:drawPixel(0,0,rgb("ff00ff"))
                doc:newCel(doc.layers[11],k,mark,Point(a,b))
            end
            table.insert(tags,{start,k,views[d+1].." "..name})
        end
    end
    for _,t in ipairs(tags) do doc:newTag(t[1],t[2]).name=t[3] end
    doc:saveAs(dir.."/"..who.."-actions.aseprite")
    doc:close()
    ref:close()
end

local function export(who)
    local doc=app.open(dir.."/"..who.."-actions.aseprite")
    local ref=app.open(refs.."/"..who..".aseprite")
    local sheet=Image(24*64,48*64,ColorMode.RGB)
    local samples=Image(8*64,11*64,ColorMode.RGB)
    assert(#doc.frames==1488 and #doc.tags==88)
    assert(not doc.layers[11].isVisible,"Hand socket must stay hidden")
    local anchors={}
    local k=0
    for d=0,7 do
        local slot=0
        for n,name in ipairs(names) do
            anchors[name]=anchors[name] or {}
            for f=0,sizes[n]-1 do
                k=k+1
                local mark=assert(doc.layers[11]:cel(k))
                table.insert(anchors[name],{mark.position.x,mark.position.y})
                local pic=image()
                pic:drawSprite(doc,k)
                local bounds=pic:shrinkBounds()
                assert(bounds.x>0 and bounds.y>0 and bounds.x+bounds.width<64 and bounds.y+bounds.height<64,
                    who.." "..views[d+1].." "..name.." "..f.." at "..bounds.x..","..bounds.y.." size "..bounds.width.."x"..bounds.height)
                if f==8 then samples:drawImage(pic,Point(64*d,64*(n-1))) end
                if n>2 then
                    sheet:drawImage(pic,Point(64*(slot%24),64*((slot//24)*8+d)))
                    slot=slot+1
                else
                    local expected=image()
                    expected:drawSprite(ref,d*132+(n==2 and 24 or 0)+f+1)
                    assert(pic:isEqual(expected),"Edit locomotion in the original field master")
                end
            end
        end
        assert(slot==144)
    end
    samples:saveAs(dir.."/"..who.."-poses.png")
    sheet:saveAs(dst.."/"..who:lower()..".png")
    local file=assert(io.open(dst.."/"..who:lower().."-hands.json","w"))
    file:write(json.encode(anchors),"\n")
    file:close()
    doc:close()
    ref:close()
end

for _,who in ipairs({"Kestrel","Wren"}) do
    if app.params.mode~="export" then generate(who) end
    export(who)
end
local done=assert(io.open(dir.."/paint.ok","w"))
done:write("Verified both action masters\n")
done:close()
