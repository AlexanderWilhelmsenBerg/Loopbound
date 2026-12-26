extends RefCounted
## Read Questify edges once. Each quest is a chain of mandatory objectives,
## each with one discovery condition. The shared catalogue never mutates
## a graph or maintains a second progress counter alongside the save.
const ROOT := "res://field/quests/"

static func read() -> Dictionary:
    var edge_model = load("res://addons/questify/scripts/model/quest_edge.gd")
    var book: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://field/quests.json"))
    for id in book:
        var graph = load(ROOT+id+".tres")
        var quest: Dictionary = book[id]
        var steps := {}
        for step in quest.steps: steps[step.id] = step
        var ordered := []
        var node = null
        for candidate in graph.nodes:
            if candidate.get_script().get_global_name()==&"QuestStart": node = candidate
        if node==null or node.name.strip_edges().is_empty():
            push_error("Missing quest start or title: "+id)
            return {}
        quest.title = node.name
        while not steps.is_empty():
            var onward: Array = graph.get_next_nodes(node)
            if onward.size()!=1 or onward[0].get_script().get_global_name()!=&"QuestObjective":
                push_error("Expected one Questify objective after "+id+"/"+node.id)
                return {}
            node = onward[0]
            var inputs: Array = graph.get_previous_nodes(node,edge_model.EdgeType.CONDITIONAL)
            if node.optional or node.description.strip_edges().is_empty() or inputs.size()!=1:
                push_error("Expected a required objective with text and one condition: "+id+"/"+node.id)
                return {}
            var condition = inputs[0]
            if condition.get_script().get_global_name()!=&"QuestCondition" or condition.type!="discovery" \
                    or condition.get_meta("value",false)!=true or not steps.has(condition.key):
                push_error("Unmatched or repeated discovery in "+id+"/"+node.id)
                return {}
            var step: Dictionary = steps[condition.key]
            step.goal = node.description
            ordered.append(step)
            steps.erase(condition.key)
        var end: Array = graph.get_next_nodes(node)
        if end.size()!=1 or end[0].get_script().get_global_name()!=&"QuestEnd" \
                or graph.nodes.size()!=ordered.size()*2+2 or graph.edges.size()!=ordered.size()*2+1:
            push_error("Check the final connection and stray nodes in "+id)
            return {}
        quest.steps = ordered
    return book
