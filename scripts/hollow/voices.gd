extends SceneTree
## Export spoken English from the same resources and substitutions as the field.
## No audio, save file, Python runtime or model is required.
const Journey := preload("res://field/journey.gd")
const Dialogue := preload("res://field/dialogue/conversations.gd")
const Teachers := preload("res://field/dialogue/teachers.gd")
const East := preload("res://field/east/expedition.gd")
const BattleUI := preload("res://field/practice/interface.gd")
const Story := preload("res://field/story/interlude.gd")
const Amulet := preload("res://field/story/amulet.gd")
# A location is not always the speaker. The transport prompt is at the yew.
const SPEAKERS := {"transport":"toren","bound_wound":"toren","bell_lead":"orren",
    "bell_done":"orren","traveler_done":"bram","sema_lead":"sema","patient":"bram"}
var lines := {}
var failed := false
var quote := RegEx.new()

func _initialize() -> void:
    run.call_deferred()

func problem(reason: String) -> void:
    failed = true
    push_error(reason)

func add(id: String, speaker: String, words: String, delivery := "") -> void:
    var text := " ".join(words.replace("\n"," ").split(" ",false))
    if text.is_empty() or speaker.is_empty() or id.is_empty() or id in lines:
        problem("Missing or duplicate voice data at "+id)
    for token in ["{","}","[","]","<",">","“","”","\t","\r"]:
        if token in text: problem("Unresolved dialogue at "+id)
    lines[id] = {"id":id,"speaker":speaker,"locale":"en","text":text,"delivery":delivery}

func speech(id: String, speaker: String, note: String) -> void:
    # Narrated gestures and the player's own observations stay silent.
    var spans := quote.search_all(note)
    if spans.size()!=note.count("“") or spans.size()!=note.count("”"):
        problem("Unpaired speech at "+id)
    for i in spans.size():
        var spoken: String = spans[i].get_string(1)
        # A comma before a dialogue tag closes a stand-alone recording.
        if spoken.ends_with(","): spoken = spoken.trim_suffix(",")+"."
        add(id+"."+str(i+1),speaker,spoken)

func conversations() -> void:
    Dialogue.index_orchard()
    for key: String in Dialogue.exchanges:
        var lead := key.get_slice("_",0)
        if lead not in Journey.HEROES:
            problem("Unknown lead at "+key)
            continue
        var journey := Journey.new(Journey.HEROES.find(lead))
        var replies := Dialogue.lines(journey,key.trim_prefix(lead+"_"))
        if replies.is_empty(): problem("Empty exchange "+key)
        for i in replies.size():
            add("dialogic."+key+"."+str(i+1),replies[i][0],replies[i][1])

func schools() -> void:
    var forest := preload("res://field/greenroads/trail.gd")
    for region in forest.lore.woods:
        for speaker in region.people:
            for line in ["line","expose","share"]:
                add("woods."+speaker.id+"."+line,speaker.id,speaker[line])
    for school in East.schools:
        var speaker: String = school.master.to_lower().replace(" ","_")
        var prefix: String = "school."+school.id+"."
        for beat in ["welcome","field","complete"]:
            add(prefix+beat,speaker,school[beat])
        for lesson in ["first","last"]:
            var rows: Array = school[lesson]
            add(prefix+lesson+".question",speaker,rows[0])
            add(prefix+lesson+".wrong",speaker,rows[4])
            add(prefix+lesson+".right",speaker,rows[5])
    for witness in East.witnesses:
        var speaker: String=witness.name.to_lower().replace(" ","_")
        for beat in ["line","grain","ward"]:
            if witness.has(beat): add("district."+speaker+"."+beat,speaker,witness[beat])
    var hearing := East.casebook
    add("hearing.clerk","customs_clerk",hearing.clerk)
    add("hearing.request","liss_brin",hearing.request)
    add("hearing.vote","liss_brin",hearing.vote)
    for choice in ["grain","ward"]:
        add("hearing."+choice+".clerk","customs_clerk",hearing[choice].clerk)
        add("hearing."+choice+".result","liss_brin",hearing[choice].hearing)
    var archive: Dictionary = East.schools[int(East.wards[East.ARCHIVE].plate)]
    for beat in ["overlay","archive"]:
        add("hearing."+beat,archive.master.to_lower().replace(" ","_"),hearing[beat])

