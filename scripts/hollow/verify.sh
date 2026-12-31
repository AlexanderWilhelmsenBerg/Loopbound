#!/usr/bin/env bash
# Use one imported project, a clean user directory and the real Compatibility renderer.
set -euo pipefail
game=games/hollow
mkdir -p review/logs
node scripts/hollow/art.mjs check
node scripts/hollow/vale.mjs --check
node art-source/hollow/field/schools/bake.mjs --check
node art-source/hollow/field/east.mjs --check
node art-source/hollow/field/greenroads/buildings.mjs --check
node art-source/hollow/field/greenroads/ground.mjs --check
node art-source/hollow/field/greenroads/bake.mjs --check
node art-source/hollow/field/check-layout.mjs
node art-source/hollow/field/check-quests.mjs

check() {
  local label=$1 expected=$2
  shift 2
  local log="review/logs/$label.log"
  echo "::group::$label"
  timeout 240 godot --path "$game" "$@" 2>&1 | tee "$log"
  echo "::endgroup::"
  if ! grep -Fq "$expected" "$log" || grep -Eq 'SCRIPT ERROR:|^ERROR:|SHADER ERROR:' "$log"; then
    echo "::error::$label did not finish cleanly"
    exit 1
  fi
  echo "- Passed $label" >> "$GITHUB_STEP_SUMMARY"
}

echo '## Godot field checks' >> "$GITHUB_STEP_SUMMARY"
check import 'loading_editor_layout' --headless --import
check forest 'Forest Path relief' --headless --script "$PWD/art-source/hollow/field/forest-relief.gd" -- --check
check voices 'Voice text checked' --headless --script "$PWD/scripts/hollow/voices.gd" -- "$PWD/review/voices.jsonl"

# Replay the district brush in scratch space. Never overwrite the submitted
# assets, even if their collisions or the exported positions are stale.
scratch=$(mktemp -d "$RUNNER_TEMP/placement.XXXXXXXX")
check sources 'District sources exported:' --headless \
  --script "$PWD/art-source/hollow/field/districts.gd" -- "$scratch" "$PWD" sources
{
  node art-source/hollow/field/districts.mjs "$scratch" --audit
  node scripts/hollow/placement.mjs "$scratch"
} 2>&1 | tee review/logs/placement.log
check paintings 'District paintings, journal maps and atlas verified' --headless \
  --script "$PWD/art-source/hollow/field/districts.gd" -- "$scratch" "$PWD" verify
echo '- Passed district placement and export checks' >> "$GITHUB_STEP_SUMMARY"
check forest-walk 'at yew' --headless --script "$PWD/art-source/hollow/field/forest-path.gd" -- "$scratch/forest-walk" --walk
check forest-glade 'at windfall_caps' --headless --script "$PWD/art-source/hollow/field/forest-path.gd" -- "$scratch/forest-glade" --hidden
check forest-cut 'at cut_stool' --headless --script "$PWD/art-source/hollow/field/forest-path.gd" -- "$scratch/forest-cut" --cut
check field-tour 'Act I field tour failures: 0' --headless --script "$PWD/art-source/hollow/field/living-paths.gd"
check streets 'Bellhollow workshop checked' --headless \
  --script "$PWD/scripts/hollow/bellhollow-editor.gd" -- --check

check motion 'Motion: 8 headings' --headless --script res://verify.gd
check studio 'Action studio checked' --headless --script res://action_studio/verify.gd
for suite in authoring traces journey teachers east greenroads autosave practice soundscape field maps districts actions; do
  case "$suite" in
    authoring) expected="Authoring checks, failures: 0";;
    traces) expected="Field route failures: 0";;
    journey) expected="Adventure checks:";;
    teachers) expected="Teacher checks:";;
    east) expected="Aether Gate checks:";;
    greenroads) expected="Greenroads checks:";;
    autosave) expected="Autosave checks:";;
    practice) expected="Skill and clock checks:";;
    soundscape) expected="Soundscape checks:";;
    field) expected="Hollow checks complete.";;
    maps) expected="Map workshop checks:";;
    districts) expected="Wren and district failures:";;
    actions) expected="West gate and journal failures:";;
  esac
  check "$suite" "$expected" --headless --script "res://field/verify_$suite.gd"
done
for suite in architecture world light waterways; do
  size=640x360
  case "$suite" in
    architecture) expected="Bellhollow perspective checks"; size=1280x720;;
    world) expected="Village, sky and woodland failures:";;
    light) expected="Lighting failures:";;
    waterways) expected="Waterway failures";;
  esac
  check "$suite" "$expected" --resolution "$size" --audio-driver Dummy --disable-vsync --script "res://field/verify_$suite.gd"
done

check tour 'Captured 6 Hollow scenes' --resolution 640x360 --audio-driver Dummy --disable-vsync \
  --fixed-fps 15 --write-movie "$RUNNER_TEMP/tour.avi" --script "$PWD/scripts/hollow/tour.gd" -- "$PWD/review"
ffmpeg -nostdin -v error -i "$RUNNER_TEMP/tour.avi" -vf 'scale=1280:720:flags=neighbor' \
  -an -c:v libx264 -crf 19 -pix_fmt yuv420p -movflags +faststart review/Hollow.mp4
test "$(ffprobe -v error -select_streams v:0 -show_entries stream=nb_frames -of csv=p=0 review/Hollow.mp4)" -ge 144
node scripts/hollow/compare.mjs review
