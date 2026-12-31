extends SceneTree
## Run against the actual streams and duel resolution, using a disposable journey.
const Sound := preload("res://field/soundscape.gd")
const Route := Sound.Route
var mix := Sound.new()
var r := Route.new()
var failures := 0
var checks := 0

func check(ok: bool, note: String) -> void:
    checks+=1
    if not ok:
        failures+=1
        push_error(note)

func _initialize() -> void:
    run.call_deferred()

func hear(dt:=1.) -> void:
    mix.tick(r,true,dt,null,false)

func run() -> void:
    root.add_child(mix)
    var day := r.journey.day
    day.bind_amulet()
    r.travel(Sound.TOWN)
    day.minutes=59.
    hear(.1)
    check(mix.town.playing and mix.town.volume_linear<Sound.LEVEL,"Arrival fades in")
    hear()
    check(not mix.bell.playing and mix.town.stream.loop,"No bell on arrival")
    day.spend(1.)
    hear(.1)
    var strike := mix.bell.get_stream_playback()
    check(mix.bell.playing and not mix.bell.stream.loop,"Single toll on the hour")
    hear(.1)
    check(strike==mix.bell.get_stream_playback() and mix.queued_hours==0,"No double toll")
    hear(4.)
    day.spend(60.)
    hear(1.)
    day.spend(58.)
    hear(4.)
    day.spend(68.)
    hear(.1)
    check(mix.queued_hours==1,"Long shift crosses two hours")
    hear(3.3)
    check(mix.queued_hours==0,"Space out missed strikes")
    r.travel("orchard_row")
    hear()
    day.minutes=839.9
    r.travel(Sound.TOWN)
    hear()
    day.spend(.1)
    hear(.1)
    check(mix.last_hour==24 and mix.bell_delay>3.,"Midnight still rings")
    r.travel(Route.Journey.HOLLOW)
    hear(.12)
    check(mix.town.playing and mix.town.volume_linear<Sound.LEVEL,"Town fades out")
    hear()
    check(not mix.town.playing and not mix.bell.playing,"No town sounds after departure")
    if ResourceLoader.exists(Sound.HOLLOW_THEME):
        check(mix.hollow.playing and mix.hollow.stream.loop,"Hollow theme plays")
    var facts := r.journey.facts
    facts[Route.Lessons.HUNT] = {"animal":1,"fork":0,"hint":"","last":0}
    hear()
    check(not mix.town.playing and not mix.hollow.playing and not mix.battle.playing and not mix.wildlife.playing,"Silent at first fork")
    hear(5.)
    check(mix.wildlife.playing and mix.wildlife.stream==Sound.OWL and mix.next_call>=7.,"Night call and gap")
    var call := mix.wildlife.get_stream_playback()
    hear(1.)
    check(call==mix.wildlife.get_stream_playback(),"Wait between calls")
    facts[Route.Lessons.HUNT].fork=Route.Lessons.FORKS
    check(Route.Hunt.start(r,true),"Start sword hunt")
    hear(.3)
    check(mix.battle.playing and mix.battle.stream.loop and not mix.wildlife.playing,"Combat replaces forest calls")
    var duel := r.duel
    r.exchange(3.)
    mix.tick(r,true,.2,duel,false)
    check(r.duel==null and mix.victory.playing and not mix.battle.playing and not mix.victory.stream.loop,"One victory on the killing cut")
    var coda := mix.victory.get_stream_playback()
    hear(.1)
    check(coda==mix.victory.get_stream_playback(),"Never replay a finished fight")
    mix.victory.stop()
    hear()
    check(not mix.victory.playing,"No fanfare on a restored result")
    facts[Route.Lessons.HUNT].reason="miss"
    mix.tick(r,true,.1,null,true)
    check(not mix.victory.playing,"A missed shot stays quiet")
    facts[Route.Lessons.HUNT].reason="hit"
    mix.tick(r,true,.1,null,true)
    check(mix.victory.playing,"A landed shot gets the win cue")
    facts.erase(Route.Lessons.HUNT)
    r.battle(Route.Duel.SENTRY)
    hear()
    check(mix.battle.playing and not mix.victory.playing,"New encounter interrupts the jingle")
    r.exchange(13.)
    hear()
    check(day.ending!="" and not mix.battle.playing and not mix.victory.playing,"No win for a fallen hero")
    mix.free()
    # Give AudioServer time to finish releasing the stopped streams.
    await create_timer(.45).timeout
    print("Soundscape checks: ",checks,", failures: ",failures)
    quit(1 if failures else 0)
