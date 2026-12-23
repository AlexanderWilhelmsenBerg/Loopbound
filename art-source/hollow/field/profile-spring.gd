extends SceneTree
## Run with a display, VSync off and no other game instances. See the
## Hollow README. Frame intervals include scheduling and rendering. They
## are not isolated GPU timings. The water texture sizes exclude the
## viewport buffers, which remain allocated in both passes.
const Field := preload("res://field/hollow.tscn")
var g = Field.instantiate()

func _initialize() -> void:
    run.call_deferred()

func report(label: String, samples: Array) -> void:
    samples.sort()
    print(label," N=",samples.size()," median_us=",samples[floori(samples.size()*.5)]," p95_us=",samples[floori(samples.size()*.95)])

func run() -> void:
    if DisplayServer.get_name()=="headless":
        push_error("The spring benchmark needs a display.")
        quit(1)
        return
    g.start_at_camp=true
    root.add_child(g)
    g.set_process(false)
    g.set_process_unhandled_input(false)
    g.spray.filled=true
    g.route.arrive(Vector2(3104,1118),0)
    g.refresh()
    for i in 10: await RenderingServer.frame_post_draw
    var flow=g.spray.flow
    print("points=",flow.cells.size()," foam=",flow.foam.size())
    var bytes := 0
    for file in ["spring","cascade","basin_bed","basin_cells","basin_depth"]:
        var img: Image=load("res://field/water/"+file+".png").get_image()
        bytes+=img.get_data_size()
        print(file," ",img.get_size()," ",img.get_format()," ",img.get_data_size())
    print("texture bytes ",bytes)
    var samples: Array=[]
    # Discard 50 ticks including the initial warmup. Each measured
    # advance performs one tick, advects foam and uploads the new field.
    for i in 410:
        var begin := Time.get_ticks_usec()
        flow.advance(1.+float(i)/flow.HZ,g.land.rings,g.spray.TOP_LEFT)
        if i>=50: samples.append(Time.get_ticks_usec()-begin)
    report("live physics",samples)
    var live :=  []
    var held :=  []
    var timers :=  []
    # Alternate two live and two held passes. All use the same 60 Hz
    # scenery poses. On held passes the ordinary unchanged-time guard
    # keeps the previous spring buffers while the field still renders.
    for phase in [true,false,false,true]:
        var start := Time.get_ticks_usec()
        for i in 165:
            var t := 14.+i/60.
            g.elapsed=t
            if not phase: g.spray.water_clock=t
            var begin := Time.get_ticks_usec()
            g.refresh()
            if phase and i>24: timers.append(Time.get_ticks_usec()-begin)
            await RenderingServer.frame_post_draw
            var now := Time.get_ticks_usec()
            if i>24:
                if phase: live.append(now-start)
                else: held.append(now-start)
            start=now
    report("field refresh",timers)
    report("render active 60 Hz playback",live)
    report("render cached spring 60 Hz playback",held)
    g.free()
    quit()
