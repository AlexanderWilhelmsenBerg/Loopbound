# Tower artwork prompts

Mode: built-in ImageGen.

## tower-exterior

```text
A single isolated original ominous medieval wizard tower for a top-down pixel-art game, on a truly transparent PNG background. Landscape 3:2 canvas. This same image will be used whole on a region map and cropped to the ground storey for the visit, so give the lower half a particularly distinct readable design. Center the silhouette horizontally, make it broad from x=26% to x=74%, and let it rise from y=92% at its footing to y=7% at its summit. A squat massively flared bedrock plinth with broad dark chipped steps and a centered imposing sealed arch standing on the ground. Wide plain dark slate stone panels on BOTH sides of the door for gameplay glyph overlays. Tall octagonal ribbed shaft with uneven dark slate blocks and one narrow slit, non-identical buttresses, crown of pointed worn stone. Orthographic three-quarter elevated game view, north-up front façade, dimensional stepped stone. Game-ready chunky closely clustered pixel art, slate gray, charcoal, old bronze, hints of muted green sap stains, upper-left lighting. True transparent alpha surrounding the silhouette, without any landscape, ground plane, cast shadow, lettering, people, markings, light or glyphs. Distinct original structure with very readable base and door at small scale.
```

## vane-study

```text
Make a 3:2 landscape top-down orthographic cutaway room backdrop for Loopbound, crafted in chunky granular 32-pixel tile game sprite style, crisp staircase edges. Show the entire single square stone room, elevated overhead with a short back wall and short sides, no front wall. A private scholar's somber medieval workspace inside a sinister tall tower. Dark charcoal blue-gray rectangular stone floor, upper wall lined with shallower warm worn-oak bookcases, pinned faded paper, rows of books. On the left third around x=35% and y=44% a sturdy large study desk with papers, open codex and one subdued amber candle. On the far right, instruments and rolled parchment on a short table. Empty traversable floor from bottom center to desk. Amber local candlelight and gently cold slate ambient lighting, believable readable stone textures and aged honey wood. Center the composition and fill the 3:2 frame edge-to-edge with room architecture and floor, no borders or margins. No humans, text, glyphs, visible magic, overlays, foreground obstacles, labels or lettering. Original environment art; unified restrained palette and simple clusters legible on a mobile screen.
```

## ritual-chamber

```text
Make a 3:2 landscape backdrop depicting a full sinister medieval tower ritual room for Loopbound. Orthographic overhead three-quarter top-down handmade pixel tile game art, close-up 32-pixel tile texture, quiet slate blue-gray and muted charcoal stone with tiny orange wall lights, entirely original. A symmetric roughly octagonal room, with readable foreshortened back wall and low side walls, floor visible across the center, entrance gap at bottom center. Architectural geometry fills the canvas, no blank margin. EXACT composition requirement: a single prominent low rectangular solid slate sacrificial stone pedestal in the geographic middle of the room, oriented horizontally with long axis left to right. Its absolutely empty flat TOP surface should span approximately x=40% to x=60% and y=44% to y=55% of the image, with room to overlay a small prone sprite. Low chipped pedestal sides beneath its top. The large floor around the pedestal is empty so the game can overlay separately animated glyphs around it. Space for a standing sorcerer to the right of the pedestal at about x=68% y=56%; open walkable approach from bottom center. A single inactive copper mechanical instrument against the upper right wall. No figures, silhouettes of people, runes, glyphs, circles, magical energy, lettering, or UI. Cool muted pixel clusters, brighter shape separation in center, shadow falling away toward edges.
```

## vane-sprite

```text
One small isolated pixel sprite of a medieval human wizard for a top-down game on a truly transparent background. One person standing, front facing slightly toward lower left with a three-quarter elevated camera from above. A pragmatic older scholar, salt-gray hair, weathered face, charcoal-brown long fitted robe with subdued antique gold trim and a single narrow wine-colored sash. Empty hands and no hat or staff. Intense expression and restrained posture, alert and controlled. Original art. Render with unmistakable 24-pixel-tall sprite appearance enlarged via blocky nearest-neighbor edges, very economical pixel clusters, not an illustration, no gradients, consistent thick dark stepped outline, visible head and full boots. Tight upright centered sprite, foot fully visible, very small transparent padding around the silhouette. No scenery, floor, cast shadow, text, objects or decorations around the person.
```

## Tower cast

