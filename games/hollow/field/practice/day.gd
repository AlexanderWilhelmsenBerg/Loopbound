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
    "search_hedgerow":[11,2.6], "old_stile":[8,2.0], "read_creek_trail":[12,3.0],
    "drop":[9,2.4], "search_hollow":[15,3.2], "pack":[18,4.0],
    "watch":[12,2.8], "sentry":[15,3.0], "hoof":[14,3.0], "patrol":[18,3.5],
    "orders":[30,4.5], "manifest":[12,2.8], "cargo":[15,3.2], "cookfire":[8,2.0],
    "briar_post":[6,1.8], "pool":[9,2.2], "charcoal_sign":[12,2.8], "bram":[11,2.5],
    "screening":[18,3.0], "authorization":[27,4.0], "scroll_manaFusion_lead":[18,3.5]
}
const WORK := {"revisit":15,"drill":45,"inspect":6,"ink":12,"taste":3,"spring":5,"reed_gap":8,"chalk_gap":8,
    "shift":68,"show_form":15,"slash":23,"test_cap":15,"birch":8,"inkcap":5,
    "path_open":8,"chest":5,"thorns":8,"altar":12,"join":15,"hold":15,"release":15,
    "repair":6,"market":5,"harvest":9,"tavern":12,"lookout_hand":8,"teamster":9,"captain":12,
    "oak":6,"lookout":8,"copy_lock":15,"counterstroke":12,"glyph_copy":15,"glyph_foundation":23,
    "scroll_life_study":12,"scroll_magitek_study":15,"scroll_transmutation_study":12,
    "scroll_manaControl_study":15,"scroll_evocation_study":12,"scroll_manaFusion_study":18}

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
    return SEARCH[id][0] if id in SEARCH else WORK.get(id,5)
