-- Build layered district plans, clearing paintings and a field object sheet.
-- Defaults to the edited masters. Pass refresh=yes to reproject technical layers.
local staging, src, game = app.params.dir, app.params.src, app.params.game
local dest = game.."/field/workshop/"
local rebuild = app.params.rebuild=="yes"
local refresh = app.params.refresh=="yes"
local projected = {["Quarter scale ground"]=true,["Surface reference"]=true,
  ["Elevation"]=true,["Approaches"]=true,["Prop origins"]=true,
  ["Footpath and verge"]=true,["Footing"]=true,["Water"]=true}
local rgb, red, green, blue, alpha = app.pixelColor.rgba, app.pixelColor.rgbaR, app.pixelColor.rgbaG, app.pixelColor.rgbaB, app.pixelColor.rgbaA
local function read(path)
  local f=assert(io.open(path,"rb"))
  local data=f:read("*all")
  f:close()
  return json.decode(data)
end
local function image(path)
  return assert(Image{fromFile=path..".png"},path)
end
local function layer(doc,title,im,visible)
  local l=doc:newLayer()
  l.name=title
  doc:newCel(l,1,im)
  l.isVisible=visible
end
local function paint(doc,name)
  local im=Image(doc.width,doc.height)
  for _,l in ipairs(doc.layers) do
    if l.name==name then
      local cel=assert(l:cel(1),name)
      im:drawImage(cel.image,cel.position)
      return im
    end
  end
  error("Missing "..name)
end
local function master(key,create)
  local path=src.."/"..key..".aseprite"
  if not rebuild and not refresh then return assert(app.open(path)) end
  local doc=create()
  if refresh and not rebuild then
    local original=assert(app.open(path))
    assert(original.width==doc.width and original.height==doc.height,key.." changed size")
    for _,l in ipairs(original.layers) do
      if projected[l.name] then
        local c=assert(l:cel(1))
        c.image=paint(doc,l.name)
        c.position=Point(0,0)
      end
    end
    doc:close()
    doc=original
  end
  doc:saveAs(path)
  return doc
end
local function dot(im,x,y,c)
  x,y=math.floor(x+.5),math.floor(y+.5)
  if x>=0 and y>=0 and x<im.width and y<im.height then im:drawPixel(x,y,c) end
end
local function plan(key,objects)
  local doc=master(key,function()
    local input=staging.."/"..key
    local art=image(input.."-paint")
    local w,h=art.width,art.height
    local d=Sprite(w,h)
    d.layers[1].name="Quarter scale ground"
    d.cels[1].image=art
    local height=image(input.."-relief")
    local roads=image(input.."-roads")
    local grade,trail,markers=Image(w,h),Image(w,h),Image(w,h)
    for px in grade:pixels() do
      local x,y=px.x,px.y
      local v=red(height:getPixel(x,y))
      px(rgb(v,v,v))
      if red(roads:getPixel(x,y))>0 then trail:drawPixel(x,y,rgb(255,201,94,183)) end
    end
    layer(d,"Elevation",grade,false)
    layer(d,"Surface reference",image(input.."-mask"),false)
    layer(d,"Approaches",trail,true)
    for _,o in ipairs(objects) do
      for i=-4,4 do
        dot(markers,o[2]/4+i,o[3]/4,rgb(245,255,255))
        dot(markers,o[2]/4,o[3]/4+i,rgb(245,255,255))
      end
    end
    layer(d,"Prop origins",markers,true)
    return d
  end)
  paint(doc,"Elevation"):saveAs(dest..key.."-relief.png")
  doc:close()
end

local function hash(x,y)
  local n=(x*374761393+y*668265263) & 0xffffffff
  n=((n ~ (n>>13))*1274126177) & 0xffffffff
  return ((n ~ (n>>16)) & 255)/255
