// Install only the published add-on directories. Never run upstream setup scripts.
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";

const root = fileURLToPath(new URL("../../games/hollow/addons/", import.meta.url));
const packages = JSON.parse(readFileSync(new URL("plugins.json",import.meta.url)));
mkdirSync(root,{recursive:true});
for (const {name,repo,commit,sha256} of packages) {
  assert.match(name,/^[a-z]+$/);
  const dir = join(root,name);
  if (existsSync(dir)) {
    assert(existsSync(join(dir,"plugin.cfg")) && existsSync(join(dir,".revision")) &&
      readFileSync(join(dir,".revision"),"utf8").trim()===commit,
      "Check existing "+dir+" before installing a different revision");
    adapt(name,dir);
    continue;
  }
  const temp = mkdtempSync(join(root,".install-"));
  try {
    const archive = join(temp,"source.tar.gz");
    const options = {stdio:"inherit",windowsHide:true};
    execFileSync("curl",["--fail","--silent","--show-error","--location","--retry","3",
      "https://codeload.github.com/"+repo+"/tar.gz/"+commit,"--output",archive],options);
    assert.equal(createHash("sha256").update(readFileSync(archive)).digest("hex"),sha256,repo);
    const entry = repo.split("/")[1]+"-"+commit+"/addons/"+name;
    execFileSync("tar",["-xzf",archive,"-C",temp,"--strip-components=2",entry],options);
    const source = join(temp,name);
    assert(existsSync(join(source,"plugin.cfg")));
    writeFileSync(join(source,".revision"),commit+"\n");
    adapt(name,source);
    renameSync(source,dir);
    console.log("Installed",name,commit);
  } finally {
    rmSync(temp,{recursive:true,force:true});
  }
}

// Pinned upstream compatibility fixes. Fail on an unexpected source change.
function adapt(name,dir) {
  function replace(file,original,updated) {
    const path = join(dir,file);
    const text = readFileSync(path,"utf8");
    if (text.includes(updated)) return;
    assert(text.includes(original),"Unexpected upstream code in "+file);
    writeFileSync(path,text.replace(original,updated));
  }
  // Avoid allocating editor docks when Godot is only importing or exporting.
  const screen = "func _has_main_screen() -> bool:\n\treturn ";
  replace("plugin.gd",screen+(name==="pandora" ? "Engine.is_editor_hint()" : "true"),
    screen+'DisplayServer.get_name() != "headless"');
  if (name==="dialogic") {
    replace("plugin.gd","editor_view = MainPanel.instantiate()",
      'if DisplayServer.get_name() == "headless":\n\t\tadd_export_plugin(load(EDITOR_EXPORT_PLUGIN).new())\n\t\treturn\n\teditor_view = MainPanel.instantiate()');
    // Resource export loads the text highlighter without the visual editor.
    const util = "Core/DialogicUtil.gd";
    replace(util,'child.get_node("DialogicPlugin")','child.get_node_or_null("DialogicPlugin")');
    replace(util,"return get_dialogic_plugin().get_editor_interface().get_editor_scale()",
      "return get_dialogic_plugin().get_editor_interface().get_editor_scale() if get_dialogic_plugin() else 1.0");
  }
  if (name==="pandora") {
    replace("plugin.gd","if Engine.is_editor_hint():\n\t\t\teditor_view = PandoraEditor.instantiate()",
      'if Engine.is_editor_hint() and DisplayServer.get_name() != "headless":\n\t\t\teditor_view = PandoraEditor.instantiate()');
    // The release compressor must preserve apostrophes, accents and translated text.
    replace("util/compression.gd","char.to_ascii_buffer()","char.to_utf8_buffer()");
    replace("plugin.gd","remove_control_from_bottom_panel(editor_view)","# Main-screen plugins have no bottom panel to remove.");
  }
}
