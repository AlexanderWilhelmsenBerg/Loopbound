extends RefCounted
## One clock for the live rig, painted atlas and manual transport.
## Clip lengths exclude closing keys. Loop frame zero is left heel strike.

const FPS := 30
const COLUMNS := 22
const CLIPS := {
    "Walk": 24, "Run": 18, "WalkStart": 12, "WalkStopL": 15, "WalkStopR": 15,
    "RunStart": 12, "RunStopL": 18, "RunStopR": 18,
}
const POSES := 132
const REST := 16
const DEMO_FRAMES := 2 * REST + CLIPS["WalkStart"] + 2 * CLIPS["Walk"] + CLIPS["WalkStopL"] \
    + CLIPS["RunStart"] + 3 * CLIPS["Run"] + CLIPS["RunStopL"]
const AUTO := "Auto"
const IDLE := "Idle"

var clip := IDLE
var frame := 0
var request := AUTO
var next_gait := "Walk"
var remaining := 0
var history: Array[Array] = []

static func offset(name: String) -> int:
    var start := 0
    for key in CLIPS:
        if name == key:
            return start
        start += CLIPS[key]
    assert(false, "Unknown clip " + name)
    return -1

static func clip_at(index: int) -> String:
    for key in CLIPS:
        if index < CLIPS[key]:
            return key
        index -= CLIPS[key]
    return ""

static func cell(index: int, heading: int) -> Vector2i:
    return Vector2i(index % COLUMNS, floori(float(index) / COLUMNS) * 8 + heading)

func pose() -> int:
    return offset("WalkStart") if clip == IDLE else offset(clip) + frame

func begin(name: String) -> void:
    clip = name
    frame = 0

# Distance from the hips to a planted boot along the authored start/stop.
static func reach(running: bool, tick: int) -> float:
    return (7.5 if running else 6.5) * pow(maxf(0, tick / 12.0), 4 if running else 2)

static func pace(running: bool) -> float:
    return 45.0 / 18 if running else 26.0 / 24

# Field movement may resume during a stop or change gait at heel strike.
# Match the planted foot unless the feet have already come together.
func resume_field() -> void:
    if request not in ["Walk", "Run"] or not clip.contains("Stop"):
        return
    var lead := reach(clip.begins_with("Run"), 12 - frame)
    if lead < 1.0:
        begin(request + "Start")
        return
    var right := clip.ends_with("R")
    var run := request == "Run"
    begin(request)
    # Account for ground already covered while braking.
    frame = maxi(0, roundi((reach(run, 12) - lead) / pace(run)))
    if right:
        frame += CLIPS[request] >> 1

func choose_field(command: String) -> void:
    choose(command)
    resume_field()

# The authored first step travels 6.5 pixels on a quadratic curve. Sample
# the poses nearest six equal distances so the planted foot stays put at
# normal walking speed. The rig viewer still visits all twelve source cels.
const FIELD_START := {
    "WalkStart": [5, 7, 8, 10, 11, 12],
    # Preserve the forward lean, skip the near-stationary run wind-up.
    "RunStart": [8, 10, 11, 12]
}

func next_field_frame() -> int:
    if clip in FIELD_START:
        for target in FIELD_START[clip]:
            if target > frame: return target
    return frame + 1

func advance_field() -> void:
    var ticks := next_field_frame() - frame
    for i in ticks:
        advance()
    resume_field()

func choose(command: String) -> void:
    request = command
    if clip == IDLE:
        frame = 0
        if request in ["Walk", "Run"]:
            begin(request + "Start")
    elif clip in ["Walk", "Run"]:
        if command == AUTO:
            remaining = CLIPS[clip] * 2
        else:
            check_plant()

func check_plant() -> void:
    if frame != 0 and frame * 2 != CLIPS[clip]:
        return
    if (request == AUTO and remaining <= 0) or (request != AUTO and request != clip):
        next_gait = "Run" if clip == "Walk" else "Walk"
        begin(clip + ("StopL" if frame == 0 else "StopR"))

func back() -> void:
    if history.is_empty():
        if request != AUTO:
            return
        for i in DEMO_FRAMES:
            advance()
    var saved: Array = history.pop_back()
    clip = saved[0]
    frame = saved[1]
    request = saved[2]
    next_gait = saved[3]
    remaining = saved[4]

func advance() -> void:
    if clip == IDLE and request == IDLE:
        return
    history.append([clip, frame, request, next_gait, remaining])
    if history.size() > DEMO_FRAMES:
        history.pop_front()
    frame += 1
    if clip == IDLE:
        if request == AUTO and frame >= REST:
            begin(next_gait + "Start")
        elif request in ["Walk", "Run"]:
            begin(request + "Start")
        else:
            frame = mini(frame, REST)
        return
    if clip in ["Walk", "Run"]:
        frame %= CLIPS[clip]
        remaining -= 1
        check_plant()
    elif frame == CLIPS[clip]:
        if clip.ends_with("Start"):
            begin(clip.trim_suffix("Start"))
            remaining = CLIPS[clip] * (2 if clip == "Walk" else 3)
            check_plant()
        else:
            begin(IDLE)
