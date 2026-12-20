-- Aseprite batch script. Keep the Godot capture intact below a clean paint layer.
local path = assert(app.params["sheet"], "Specify the source sheet")
local output = assert(app.params["out"], "Specify a new .aseprite path")
assert(not app.fs.isFile(output), "Refusing to replace an existing working file")
local atlas = assert(Image{ fromFile=path }, "Cannot open sheet")
local headings = { "N", "NE", "E", "SE", "S", "SW", "W", "NW" }
local size, steps = 64, 24
assert(atlas.width == steps*size and atlas.height == #headings*size, "Expected 24 x 8 sprite cells")
local doc = Sprite(size, size, ColorMode.RGB)
local art = doc.layers[1]
art.name = "Godot render"
app.transaction(function()
  for row=1,#headings do
    local start = (row - 1) * steps + 1
    for i=0,steps-1 do
      local number = start + i
      if number > 1 then doc:newEmptyFrame(number) end
      -- 33, 34, 33 milliseconds, exactly 800 ms per heading.
      doc.frames[number].duration = (i % 3 == 1) and 0.034 or 0.033
      local rect = Rectangle(i*size, (row-1)*size, size, size)
      doc:newCel(art, number, Image(atlas, rect), Point(0,0))
    end
  end
  -- Adding a frame next to an existing tag can extend it. Tag only the final timeline.
  for row, name in ipairs(headings) do
    local start = (row - 1) * steps + 1
    doc:newTag(start, start+steps-1).name = "Walk " .. name
  end
  art.isEditable = false
  local paint = doc:newLayer()
  paint.name = "Pixel polish"
end)
doc:saveAs(output)
print("Saved " .. #doc.frames .. " frames, " .. #doc.tags .. " tags")
