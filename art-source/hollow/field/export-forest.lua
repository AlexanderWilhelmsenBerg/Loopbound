-- Export the painted ground, individual trees and their common art/collision origins.
-- Invoke in batch with --script-param source=.../Hollow.aseprite --script-param out=.../field.
local src = assert(app.params.source, "Supply the source Aseprite file")
local out = assert(app.params.out, "Supply the field directory")
local doc = assert(app.open(src))
assert(doc.width == 3840 and doc.height == 2304 and #doc.frames == 1)
local trees, floor
for _, layer in ipairs(doc.layers) do
  if layer.name == "Trees" then trees = layer end
  if layer.name == "Forest floor" then floor = layer end
end
assert(trees and trees.isGroup and floor, "Missing Trees group or Forest floor")
local size, root, cols = Size(224,208), Point(112,180), 3
local rows = math.ceil(#trees.layers / cols)
local atlas = Image(size.width*cols, size.height*rows, ColorMode.RGB)
local code = {
  "extends RefCounted",
  "## Exported with the tree atlas from Hollow.aseprite. Move the cels in Aseprite.",
  "const CELL := Vector2i(224, 208)",
  "const PIVOT := Vector2i(112, 180)",
  "const COLUMNS := 3",
  "const ROOTS := ["
}
for i,layer in ipairs(trees.layers) do
  local cel = assert(layer:cel(1), "Missing tree cel for "..layer.name)
  local sx, sy = layer.data:match("^(%d+),(%d+)$")
  assert(sx and sy, "Set layer User Data to the local root x,y for "..layer.name)
  assert(layer.isVisible and layer.opacity == 255 and cel.opacity == 255, "Hidden or faded tree "..layer.name)
  local localRoot = Point(tonumber(sx),tonumber(sy))
  local pos = cel.position + localRoot
  local offset = root - localRoot
  assert(offset.x >= 4 and offset.y >= 0 and offset.x+cel.image.width <= size.width-4
    and offset.y+cel.image.height <= size.height, "Tree exceeds the atlas cell for "..layer.name)
  local cell = Point((i-1)%cols*size.width, ((i-1)//cols)*size.height)
  atlas:drawImage(cel.image, cell + offset)
  code[#code+1] = string.format("    Vector2(%d, %d), # %s",pos.x,pos.y,layer.name)
end
code[#code+1] = "]"
-- Optional refresh after regenerating the procedural underpainting. Only
-- update the backing layer, preserving the brushwork and all tree cels.
if app.params.refresh then
  local input = assert(app.open(app.params.refresh.."/ground.png"))
  assert(input.width == doc.width and input.height == doc.height)
  local image = Image(doc.spec)
  image:drawSprite(input,1)
  input:close()
  floor.isEditable = true
  floor:cel(1).image = image
  floor.isEditable = false
  doc:saveAs(src)
end
trees.isVisible = false
local ground = Image(doc.spec)
ground:drawSprite(doc,1)
trees.isVisible = true
assert(ground:saveAs(out.."/ground.png"))
assert(atlas:saveAs(out.."/crown.png"))
local file = assert(io.open(out.."/forest.gd","wb"))
file:write(table.concat(code,"\n").."\n")
file:close()
print("Exported "..#trees.layers.." root anchors and tree cels")
