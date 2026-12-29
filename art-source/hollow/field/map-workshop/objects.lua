-- One 80 x 64 cell per prop. Origins sit at (40,56).
local src,game,dir=app.params.src,app.params.game,app.params.dir
local out=game.."/field/workshop/"
local path=src.."/Objects.aseprite"
local names={"amulet","roots","log","cap","gills","glass","pulse","slate","tablet","track","rush","hoof","bough","chips","flake","grain","fruit","book","bell","herbs","sheaf","fish","anvil","swallow","orders","folio","slips","tally","apple","bowl","pennon"}
local ix,iy,im
local rgb=app.pixelColor.rgba
local ink,shade,oak,bark,honey,gilt,cream,white="251b29","482434","744332","af6433","ebac58","ffda70","fff2ba","fffaf2"
local dark,olive,green,lime="163339","365632","80a83a","ccde57"
local function color(c)
  return rgb(tonumber(c:sub(1,2),16),tonumber(c:sub(3,4),16),tonumber(c:sub(5,6),16),tonumber(c:sub(7,8),16) or 255)
end
local function dot(x,y,c) im:drawPixel(ix+math.floor(x+.5),iy+math.floor(y+.5),color(c)) end
local function bar(x,y,w,h,c)
  for j=y,y+h-1 do for i=x,x+w-1 do dot(i,j,c) end end
end
local function oval(x,y,w,h,c)
  for j=-h,h do
    local k=math.floor(math.sqrt(1-j*j/h/h)*w+.45)
    bar(x-k,y+j,k*2+1,1,c)
  end
end
local function line(x,y,a,b,c,thick)
  local n=math.max(1,math.abs(x-a),math.abs(y-b))
  for i=0,n do
    local u,v=x+(a-x)*i/n,y+(b-y)*i/n
    if thick then oval(u,v,thick,thick,c) else dot(u,v,c) end
  end
end
local function leaf(x,y,a,b,m,l)
  line(x,y,a,b,dark,2)
  line(x,y,a,b,m,1)
  line((x+a)/2,(y+b)/2-1,a,b-1,l)
end
local function moss(x,y,n)
  for i=1,n do
    local a,b=x+math.random(-10,10),y+math.random(-2,2)
    oval(a,b,3,2,olive)
    bar(a-2,b-1,4,1,green)
    dot(a-2,b-2,lime)
  end
end
local function gem(x,y,r)
  oval(x,y,r+2,r+2,ink)
  oval(x,y,r+1,r+1,honey)
  oval(x,y,r,r,"1a4d69")
  oval(x,y-1,r-1,r-1,"40bed1")
  bar(x-2,y-2,3,2,white)
  line(x+1,y+2,x+2,y,cream)
end

