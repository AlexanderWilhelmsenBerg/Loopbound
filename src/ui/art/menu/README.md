# Menu assets

Import textures and fonts from the Godot workspace. The game uses the relative
paths in `src/content/ui-theme.json`. An empty path uses the default art or
font. Keep attribution and license details with any third-party asset you add.

## Loopbound navigation

The six transparent 32 × 32 PNGs in `imported/` were generated as one atlas
with the built-in ImageGen tool and exported as individual sprites. The theme
assigns them to World, Routes, Schools, Mastery, Journal and Settings.

### ImageGen prompt

> Create one usable production sprite-sheet asset for Loopbound, an understated medieval-fantasy pixel-art RPG. Six standalone inventory-scale nav glyphs on true transparent alpha, neatly centered in a precise grid of 3 equal columns by 2 equal rows across a landscape canvas. Row 1: a timber-and-stone village gateway with grass, a folded parchment map with trail, a carved violet rune tablet. Row 2: a brass hourglass with sand, a closed leather journal with a quill, a medieval iron cog with a brass hub. Each cell has a single compact object and ample clear padding, identical visual weight. Make silhouettes immediately readable at 24px. Native 32x32 style with hard square pixel edges, clusters of deliberate pixel steps, curled parchment and hammered metal suggested with muted terracotta, antique gold, cream, moss, graphite and a hint of purple. Light from upper left. No text, numbers, border, frame, effects, blur, glows, shadows on the transparent area or background. This is a reusable sprite atlas on transparency, no decorative layout.
