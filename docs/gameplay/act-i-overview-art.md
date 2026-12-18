# Act I overview map

The Act I overview uses a generated autumn terrain image with no identifiable locations baked in. The SVG blends cropped landmarks from the existing local area illustrations into that terrain as the corresponding regions are discovered. The routes and tap controls remain separate and readable above the art. Do not use a full local map as a miniature if it would give away a separate local discovery (the Hollow spring, for example). Put new point coordinates in the Act I overview layout and keep the local, travel and lore representations independent.

The source terrain is 1536 × 1024. The compressed terrain asset adds about 0.7 MiB; existing local WebPs are reused, not bundled twice. Before adding a large asset set, check the assembled BookWave package against its compressed/expanded size and file-count limits.

Use the clearing, field, ridge or water mask to match each crop to the nearby terrain. Their feathered edges fade into the base without flattening the landmarks into it. Color and footprints are presentational; trails, selections and discovery still come from the route graph.