func field_speech() -> void:
    for who in Teachers.book.people:
        var person: Dictionary = Teachers.book.people[who]
        for subject in person.topics:
            var topic: Dictionary = Teachers.book.topics[subject]
            var key: String = "teacher."+who+"."+subject+"."
            if topic.has("first_point"): add(key+"first_point",who,topic.first_point,person.delivery)
            for i in topic.lines.size():
                add(key+str(i),who,topic.lines[i],person.delivery)
    for key in Journey.Lessons.book.sentry:
        var line: Dictionary = Journey.Lessons.book.sentry[key]
        var id := "battle.sentry."+str(key)
        add(id,"sentry",line.text,line.delivery)
        var width := ThemeDB.fallback_font.get_string_size(line.text,HORIZONTAL_ALIGNMENT_LEFT,-1,BattleUI.SPEECH_SIZE).x
        if width>BattleUI.SPEECH_WIDTH or "\n" in line.text: problem("Battle caption too wide at "+id)
    for key in Journey.Lessons.book.toren:
        add("lesson.toren."+key,"toren",Journey.Lessons.book.toren[key])
    var wren := Journey.new(1)
    for area in Journey.areas.values():
        for site in area.get("observations",{}):
            if site=="repair": continue # Engraved plaque
            var note: String = area.observations[site].get("note","")
            var variant := wren.cast_text(note)
            var id: String = "observe."+site
            if note==variant:
                speech(id,site,note)
            else:
                speech(id+".Kestrel",site,note)
                speech(id+".Wren",site,variant)
    for quest in Journey.new().quests.values():
        for step in quest.steps:
            speech("quest."+step.id,SPEAKERS.get(step.id,step.site),step.note)
    for key in Journey.Life.book.outcomes:
        var choices: Array = Journey.Life.book.outcomes[key]
        for i in choices.size():
            speech("outcome."+key+"."+str(i+1),SPEAKERS.get(key,""),choices[i].get("note",""))
    for event in Journey.Life.book.moments:
        speech("moment."+event.key,SPEAKERS.get(event.site,event.site),event.note)
    for who in Amulet.book.contacts:
        for field in ["prompt","note","again","last"]:
            speech("amulet."+who+"."+field,who,Amulet.book.contacts[who].get(field,""))

func run() -> void:
    var args := OS.get_cmdline_user_args()
    if args.size()!=1:
        problem("Pass the output JSONL path after --")
        quit(1)
        return
    quote.compile("“([^“”]+)”")
    for beat in Story.prologue:
        add(beat.id,"narrator",beat.text,beat.delivery)
        var rows: PackedStringArray = beat.text.split("\n")
        if rows.size()>2: problem("Too many subtitle rows at "+beat.id)
        for row in rows:
            if Story.BODY.get_string_size(row,HORIZONTAL_ALIGNMENT_LEFT,-1,20).x>572:
                problem("Subtitle too wide at "+beat.id)
    conversations()
    schools()
    field_speech()
    for id in ["orchard.promise","dialogic.Kestrel_stile.1","dialogic.Wren_stile.1",
            "observe.teamster.Kestrel.1","observe.teamster.Wren.1","amulet.vane.prompt.1","quest.transport.1",
            "battle.sentry.orders","battle.sentry.kid","lesson.toren.intro","lesson.toren.return","lesson.toren.ready","lesson.toren.locked"]:
        if id not in lines: problem("Unvoiced scene "+id)
    if failed:
        quit(1)
        return
    var file := FileAccess.open(args[0],FileAccess.WRITE)
    if not file:
        problem("Cannot write "+args[0])
        quit(1)
        return
    for entry in lines.values(): file.store_line(JSON.stringify(entry,"",false))
    file.close()
    print("Voice text checked, ",lines.size()," lines")
    quit()