local function nature(id)
  if id=="amulet" then
    moss(0,-2,12)
    for i=-9,8 do dot(i,-16+math.floor(5*math.cos(i/6)),cream) end
    gem(0,-6,4)
  elseif id=="roots" then
    for i=-2,2 do
      local x=i*14
      line(-3,-35,4*i,-20,ink,6)
      line(4*i,-20,x,-3,ink,5)
      line(4*i,-21,x,-4,oak,4)
      line(4*i-3,-23,x-2,-4,bark,2)
      line(4*i-3,-24,x-1,-6,honey)
      moss(x,-3,4)
    end
    moss(-2,-34,20)
    moss(-8,-26,9)
  elseif id=="log" or id=="bough" then
    local birch=id=="log"
    line(-27,-3,23,-16,ink,6)
    line(-27,-4,23,-17,birch and "ac9783" or bark,5)
    line(-27,-6,23,-19,birch and "fce9bd" or honey,3)
    for i=-24,21,5 do
      local y=math.floor(-10-i*.26)
      bar(i,y+(i%3)*2-4,3,2,oak)
    end
    line(-2,-13,6,-24,ink,2)
    line(-2,-14,6,-24,cream,1)
    oval(-26,-4,6,6,shade)
    oval(-26,-4,5,5,honey)
    oval(-26,-4,3,3,bark)
    oval(-26,-5,2,1,gilt)
    moss(18,-12,8)
    moss(-14,-3,7)
  elseif id=="cap" or id=="gills" then
    local silver=id=="gills"
    for i=0,1 do
      local x,y=i*9-4,i*4-13
      bar(x-2,y,6,13-i*4,shade)
      bar(x-1,y,3,12-i*4,cream)
      oval(x,y,8-i,6-i,ink)
      oval(x,y-1,7-i,5-i,silver and "778ca9" or "b74638")
      oval(x-1,y-3,5-i,3-i,silver and "dce9df" or "ff9665")
      bar(x-3,y-5,3,2,white)
      if silver then
        for a=-4,4,2 do line(x+a,y+2,x+math.floor(a/2),y+4,white) end
      else bar(x,y-3,3,2,oak) end
    end
  elseif id=="glass" or id=="pulse" or id=="rush" or id=="sheaf" then
    local n=id=="rush" and 21 or 11
    for i=1,n do
      local x,a=math.random(-n,n),math.random(-11,11)
      local y=math.random(-20,-9)-(id=="rush" and 12 or 0)
      if id=="sheaf" then x=math.floor(a/3) end
      if id=="glass" then leaf(x,0,a+x,y,"32a48e","a5f5d1")
      elseif id=="sheaf" then leaf(x,0,a+x,y-4,bark,gilt)
      else leaf(x,0,a+x,y,green,lime) end
      if (id=="rush" and i%4==0) or id=="sheaf" then
        line(a+x,y,a+x-1,y-7,oak,2)
        line(a+x,y-1,a+x-1,y-7,id=="rush" and bark or honey,1)
        line(a+x-1,y-4,a+x-2,y-8,gilt)
      end
    end
    if id=="pulse" then
      for i=-1,1 do
        oval(i*5,-3,4,4,shade)
        oval(i*5,-4,3,3,"e45449")
        bar(i*5-2,-6,3,2,"ffe0a0")
      end
    elseif id=="sheaf" then bar(-11,-8,23,3,shade) bar(-10,-7,20,1,"ee5546") end
  elseif id=="slate" or id=="tablet" then
    bar(-16,-21,33,22,ink)
    bar(-15,-20,31,19,"536071")
    bar(-14,-19,28,15,"859490")
    bar(-12,-17,25,11,"414560")
    bar(-11,-16,23,9,"64727c")
    bar(-14,-21,28,2,"cec186")
    for i=-1,1,2 do
      line(0,-15,7*i,-11,gilt,1)
      line(0,-8,7*i,-11,cream)
    end
    if id=="slate" then line(2,-21,-3,-11,ink,1) line(-3,-11,1,-1,ink,1) end
  elseif id=="track" or id=="hoof" then
    for i=-1,1 do
      local x,y=i*10,(i%2)*4-6
      for k=-1,1,2 do
        oval(x+2*k,y+1,2,4,honey)
        oval(x+2*k,y,2,4,"653c31")
        if id=="track" then bar(x-2,y+5,6,2,shade) end
      end
    end
  elseif id=="chips" or id=="flake" then
    for i=1,6 do
      local x,y=math.random(-14,14),math.random(-6,1)
      local r=id=="chips" and 2 or 5
      oval(x,y,r,r-1,"384056")
      oval(x,y-2,r-1,r-1,"abbaba")
      line(x-r+2,y-2,x+1,y-r,white)
      if r>2 then line(x-2,y-5,x+3,y-2,gilt) end
    end
  end
end

