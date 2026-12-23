extends RefCounted
## Field minutes belong to the current body. The sky starts at ten in the
## morning. Reading, deciding, fighting and standing still all spend time.
const DAY := 1440.0
const LIMIT := 2.0*DAY
const START := 600.0
const REVEAL := 3
const MAX_HP := 6
const WORK := {"revisit":15,"drill":30,"inspect":4,"ink":8,"taste":2,"pack":5,"spring":3,"watch":4,"hoof":4,"reed_gap":5,"chalk_gap":5,
    "shift":45,"show_form":10,"slash":15,"test_cap":10,"birch":5,"inkcap":3,
    "path_open":5,"chest":3,"thorns":5,"altar":8,"join":10,"hold":10,"release":10}
var anchored := false
var minutes := 0.0
var hp := MAX_HP
var ending := ""

func bind_amulet() -> void:
    anchored = true
    minutes = 0.

func spend(cost: float) -> bool:
    if not ending.is_empty(): return false
    # Sun and shadows still move in the prologue. Only the amulet sets
    # the catastrophe deadline, including when a cutscene is left open.
    if not anchored:
        minutes = fposmod(minutes+maxf(0.,cost),DAY)
        return true
    minutes = minf(LIMIT,minutes+maxf(0.,cost))
    if minutes>=LIMIT: ending = "The forty-eighth hour strikes"
    return ending.is_empty()

func wound(amount: int, cause: String) -> void:
    hp = maxi(0,hp-amount)
    if hp==0: ending = cause

func phase() -> float:
    return fposmod(START+minutes,DAY)/DAY

func price(id: String) -> int:
    return WORK.get(id,1)
