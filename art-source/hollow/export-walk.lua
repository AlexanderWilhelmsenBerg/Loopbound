-- Batch-export the visible cels of a finished, tagged walk for Godot.
-- The locked 3D reference remains editable in the source file.
local doc = assert(app.sprite, "Open a walk document first")
local out = assert(app.params["out"], "Set out to a new PNG path")
assert(not app.fs.isFile(out), "Choose a new PNG path")
local dirs = {"N", "NE", "E", "SE", "S", "SW", "W", "NW"}
local size, steps = 64, 24
assert(doc.width == size and doc.height == size and doc.colorMode == ColorMode.RGB)
assert(#doc.frames == #dirs * steps and #doc.tags == #dirs)
local atlas = Image(steps * size, #dirs * size, ColorMode.RGB)
for row, direction in ipairs(dirs) do
  local start = 1 + (row - 1) * steps
  local tag = doc.tags[row]
  assert(tag.name == "Walk " .. direction and tag.fromFrame.frameNumber == start and
    tag.toFrame.frameNumber == start + steps - 1, "Check tag for " .. direction)
  local millis = 0
  for i=0,steps-1 do
    local n = start + i
    local cel = Image(size, size, ColorMode.RGB)
    cel:drawSprite(doc, n)
    local rect = cel:shrinkBounds()
    assert(rect.width > 0 and rect.height > 0 and rect.x > 0 and rect.y > 0
      and rect.x + rect.width < size and rect.y + rect.height < size,
      "Empty or clipped frame " .. n)
    atlas:drawImage(cel, Point(i * size, (row - 1) * size))
    millis = millis + math.floor(doc.frames[n].duration * 1000 + 0.5)
  end
  assert(millis == 800, "Check timing for " .. direction)
end
atlas:saveAs(out)
print("Exported all " .. #doc.frames .. " frames to " .. out)
