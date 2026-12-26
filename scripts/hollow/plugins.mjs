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
    renameSync(source,dir);
    console.log("Installed",name,commit);
  } finally {
    rmSync(temp,{recursive:true,force:true});
  }
}
