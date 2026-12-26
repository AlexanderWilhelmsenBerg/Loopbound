extends SceneTree
## Run with --headless --path games/hollow --script res://action_studio/verify.gd
const Actor := preload("res://action_studio/actor.gd")
const Spell := Actor.Spell
var failures := 0
var samples := 0

func _initialize() -> void:
    review.call_deferred()

func check(ok: bool, why: String) -> void:
    if not ok:
        failures += 1
        push_error(why)

func inspect_actor(actor: Actor) -> void:
    var bank: Image = Actor.ACTIONS[actor.person].get_image()
    var field: Image = Actor.FIELD[actor.person].get_image()
    check(bank.get_size() == Vector2i(1536, 3072), "Action atlas dimensions")
    var regions := {}
    for key in Actor.POSES:
        actor.pose = key
        var count := actor.count()
        check(Actor.HANDS[actor.person].data[key].size() == 8 * count, key + " sockets")
        for d in 8:
            actor.heading = d
            var seen := {}
            for i in count:
                actor.seek(i / actor.rate())
                check(actor.frame == i, key + " key index")
                var rect := Rect2i(actor.body.region_rect)
                var id := Vector3i(rect.position.x, rect.position.y, int(key in Actor.EXTRA))
                check(not regions.has(id), "Repeated cell " + str(id))
                regions[id] = true
                var src := bank if key in Actor.EXTRA else field
                var cel := src.get_region(rect)
                var bounds := cel.get_used_rect()
                check(bounds.size.y > 29 and Rect2i(1, 1, 62, 62).encloses(bounds), key + " bounds")
                check(Rect2i(0, 0, 64, 64).has_point(Vector2i(actor.socket(i) + actor.PIVOT)), key + " hand")
                seen[hash(cel.get_data())] = true
                samples += 1
            check(seen.size() >= 4, key + " frozen view " + str(d))
            actor.seek(actor.duration())
            check(actor.frame == 0, key + " loop")

func review() -> void:
    var studio := preload("res://action_studio/studio.tscn").instantiate()
    root.add_child(studio)
    studio.toggle()
    for lead in studio.leads:
        lead.clear_spells()
        inspect_actor(lead)
    studio.choose("Write", 5)
    var actor: Actor = studio.leads[0]
    studio.seek(0.46)
    var rect := actor.body.region_rect
    var hand := actor.hand
    for school in Spell.TYPES:
        studio.set_fx(school)
        for i in Spell.TYPES[school].size():
            studio.change_variant(i)
            var fx: Spell = actor.spells[0]
            check(fx.variant == i and fx.school == school, "Picker mismatch")
            check(actor.body.region_rect == rect and actor.hand == hand, "Effect changed writing")
            check(fx.get_index() < actor.body.get_index() and fx.front.z_index > 0, "Spell depth")
            check(fx.hand == hand, "Hand disconnected")
            await process_frame
    studio.settings[0].value = 77
    studio.settings[1].value = 169
    studio.settings[2].value = 42
    var layer: Spell = actor.spells[0]
    check(is_equal_approx(layer.hue_degrees, 77) and is_equal_approx(layer.size_factor, 1.69), "Colour and scale")
    check(is_equal_approx(layer.modulate.a, 0.42), "Intensity")
    actor.add_spell("Life")
    check(actor.spells.size() == 2 and actor.body.region_rect == rect, "Stacked VFX")
    studio.set_fx("None")
    check(actor.spells.is_empty() and actor.body.region_rect == rect, "Clear FX")
    studio.set_fx("Glyphs", 2)
    studio.pick_motion("Walk")
    check(actor.spells[0].school == "Glyphs" and actor.spells[0].variant == 2, "Custom choice lost")
    studio.reset()
    studio.choose("Life", 4)
    studio.seek(0.0)
    var low := actor.body.position.y
    studio.seek(actor.duration() * 0.5)
    check(actor.body.position.y < low and actor.shadow.position == Vector2.ZERO, "Life hover")
    studio.choose("Evocation", 2)
    studio.seek(7.0 / 12.0)
    var origin := actor.hand
    studio.seek(14.0 / 12.0)
    check(actor.spells[0].release == origin and actor.hand != origin, "Recoil dragged projectile")
    studio.settings[1].value = 180
    for heading in [2, 6]:
        studio.turn(heading)
        for lead in studio.leads:
            var shot: Spell = lead.spells[0]
            var tip: Vector2 = lead.position + (shot.release + shot.aim * 60) * lead.scale
            var pad: float = 17 * shot.size_factor * lead.scale.x
            check(tip.x > pad and tip.x < 1024 - pad, "Clipped maximum fireball")
    check(samples == 2976, "Sample count")
    print("Action studio checked %s samples, %s failures." % [samples, failures])
    quit(1 if failures else 0)
