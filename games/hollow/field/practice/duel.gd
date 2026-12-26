extends RefCounted
## The gate choice commits the encounter. The simulation owns timing and
## animation contact, so a tap or a stalled render cannot add another hit.
const RHYTHM := [1.72,1.18,.86]
const SENTRY := "sentry"
const BOAR := "boar"
# Original sword cels 28..36. Frame 32 is the first extended edge.
const SWING := [175,110,135,75,60,80,110,120,135]
const CONTACT := .495
const INTRO := .40
var foe: String
var maximum: int
var health: int
var interval: float
var incoming: float
var age := 0.
var span := 0.
var tier := 0
var swinging := false
var power := false
var landed := false
var stamina := 10.
var flash := 0.
var hurt := 0.
var counter := 0.
var result := ""
var feedback := ""
var linger := 0.
var time := 0.
var finish := 0.
var strikes := 0
var guarding := false

func _init(kind: String) -> void:
    foe = kind
    maximum = 9 if kind==SENTRY else 5
    health = maximum
    interval = 2.85 if kind==SENTRY else 3.45
    incoming = interval

func say(words: String) -> void:
    feedback = words
    linger = .72

func blade_frame() -> int:
    if finish>.34: return 15
    if not swinging: return int(time*5)%6
    var ms := age*1000./span
    for i in SWING.size():
        ms-=SWING[i]
        if ms<0: return 6+i
    return 14

func hit(j: RefCounted, damage: int, words: String) -> void:
    flash = .24
    health = maxi(0,health-damage)
    say(words+"   −%d"%damage)
    var used: int = j.exchanges.get(foe,0)
    if used<4:
        j.exchanges[foe] = used+1
        j.learning.add_sword(1)
    if health==0: result = "victory"

func begin_swing(j: RefCounted) -> void:
    # Practice is credited on contact. Adopt a newly learned stance from
    # the next encounter so its speed stays consistent for this fight.
    if strikes==0: tier = j.learning.blade_tier()
    guarding = tier>0 and incoming<=.48
    if guarding: return
    power = "slash" in j.learning.memory and strikes%3==0 and stamina>=4
    if stamina<1 or not j.day.spend(2 if power else 1): return
    stamina-=4 if power else 1
    span = RHYTHM[tier]*(1.38 if power else 1.)
    age = 0.
    swinging = true
    landed = false
    strikes+=1

func step(dt: float, j: RefCounted) -> void:
    time+=dt
    flash=maxf(0.,flash-dt)
    hurt=maxf(0.,hurt-dt)
    counter=maxf(0.,counter-dt)
    linger=maxf(0.,linger-dt)
    if result!="":
        finish+=dt
        return
    if time<INTRO: return
    incoming-=dt
    if not swinging:
        stamina=minf(10.,stamina+dt*2.)
        if counter<=0.: begin_swing(j)
    if j.day.ending!="": return
    if swinging:
        age+=dt
        if not landed and age>=span*CONTACT:
            landed = true
            hit(j,(4 if power else 1)+tier,"Power Slash" if power else "Strike")
        if age>=span: swinging = false
    if incoming<=0. and health>0:
        incoming+=interval
        if guarding:
            guarding=false
            counter=.36
            hit(j,tier,"Riposte")
        else:
            hurt=.32
            j.day.wound(2,"The sentry struck me down" if foe==SENTRY else "The boar caught me")
            say("Hit   −2 HP")