end
local function clamp(v) return math.min(255,math.max(0,math.floor(v))) end
local function clearing(trail)
  local key=trail.patch
  local doc=master(key,function()
    local raw=assert(app.open(src.."/"..key..".png"))
    raw:resize(768,512)
    local art=Image(raw.cels[1].image)
    raw:close()
    local input=staging.."/"..key
    local floor,wet,verge=image(input.."-floor"),image(input.."-pool"),image(input.."-verge")
    local w,h=floor.width,floor.height
    assert(w==trail.size[1] and h==trail.size[2])
    local d=Sprite(w,h)
    local track,glade,feet,water,leaf=Image(w,h),Image(w,h),Image(w,h),Image(w,h),Image(w,h)
    local shift=w-768
    for px in track:pixels() do
      local x,y=px.x,px.y
      local u=x-shift
      local salt=hash(x,y)
      local scatter=(hash(x//3,y//2)-.5)*12+(hash(x//7,y//6)-.5)*10
      local depth=red(verge:getPixel(x,y))
      local flow=red(wet:getPixel(x,y))>0
      local open=red(floor:getPixel(x,y))>0
      if open then feet:drawPixel(x,y,rgb(223,91,49)) end
      if flow then water:drawPixel(x,y,rgb(68,199,249)) end
      if depth>0 then
        -- Bare earth at the centre, grass, then a broken fringe of leaves.
        local mix=depth+scatter
        local value=math.floor(18*(salt-.5)+scatter*1.3+14*math.sin(.1*x+.05*y))
        local r,g,b=51,87,42
        if mix>72 then r,g,b=185,136,77
        elseif mix>59 then r,g,b=118,122,48
        elseif mix>41 then r,g,b=80,118,49 end
        if salt>.96 and mix<72 then r,g,b=172,181,59 end
        local entrance=key=="mere" and 719-y or x-53
        local fade=clamp((entrance+scatter+14)*3.7)
        if mix>71 and hash(x//4,y//2)>.936 then value=value-24 end
        px(rgb(clamp(r+value),clamp(g+value),clamp(b+value*.5),math.min(fade,clamp((mix-15)*7))))
        if mix<62 then leaf:drawPixel(x,y,rgb(144,211,88)) end
      end
      if u>=0 and y<512 then
        local c=art:getPixel(u,y)
        local edge=math.min(u,767-u,y,511-y)
        local fade=clamp((edge+scatter-6)*5)
        local r,g,b=red(c),green(c),blue(c)
        if g>r and g>b and not flow and g>84 then leaf:drawPixel(x,y,rgb(144,211,88)) end
        glade:drawPixel(x,y,rgb(clamp(r*.93),clamp(g*.90),clamp(b*.97+4),fade))
      end
    end
    d.layers[1].name="Footpath and verge"
    d.cels[1].image=track
    layer(d,"Glade",glade,true)
    layer(d,"Footing",feet,false)
    layer(d,"Water",water,false)
    layer(d,"Wind",leaf,false)
    return d
  end)
  local art=paint(doc,"Footpath and verge")
  art:drawImage(paint(doc,"Glade"))
  art:saveAs(dest..key..".png")
  local floor,water,wind=paint(doc,"Footing"),paint(doc,"Water"),paint(doc,"Wind")
  local mask=Image(doc.width,doc.height)
  for px in mask:pixels() do
    local x,y=px.x,px.y
    local wet=alpha(water:getPixel(x,y))
    local foot=alpha(floor:getPixel(x,y))
    assert(wet==0 or foot==0,"Water on the trail")
    px(rgb(foot,wet,alpha(wind:getPixel(x,y))))
  end
  mask:saveAs(dest..key.."-mask.png")
  doc:close()
end

local function main()
  local data=read(game.."/field/areas.json")
  local anchors=read(((rebuild or refresh) and staging.."/" or dest).."anchors.json")
  for _,k in ipairs({"amulet_hollow","village_bellhollow","bandit_camp"}) do plan(k,anchors[k]) end
  for _,trail in pairs(data.amulet_hollow.trails) do clearing(trail) end
  if rebuild or refresh then
    local f=assert(io.open(dest.."anchors.json","w"))
    f:write(json.encode(anchors))
    f:close()
  end
end
local ok,err=xpcall(main,debug.traceback)
local f=assert(io.open(staging.."/result.txt","w"))
f:write(ok and "OK" or tostring(err))
f:close()
