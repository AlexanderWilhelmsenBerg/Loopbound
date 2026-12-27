extends Node2D
## Field-only direction. The actor owns art, sockets, hover and spell clocks.
const Actor := preload("res://action_studio/actor.gd")
const Route := preload("res://field/route.gd")
const Gate := Route.Gate
const Light := preload("res://field/field_light.gd")
var leads: Array[Actor] = []
var lighting: Light
var writing := 0.0

func _ready() -> void:
    for i in 2:
        var lead := Actor.new()
        lead.person = i
        lead.playing = false
        lead.draw.connect(shade.bind(lead))
        add_child(lead)
        lead.hide()
        leads.append(lead)

func shade(lead: Actor) -> void:
    lighting.cast_shadows(lead,Vector2.ZERO,lead.position,lead.body.texture,
        lead.body.region_rect,-lead.body.position)

func set_pose(lead: Actor, pose: String, at: Vector2, heading: int, t: float, variant := 0,
        target := Vector2.INF) -> void:
    lead.show()
    lead.position = at.round()
    lead.heading = heading
    if lead.pose!=pose or (not lead.spells.is_empty() and lead.spells[0].variant!=variant):
        lead.clear_spells()
        lead.pose = pose
        if pose in Actor.Spell.TYPES:
            lead.add_spell(pose,variant)
    if not lead.spells.is_empty():
        lead.spells[0].target = target - lead.position
    lead.seek(t)
    lead.queue_redraw()

func cross(lead: Actor, gate: Gate, time: float, who: int) -> void:
    var at := gate.heels(who,time)
    if not gate.magic:
        var direction: int = gate.steps.heading if who==0 else 0
        var gait := "Sneak" if gate.steps.quiet else "Walk"
        set_pose(lead,gait,at,direction,gate.steps.distance/39. if gate.moving else 0.)
        clip_door(lead,at)
        return
    var cast := time - gate.cast_start(who)
    var step := time - gate.crossing_time(who)
    if gate.magic and cast>=0 and cast<Gate.CAST_TIME:
        set_pose(lead,"Evocation",at,7,cast,who,Gate.BRAZIER)
    else:
        var direction := 0
        if step<0:
            direction = 1 if who==0 else 7
        elif step<0.98:
            if who==1: direction = 7
            elif gate.magic: direction = 1
        set_pose(lead,"Sneak",at,direction,maxf(0,step))
    clip_door(lead,at)

func clip_door(lead: Actor, at: Vector2) -> void:
    # Reuse the painted lintel as the foreground. Clip the passing sprite
    # against its underside rather than painting a second copy of the beam.
    var top := maxf(0.0,Gate.LINTEL - (lead.position.y + lead.body.position.y))
    var rect := lead.body.region_rect
    rect.position.y += top
    rect.size.y -= top
    lead.body.region_rect = rect
    lead.body.position.y += top
    lead.modulate.a = smoothstep(Gate.EXIT.y,Gate.EXIT.y+10,at.y)

func update(route: Route, wren: Vector2, together: bool) -> void:
    for i in leads.size():
        var lead := leads[i]
        lead.person = (route.journey.player+i)%2
        lead.hide()
        lead.modulate.a = 1.0
    if route.performing() and route.gate:
        for i in (2 if route.gate.pair else 1):
            cross(leads[i],route.gate,route.action_time,i)
    elif route.performing() and route.pending.has("pose"):
        var direction := 5 if route.heading>=5 else 3
        var target := route.fire_position(true)
        if target!=Vector2.INF:
            direction = 7 if target.x<route.point.x else 1
        set_pose(leads[0],route.pending.pose,route.projected(),direction,route.action_time,
            int(route.pending.get("variant",0)),target)
    elif route.search_duration()>0. and route.action!="pack" and route.ritual()=="":
        # Study the evidence in place. Write has separate painted cells for both leads.
        var side := 5 if route.heading>=5 else 3
        set_pose(leads[0],"Write",route.projected(),side,route.action_time)
    elif writing>0.0 and route.action.is_empty():
        var side := 3 if wren.x>route.point.x else 5
        set_pose(leads[0],"Write",route.projected(),side if together else 3,2.0-writing)
        if together:
            set_pose(leads[1],"Write",wren,8-side,2.0-writing+0.25)
