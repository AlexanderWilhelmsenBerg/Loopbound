-- Keep Kestrel's feet at (32,56) and the two props at their painted origins.
local doc = assert(app.sprite)
local path = assert(app.params.out, "Supply a destination PNG path")
local clips = {{"Search",36},{"Pack flap",6},{"Lid",10},{"Copper wrist guard",1},{"Sleeve",1},{"Lift latch",9}}
assert(doc.width == 64 and doc.height == 64 and #doc.frames == 63 and #doc.tags == #clips)
local sheet = Image(9*64,7*64,ColorMode.RGB)
local index = 0
for i,clip in ipairs(clips) do
  local tag = doc.tags[i]
  assert(tag.name == clip[1] and tag.fromFrame.frameNumber == index+1
    and tag.toFrame.frameNumber == index+clip[2], "Check "..clip[1])
  for j=1,clip[2] do
    local pose = Image(64,64,ColorMode.RGB)
    pose:drawSprite(doc,index+1)
    local r = pose:shrinkBounds()
    assert(not pose:isEmpty() and r.x>0 and r.y>0 and r.x+r.width<64
      and r.y+r.height<64, "Empty or clipped frame "..(index+1))
    sheet:drawImage(pose,Point(index%9*64,index//9*64))
    index = index+1
  end
end
sheet:saveAs(path)
print("Exported "..index.." frames")
