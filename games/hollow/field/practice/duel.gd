extends RefCounted
## A continuous exchange. Resolve on the contact frame. Recovery is part
## of the move and the opponent continues its own wind-up throughout.
const CUT := 0
const GUARD := 1
const POWER := 2
const LEAVE := 3
const RHYTHM := [1.72,1.18,.86]
const REACH := [.55,.46,.39]
const DEFENCE := .78
const STAMINA := 10.
const SENTRY := "sentry"
const BOAR := "boar"
var foe: String
var maximum: int
var health: int
var interval: float
var incoming: float
var move := -1
var span := 0.
var age := 0.
var tier := 0
var impact := 0.
var landed := false
var stamina := STAMINA
var flash := 0.
var hurt := 0.
var counter := 0.
var result := ""
var feedback := ""
var linger := 0.
var time := 0.

func _init(kind: String) -> void:
    foe = kind
    maximum = 9 if kind==SENTRY else 5
    health = maximum
    interval = 2.85 if kind==SENTRY else 3.45
    incoming = interval

func say(words: String) -> void:
    feedback = words
    linger = .86

func perform(which: int, j: RefCounted) -> void:
    if not result.is_empty() or not j.day.ending.is_empty(): return
    if which==LEAVE:
        result = "retreat"
        return
    if move>=0 or which not in [CUT,GUARD,POWER]: return
    if which==POWER and "slash" not in j.learning.memory:
        say("Learn Power Slash with Serah")
        return
    var cost := 4 if which==POWER else 1
    if stamina<cost:
        say("Catch your breath")
        return
    if not j.day.spend(2 if which==POWER else 1): return
    stamina-=cost
    move = which
    tier = j.learning.blade_tier()
    span = DEFENCE if which==GUARD else RHYTHM[tier]*(1.38 if which==POWER else 1.)
    impact = span*REACH[tier]
    age = 0.
    landed = false

func train(j: RefCounted) -> void:
    # No credit for button presses, disengaging or refighting a fresh copy.
    var used: int = j.exchanges.get(foe,0)
    if used>=4: return
    j.exchanges[foe] = used+1
    j.learning.add_sword(1)

func hit(damage: int, words: String) -> void:
    flash = .24
    health = maxi(0,health-damage)
    say(words+"   −%d"%damage)
    if health==0: result = "victory"

func step(dt: float, j: RefCounted) -> void:
    time+=dt
    flash=maxf(0.,flash-dt)
    hurt=maxf(0.,hurt-dt)
    counter=maxf(0.,counter-dt)
    linger=maxf(0.,linger-dt)
    if not result.is_empty(): return
    incoming-=dt
    if move>=0:
        age+=dt
        if move!=GUARD and not landed and age>=impact:
            landed = true
            var power := move==POWER
            hit((4 if power else 1)+tier,"Power Slash" if power else "Cut")
            train(j)
        if age>=span: move = -1
    else:
        stamina=minf(STAMINA,stamina+dt*2.0)
    if incoming<=0 and health>0:
        incoming+=interval
        if move==GUARD:
            train(j)
            counter=.34
            if tier>=1: hit(tier,"Riposte")
            else: say("Blocked")
        else:
            hurt=.32
            j.day.wound(2,"The sentry struck me down" if foe==SENTRY else "The boar caught me")
            say("Hit   −2 HP")
