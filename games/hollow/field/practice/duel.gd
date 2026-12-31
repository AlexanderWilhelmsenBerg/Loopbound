extends RefCounted
## The gate choice commits the encounter. The simulation owns timing and
## animation contact, so a tap or a stalled render cannot add another hit.
const FAST_CUT := .86
const BOAR_RHYTHM := [1.72,1.18,FAST_CUT]
# One entry per two sword marks. The span is already stored in battle saves.
const GATE_RHYTHM := [
    {"seconds":4.50,"minutes":7}, {"seconds":3.25,"minutes":5},
    {"seconds":3.04,"minutes":4}, {"seconds":1.80,"minutes":2},
    {"seconds":FAST_CUT,"minutes":1}
]
const SENTRY := "sentry"
const Lessons := preload("res://field/practice/lessons.gd")
const BOAR := "boar"
const BANDIT := "bandit"
# Original sword cels 28..36. Frame 32 is the first extended edge.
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
    maximum = {SENTRY:13,BOAR:5,"fox":3,"hare":1,BANDIT:16}[kind]
    health = maximum
    if kind==BANDIT:
        incoming=.94
        interval=2.20
        return
    # The foe opens early enough for a repeat duel to use Parry. Leave
    # the lethal third hit at the existing 12.0 / 10.35 second marks.
    incoming = 1.10 if kind==SENTRY else 1.45
    interval = ((12. if kind==SENTRY else 10.35)-incoming)*.5

func say(words: String) -> void:
    feedback = words
    linger = .72

# Read the saved combat clock, stance and actual damage. A cut can teach a
# rank, but it cannot rewrite the opening or restart a line on Continue.
func sentry_line() -> String:
    if foe!=SENTRY or strikes==0 or result!="" or time<INTRO: return ""
    var elapsed := time-INTRO
    if tier==0:
        if elapsed>=3.25: return ""
        return "orders" if span>gate_span(2) else "grip"
    if tier==1 and span>gate_span(6):
        if elapsed<2.65: return "guard"
        if health<=maximum-4 and elapsed<7.75: return "reach"
        return ""
    # At this pace the first cut beats his opening thrust. Let him see
    # the blade get through before he reacts. A fast finish cuts him off.
    if health==maximum: return ""
    if elapsed<4.25: return "kid"
    if health<=5 and elapsed<8.75: return "back"
    return ""

static func gate_span(marks: int) -> float:
    return GATE_RHYTHM[clampi(floori(marks/2.),0,GATE_RHYTHM.size()-1)].seconds

static func gate_price(seconds: float) -> int:
    for tempo in GATE_RHYTHM:
        if is_equal_approx(seconds,tempo.seconds): return tempo.minutes
    return 1 # Previously saved swings used the old one-minute charge.

# Stretch preparation and balance recovery, never the cutting edge. Zero is
# the instant the simulator credits contact, including the trained riposte.
func blade_time() -> float:
    if result!="": return finish
    if counter>0.: return .36-counter
    if guarding: return -incoming
    if swinging: return (age-span*CONTACT)/minf(span,1.)
    return -1.

func blade_frame() -> int:
    var t := blade_time()
    if result!="" and t>.40: return 15
    if t < -CONTACT or t>=1.-CONTACT: return int(time*5)%6
    if t < -.32: return 6
    if t < -.21: return 7
    if t < -.075: return 8
    if t < 0.: return 9
    if t < .06: return 10
    if t < .14: return 11
    if t < .25: return 12
    if t < .37: return 13
    return 14

func hit(j: RefCounted, damage: int, words: String) -> void:
    flash = .24
    health = maxi(0,health-damage)
    say(words+"   −%d"%damage)
    var used: int = j.exchanges.get(foe,0)
    if used<(2 if foe in [SENTRY,BANDIT] else 4):
        j.exchanges[foe] = used+1
        if foe==SENTRY: j.learning.remember_sentry()
        j.train_blade(foe==SENTRY)
    if health==0:
        result = "victory"
        var m: Dictionary = j.learning.memory
        if foe!="hare" and "won_"+foe not in m: Lessons.teach_parry(j)
        m["won_"+foe] = true

func parry_chance(j: RefCounted) -> float:
    var m: Dictionary = j.learning.memory
    if "won_"+foe not in m: return 0.
    return Lessons.chance(Lessons.parry(m))

func begin_swing(j: RefCounted) -> void:
    # Practice is credited on contact. Adopt a newly learned stance from
    # the next encounter so its speed stays consistent for this fight.
    if strikes==0:
        tier = j.learning.blade_tier(foe==SENTRY)
        var marks: int = j.learning.gate_form() if foe==SENTRY else j.learning.sword
        span = gate_span(marks) if foe in [SENTRY,BANDIT] else BOAR_RHYTHM[tier]
    # Anticipation can supply the footing for Serah's technique at this gate.
    # Use the encounter's locked tempo, never marks just won mid-swing.
    var steady := foe!=SENTRY or span<=gate_span(6)
    power = steady and "slash" in j.learning.memory and strikes%3==0 and stamina>=4
    # The saved span locks an exchange's pace even when the next contact
    # teaches another rank. Only Serah's advanced stance varies by swing.
    if tier==2: span = FAST_CUT*(1.38 if power else 1.)
    var cost := 2 if power else (gate_price(span) if foe in [SENTRY,BANDIT] else 1)
    if stamina<1 or not j.day.spend(cost): return
    stamina-=4 if power else 1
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
    # Cross the tell exactly once. The saved guarding flag carries the
    # result through Continue. No rolls per rendered frame or per cut.
    if incoming>.32 and incoming-dt<=.32:
        var chance := parry_chance(j)
        guarding = chance>0. and randf()<chance
    incoming-=dt
    if not swinging:
        stamina=minf(10.,stamina+dt*2.)
        if counter<=0. and not guarding: begin_swing(j)
    if j.day.ending!="": return
    if swinging and not guarding and counter<=0.:
        age+=dt
        if not landed and age>=span*CONTACT:
            landed = true
            hit(j,(4 if power else 1)+tier,"Power Slash" if power else "Cut")
        if age>=span: swinging = false
    if incoming<=0. and health>0:
        incoming+=interval
        var deflected := guarding and parry_chance(j)>0.
        guarding = false
        if deflected:
            counter=.36
            Lessons.teach_parry(j)
            hit(j,maxi(1,tier),"Riposte")
        else:
            hurt=.32
            var damage := 3 if foe==BANDIT else (1 if foe=="fox" else 2)
            var cause := "The sentry struck me down" if foe==SENTRY else "The boar caught me"
            if foe==BANDIT: cause=Lessons.book.alarm.caught
            j.day.wound(damage,"The fox caught me" if foe=="fox" else cause)
            say("Hit   −%d HP"%damage)
