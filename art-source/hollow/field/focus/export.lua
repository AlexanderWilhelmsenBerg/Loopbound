-- From the repository root run aseprite -b --script art-source/hollow/field/focus/export.lua
-- A column is a frame, a row is a character. Preserve the transparent heel margins.
local function bake(name, destination, columns, rows)
  local s = app.open("art-source/hollow/field/focus/" .. name .. ".aseprite")
  assert(s.width == 64 and s.height == 64 * rows and #s.frames == columns)
  local atlas = Image(64 * columns, s.height, ColorMode.RGB)
  for i, frame in ipairs(s.frames) do
    atlas:drawSprite(s, frame.frameNumber, Point(64 * (i - 1), 0))
  end
  atlas:saveAs("games/hollow/field/" .. destination .. "/" .. name .. ".png")
  s:close()
end
bake("neighbours", "residents", 6, 12)
bake("clasp", "story", 13, 2)