local patterns={
  book={".......#.......","####...#...####","#####..#..#####","#...#######...#","#.##...#...##.#","#....#.#.#....#","#.##...#...##.#","#......#......#","####...#...####","....#######...."},
  bell={".....##.....","....####....","...######...","..###..###..","..##...###..","..##...###..",".##########.","############","............",".....##....."},
  herbs={".......##..",".##...###..",".###.###...","..####...##","....#..####","##..#.###..","#######....","..###......","...##......","..##......."},
  fish={".....####....","#..########..","############.","###.#####.###","############.","#..########..",".....####....",".......##...."},
  anvil={".......###...","#############",".###########.","..#########..",".....####....",".....####....","....######...","...########.."},
  swallow={"#..........#.","##........##.","####....####.","#####..#####.","..########..#","....########.","......###....",".....##.#....","....#...#...."}
}
local function trade(id)
  local pattern=patterns[id]
  if pattern then
    local cloth=({fish="155071",bell="922f2d",herbs="205338",swallow="235685",book="334069",anvil="6d322e"})[id]
    bar(-18,-32,37,32,ink)
    bar(-17,-31,35,29,bark)
    bar(-16,-30,33,27,gilt)
    bar(-15,-29,31,25,cloth)
    bar(-20,-34,41,4,shade)
    bar(-19,-33,39,2,honey)
    for y,row in ipairs(pattern) do
      for x=1,#row do
        if row:sub(x,x)=="#" then bar(2*x-#row-2,y*2-#pattern-18,2,2,y<6 and cream or gilt) end
      end
    end
    for k=-1,1,2 do bar(k*15,-32,2,2,white) end
  elseif id=="fruit" or id=="grain" or id=="apple" then
    for i=1,19 do
      local x,y=math.random(-17,17),math.random(-13,-3)
      oval(x,y,4,4,shade)
      oval(x,y-1,3,3,id=="grain" and honey or "c83830")
      bar(x-2,y-3,2,2,id=="grain" and cream or "ff9454")
      if id~="grain" then bar(x+1,y-5,3,2,lime) end
    end
    bar(-21,-4,43,6,oak)
    bar(-21,-4,43,2,honey)
  elseif id=="pennon" then
    for k=0,27 do
      local w=math.min(10,27-k)
      bar(-w-1,k-30,2*w+3,1,shade)
      bar(-w,k-30,2*w+1,1,k%9==0 and "a02c31" or "bb3431")
    end
    for k=-1,1,2 do line(k*5,-25,0,-11,cream,1) end
    bar(-13,-31,27,2,honey)
  elseif id=="bowl" then
    oval(0,-3,12,5,ink)
    oval(0,-5,11,5,bark)
    oval(0,-6,11,4,honey)
    oval(0,-6,9,3,"b44328")
    bar(-6,-7,5,2,gilt)
    line(5,-5,14,-17,shade,1)
    line(5,-6,14,-18,honey)
  else
    for k=-1,1,2 do
      local x=k*9
      bar(x-9,-18,19,18,shade)
      bar(x-8,-18,17,16,honey)
      bar(x-8,-17,16,13,cream)
      for j=0,3 do bar(x-6,j*3-15,math.random(6,13),1,bark) end
    end
    if id=="orders" or id=="slips" then
      line(10,-8,15,4,shade,1)
      oval(10,-6,5,5,shade)
      oval(10,-7,4,4,"cc2825")
      bar(8,-9,3,2,gilt)
    else line(13,-8,20,-24,ink,1) line(16,-16,21,-25,white,2) end
  end
end
local function build()
  math.randomseed(34)
  local d=Sprite(640,256)
  d.layers[1].name="Contact"
  local ground=Image(640,256)
  im=ground
  for i,id in ipairs(names) do
    ix,iy=(i-1)%8*80+40,((i-1)//8)*64+56
    if i<=15 and id~="amulet" then oval(0,-1,i==3 and 30 or 13,4,"17112562") end
  end
  d.cels[1].image=ground
  for k,group in ipairs({"Hollow","Bellhollow","Bandit camp"}) do
    im=Image(640,256)
    for i,id in ipairs(names) do
      ix,iy=(i-1)%8*80+40,((i-1)//8)*64+56
      if k==(i<16 and 1 or (i<25 and 2 or 3)) then
        if k==1 or id=="sheaf" then nature(id) else trade(id) end
      end
    end
    local l=d:newLayer()
    l.name=group
    d:newCel(l,1,im)
  end
  d:saveAs(path)
  return d
end
local function main()
  local d=app.params.rebuild=="yes" and build() or assert(app.open(path))
  local sheet=Image(640,256)
  sheet:drawSprite(d,1)
  sheet:saveAs(out.."objects.png")
  local f=assert(io.open(out.."objects.json","w"))
  f:write(json.encode(names))
  f:close()
  d:close()
end
local ok,err=xpcall(main,debug.traceback)
local f=assert(io.open(dir.."/result.txt","w"))
f:write(ok and "OK" or tostring(err))
f:close()