The full-size generated sources are in `art-previews/tower-characters`. The
game uses transparent 32 × 56 standing cells and 64 × 24 lying cells in
`src/ui/art/tower`. The two villagers supply both protagonist variants and
the opposite captive variant within the tower.

### vane-standing

```text
Use case: stylized-concept, one full-body production pixel-art sprite for Loopbound's orthographic overhead medieval RPG. The attached Aldous Vane sprite is the style, rendering and proportion reference: compact 48 game-pixel height, dark stepped outline, head about one quarter to one third of height, restrained color ramps, crisp square pixel clusters, visible top of head and shoulders as in an elevated camera, facing slightly screen-left while largely front-facing. Full body with boots and hands in frame. Neutral standing idle pose. One centered figure, true transparent alpha, no ground, backdrop, shadow outside figure, illumination flare, floor, text, weapons or additional figures. Readable at 48 pixels tall. The reference is also the identity. Create the final standing Aldous Vane, the reserved older scholar: angular face, swept salt-gray hair, short gray beard and tired stern eyes. Closely follow the black-brown full-length robes with antique gold trim and the muted burgundy sash. Make the silhouette and facial features consistent with the reference, with a measured alert stance and relaxed empty hands. The character is a believable human scholar, neither monster nor court king.
```

### wren-standing

```text
Use case: stylized-concept, one full-body production pixel-art sprite for Loopbound's orthographic overhead medieval RPG. The attached Aldous Vane sprite is the style, rendering and proportion reference: compact 48 game-pixel height, dark stepped outline, head about one quarter to one third of height, restrained color ramps, crisp square pixel clusters, visible top of head and shoulders as in an elevated camera, facing slightly screen-left while largely front-facing. Full body with boots and hands in frame. Neutral standing idle pose. One centered figure, true transparent alpha, no ground, backdrop, shadow outside figure, illumination flare, floor, text, weapons or additional figures. Readable at 48 pixels tall. Create Wren, a fully clothed teenage country girl, an orchard worker. Use the reference's pixel construction and camera but give Wren her own slim ordinary proportions and younger face. Short chestnut-brown bob with a tiny simple tie behind one ear, brown eyes, worn muted moss-green wool tunic over a cream undershirt with ochre collar scarf, brown short boots and a simple belt, charcoal-brown trousers. No jewelry or amulet. Clear warm colors and grounded practical clothing.
```

### kestrel-standing

```text
Use case: stylized-concept, one full-body production pixel-art sprite for Loopbound's orthographic overhead medieval RPG. The attached Aldous Vane sprite is the style, rendering and proportion reference: compact 48 game-pixel height, dark stepped outline, head about one quarter to one third of height, restrained color ramps, crisp square pixel clusters, visible top of head and shoulders as in an elevated camera, facing slightly screen-left while largely front-facing. Full body with boots and hands in frame. Neutral standing idle pose. One centered figure, true transparent alpha, no ground, backdrop, shadow outside figure, illumination flare, floor, text, weapons or additional figures. Readable at 48 pixels tall. Create Kestrel, a fully clothed teenage country boy, an orchard worker. Use the reference's pixel construction and camera but give him a younger face and ordinary slim proportions. Dark brown tousled short hair, worn muted teal-green wool tunic over a warm off-white undershirt with a restrained rust-red collar cloth, brown boots, charcoal trousers, small leather belt. No jewelry or amulet. Grounded practical clothing with a recognizable red accent.
```

### wren-prone and kestrel-prone

Each pose was generated separately from its matching standing sprite.

```text
Use case: identity-preserve pose edit. Convert the attached fully clothed original teenage orchard worker pixel-art character into ONE transparent sprite of that exact same character lying flat on their back on an invisible horizontal plane, viewed from directly overhead as a top-down RPG object. Reposition the body into a horizontal resting pose, head to the LEFT and boots to the RIGHT, body and legs nearly straight along screen x, face visible upward. Both arms down close along the torso, one forearm slightly bent. Match exactly the hair shape and hue, the tunic, neck scarf color, sleeve cuffs, belt, trousers, boots, proportions, and crisp economical 48-game-pixel blocky style. Quiet still expression with eyes closed, natural posture, no wounds. The silhouette should be at most 42% as high as it is wide, including both boots and the hair. Fill a 3:2 landscape frame with breathing room and true transparent alpha, no other object. No stand, armor, illustration, background, pedestal, restraints, glow, text, scenery, outline outside the body's contour or extra poses.
```
