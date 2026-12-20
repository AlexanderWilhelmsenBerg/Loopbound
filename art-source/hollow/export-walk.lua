-- Export the finished motion library. Direction is the inner atlas row.
local doc = assert(app.sprite, "Open Kestrel.aseprite first")
local out = assert(app.params["out"], "Set out to a new PNG path")
assert(not app.fs.isFile(out), "Choose a new PNG path")
local dirs = {"N", "NE", "E", "SE", "S", "SW", "W", "NW"}
local clips = {{"Walk",24}, {"Run",18}, {"WalkStart",12}, {"WalkStopL",15},
  {"WalkStopR",15}, {"RunStart",12}, {"RunStopL",18}, {"RunStopR",18}}
local size, steps, cols = 64, 132, 22
assert(doc.width == size and doc.height == size and doc.colorMode == ColorMode.RGB)
assert(#doc.frames == #dirs * steps and #doc.tags == #dirs * #clips)
local atlas = Image(cols * size, #dirs * size * (steps // cols), ColorMode.RGB)
for row, direction in ipairs(dirs) do
  local offset = 0
  for index, clip in ipairs(clips) do
    local start = (row - 1) * steps + offset + 1
    local tag = doc.tags[(row - 1) * #clips + index]
    assert(tag.name == clip[1] .. " " .. direction and tag.fromFrame.frameNumber == start
      and tag.toFrame.frameNumber == start + clip[2] - 1, "Check tag at " .. start)
    for i = 0, clip[2] - 1 do
      local n = start + i
      local cel = Image(size, size, ColorMode.RGB)
      cel:drawSprite(doc, n)
      local rect = cel:shrinkBounds()
      assert(rect.width > 0 and rect.height > 0 and rect.x > 0 and rect.y > 0
        and rect.x + rect.width < size and rect.y + rect.height < size,
        "Empty or clipped frame " .. n .. " (" .. tag.name .. ")")
      local pose = offset + i
      atlas:drawImage(cel, Point((pose % cols) * size, (pose // cols * #dirs + row - 1) * size))
      local ms = math.floor(doc.frames[n].duration * 1000 + 0.5)
      assert(ms == (i % 3 == 1 and 34 or 33), "Check timing at frame " .. n)
    end
    offset = offset + clip[2]
  end
  assert(offset == steps, "Clip lengths do not match the atlas")
end
atlas:saveAs(out)
print("Exported all " .. #doc.frames .. " frames to " .. out)
