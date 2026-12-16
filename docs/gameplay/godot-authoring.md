# Loopbound authoring workspace

Open [project.godot](../../tools/godot/project.godot) in Godot 4 and run the
project. Godot runs the authoring interface. The game itself still uses the
existing web engine, including the build that runs in BookWave.

## Start

Install the repository dependencies with `npm ci`. Use the current standard
Godot 4 editor. The workspace was tested with Godot 4.8.

Run `npm run editor` from the repository root. The launcher finds Godot on
PATH or in the local `tools/godot/.bin` directory. You can also set
`GODOT_BIN` to the full executable path. Set `LOOPBOUND_NODE` if opening the Godot project
directly and Node is outside PATH.

## Workspaces

| Workspace | What it edits |
| --- | --- |
| Maps | Bellhollow’s Tiled layers, tiles, PNG objects, discovery markers, residents, lights and effects. Drag Hollow markers or world route pins. Edit Hollow survey polygons as data. |
| Planning overlay | Bellhollow waypoints, paths and boundaries. The overlay stays in the Godot project and is excluded from the shipped game. |
| Quests | Journal objectives, introduction rules, item sources and quest story. Use the story packs to edit actions, event triggers, effects, clues and regions. |
| Dialogue | Existing conversations, speakers, choices and loop variants. Add lines or start a new dialogue, then connect it to an event. |
| Balance | Global loop clocks, scaling, survival and mastery numbers. World position and mastery mappings are also editable. Action records show their base durations. |
| Characters | Existing cast recipes and a preview of the shared idle layers. Swap parts or copy a recipe under a new ID. Existing map and dialogue rules control where an actor appears. |
| Interface | Colours, heading and body fonts, title art, menu background, panel texture and navigation icons. Save to preview these in the game. |
| Assets and Sources | Browse the art that ships with Loopbound and the available source art. Import PNG map objects or menu images and fonts. Inspect and open code-authored content in the system editor. |

Use the search box to narrow the left panel. Select a field in the tree, enter
a value, then choose **Apply field**. Use **Edit as JSON** for whole objects,
conditions or arrays. For a new child, select a list or object, enter the new
value as JSON, then choose **Add child**. **Save and validate** or **Ctrl+S**
writes the document only after its checks pass. Reload if another tool has
changed the file since you opened it.

The Journal editor shows the resolved quest. Save to store the fields you
change. A quest keeps its ID. Changes to a quest's objectives replace that
quest's objective list. Story notes and source guidance can be edited
independently.

Use **Add story note** for a witnessed event or retained clue. Set `when`
to the conditions the protagonist must meet before reading that note, or use
a `topic` reference to reuse the text of a learned journal entry. Use
**Add item source** to record directions for a resource. Add an action or
region to let the player jump there, and gate details about its location with
the discovery they depend on.

An objective's action supplies the live method costs. Use `supplies` on the
objective for items to gather ahead of a later hand-off. Use `method` when an
objective explicitly directs the player to one of several methods. The
journal displays preparation and source guidance above story. Change the
underlying action or event to change its actual rules. See
[the quest and journal conventions](../../CONTENT_AUTHORING.md).

## Map workflow

Select a layer, then choose the tile brush, a point or an image. The atlas picker
shows the tiles assigned to the layer. Right-click a painted cell to pick its
tile. Select and drag an object to move it. Its inspector includes coordinates,
discovery properties and action links. The active layer controls what you can
select. Use the wheel or zoom buttons to zoom, and hold the middle mouse button
or Space while dragging to pan.

Bellhollow uses the same `.tmj` in both editors. Discovery IDs, actor IDs and
the single player entrance are validated against Loopbound's runtime loader.
For an asset pack, open **Assets** and choose its collection in the sidebar.
Select a PNG and choose **Place in Bellhollow**. The editor copies that
individual PNG into the map artwork, selects a visible artwork layer, and
opens the placement tool. Click on the map and save to place it. Use the
search field to filter by filename or folder. Complete atlases remain in the
collection for preview or Tiled use.

You can also import a PNG from disk through **Assets** and choose it from
**Artwork to place** on the map. Keep the source license with imported art.
Other maps retain their existing authored systems. Hollow
tree cover and the tower scene can be opened from **Sources**.

## Preview and existing tools

The top buttons open the game, Content Studio and the cast workshop on local
port 4829. This browser origin keeps authoring playtest saves separate from a
normal preview or BookWave save. Choose a character the first time you open
Content Studio on this origin. Content Studio's temporary overrides still work.
Use **Reset to repository JSON** there before checking a saved Godot edit.

While an action runs, use **+ Queue** to schedule a local task or **+5** to
repeat it five times. Choose a method first. The queue belongs to this loop
and stops if a step becomes unavailable. Learned sentry sequences list both
steps underneath the button that runs them together.

Copy a cast look between the two tools through the same recipe fields. The
browser workshop still owns the manual idle timing preview. Change the compiler
timings and regenerate the player sprites when you want the new timing baked
into the game.

## Scripted editing

The editor and command line use the same validation and save path.

    npm run author -- catalog
    npm run author -- get src/content/balance.json
    npm run author -- check
    npm run author -- request edit.json

A request file contains a command and the document revision returned by
`get`. Paths in edit operations use JSON keys and numeric list indexes.

```json
{
  "command": "save",
  "path": "src/content/balance.json",
  "revision": "<revision from get>",
  "operations": [
    { "action": "set", "path": ["timeScale"], "value": 60 }
  ]
}
```

Use `value` instead of `operations` to submit a whole document. Use
`checkEdit` in place of `save` to validate without writing. Import a local
asset with `{"command":"import","source":"<absolute path>","target":"menu"}`;
use `village` for PNG objects. The result gives the repository-relative path.
The importer refuses to replace an existing file.

Run `npm run editor -- --headless --script res://verify.gd` for the Godot
smoke check. Use `npm test` and `npm run test:e2e` for game acceptance.
