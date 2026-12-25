extends RefCounted
## Field minutes belong to the current body. The sky starts at ten in the
## morning. Reading, deciding, fighting and standing still all spend time.
const DAY := 1440.0
const LIMIT := 2.0*DAY
const START := 600.0
const REVEAL := 3
const MAX_HP := 6
# Minutes charged on completion and seconds of visible investigation.
# The world clock still runs while the hero examines the evidence.
const SEARCH := {
    "search_hedgerow":[7,2.6], "old_stile":[5,2.0], "read_creek_trail":[8,3.0],
    "drop":[6,2.4], "search_hollow":[10,3.2], "pack":[12,4.0],
    "watch":[8,2.8], "sentry":[10,3.0], "hoof":[9,3.0], "patrol":[12,3.5],
    "orders":[20,4.5], "manifest":[8,2.8], "cargo":[10,3.2], "cookfire":[5,2.0],
    "briar_post":[4,1.8], "pool":[6,2.2], "charcoal_sign":[8,2.8], "bram":[7,2.5],
    "screening":[12,3.0], "authorization":[18,4.0], "scroll_manaFusion_lead":[12,3.5]
}
const WORK := {"revisit":15,"drill":30,"inspect":4,"ink":8,"taste":2,"spring":3,"reed_gap":5,"chalk_gap":5,
    "shift":45,"show_form":10,"slash":15,"test_cap":10,"birch":5,"inkcap":3,
    "path_open":5,"chest":3,"thorns":5,"altar":8,"join":10,"hold":10,"release":10,
    "repair":4,"market":3,"harvest":6,"tavern":8,"lookout_hand":5,"teamster":6,"captain":8,
    "oak":4,"lookout":5,"copy_lock":10,"counterstroke":8,"glyph_copy":10,"glyph_foundation":15,
    "scroll_life_study":8,"scroll_magitek_study":10,"scroll_transmutation_study":8,
    "scroll_manaControl_study":10,"scroll_evocation_study":8,"scroll_manaFusion_study":12}

static func duration(id: String) -> float:
    return SEARCH[id][1] if id in SEARCH else 0.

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
    return SEARCH[id][0] if id in SEARCH else WORK.get(id,1)
