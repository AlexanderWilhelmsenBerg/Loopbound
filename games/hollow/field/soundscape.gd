extends Node
## Audio follows the field simulation. Nothing here advances the game clock,
## draws gameplay random numbers or writes to a save.
const Route := preload("res://field/route.gd")
const HOLLOW_THEME := "res://field/music/amulet_hollow.ogg"
const TOWN := Route.Journey.Streets.TOWN
const LEVEL := .4
const WARBLER := preload("res://field/music/warbler.ogg")
const TRILL := preload("res://field/music/trill.ogg")
const OWL := preload("res://field/music/owl.ogg")
const BOAR := preload("res://field/music/boar.ogg")

var hollow := AudioStreamPlayer.new()
var town := AudioStreamPlayer.new()
var battle := AudioStreamPlayer.new()
var victory := AudioStreamPlayer.new()
var bell := AudioStreamPlayer.new()
var wildlife := AudioStreamPlayer.new()
var rng := RandomNumberGenerator.new()
var next_call := -1.
var last_hour := -1
var queued_hours := 0
var bell_delay := 0.
var interrupted := false

func _ready() -> void:
    for player in [hollow,town,battle,victory,bell,wildlife]:
        add_child(player)
    if ResourceLoader.exists(HOLLOW_THEME):
        hollow.stream = load(HOLLOW_THEME)
    town.stream = preload("res://field/music/village_bellhollow.ogg")
    battle.stream = preload("res://field/music/battle.ogg")
    for track in [hollow,town,battle]:
        if track.stream: track.stream.loop = true
    victory.stream = preload("res://field/music/victory.ogg")
    victory.volume_linear = .44
    bell.stream = preload("res://field/music/tower.ogg")

func pause_audio(value: bool) -> void:
    interrupted = value
    for player in [hollow,town,battle,victory,bell,wildlife]:
        if player.stream: player.stream_paused = value

func fade(player: AudioStreamPlayer, goal: float, dt: float, seconds: float) -> void:
    if not player.stream: return
    if not player.playing:
        if goal<=0.: return
        player.volume_linear = 0.
        player.play()
    var current := player.volume_linear
    if is_equal_approx(current,goal): return
    var level := move_toward(current,goal,dt*LEVEL/seconds)
    if level<=0.: player.stop()
    else: player.volume_linear = level

# Only count hours crossed in town. A long job can cross two boundaries.
# Space the strikes instead of stacking them or replaying missed hours on arrival.
func tower(day: Route.Day, here: bool, dt: float) -> void:
    if not here:
        last_hour = -1
        bell_delay = 0.
        queued_hours = 0
        fade(bell,0.,dt,.25)
        return
    var hour := floori((day.START+day.minutes)/60.)
    if last_hour>=0 and hour!=last_hour:
        var crossed := hour-last_hour
        if crossed<0 and not day.anchored: crossed+=24
        queued_hours+=maxi(0,crossed)
    last_hour = hour
    bell_delay = maxf(0.,bell_delay-dt)
    if queued_hours>0 and bell_delay==0.:
        queued_hours-=1
        bell.volume_linear = .54
        bell.play()
        bell_delay = 3.2

func forest(j: Route.Journey, hunting: bool, dt: float) -> void:
    if not hunting:
        next_call = -1.
        if wildlife.playing: wildlife.stop()
        return
    if next_call<0.: next_call = rng.randf_range(2.0,4.5)
    next_call-=dt
    if next_call>0.: return
    var phase := j.day.phase()
    var night := phase<.24 or phase>.8
    var trail: Dictionary = j.facts[Route.Lessons.HUNT]
    var call := OWL if night else (WARBLER if rng.randf()<.5 else TRILL)
    if Route.Hunt.animal(trail).id=="boar" and trail.fork>=4 and rng.randf()<.45:
        call = BOAR
    wildlife.stream = call
    wildlife.pitch_scale = rng.randf_range(.9,1.08)
    wildlife.volume_linear = rng.randf_range(.29,.44)
    wildlife.play()
    next_call = rng.randf_range(7.,15.)

func tick(r: Route, active: bool, dt: float, previous: Route.Duel, arrow: bool) -> void:
    if interrupted: return
    var j := r.journey
    var live := active and j.day.ending==""
    var fighting := live and r.duel!=null
    var hunting := live and Route.Lessons.HUNT in j.facts
    var trail: Dictionary = j.facts.get(Route.Lessons.HUNT,{})
    # Wait for a resolved encounter. Dropping one bandit still ends in defeat.
    var won := previous!=null and previous!=r.duel and previous.result=="victory" and previous.foe!=Route.Duel.BANDIT
    if not live or fighting:
        if victory.playing: victory.stop()
    elif won or (arrow and trail.get("reason")=="hit"):
        victory.play()
    var quiet: bool = hunting and not fighting and trail.get("phase")!="result"
    if quiet and victory.playing: victory.stop()
    forest(j,quiet,dt)
    tower(j.day,live and j.area==TOWN,dt)
    var exploring := live and not fighting and not hunting and not victory.playing
    var out := .14 if fighting or hunting or victory.playing else .8
    var town_level := .23 if bell_delay>1.4 else LEVEL
    fade(hollow,LEVEL if exploring and r.in_hollow() else 0.,dt,.8 if exploring else out)
    fade(town,town_level if exploring and j.area==TOWN else 0.,dt,.8 if exploring else out)
    fade(battle,LEVEL if fighting else 0.,dt,.14 if live else .5)
