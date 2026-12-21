// Inspect the committed game data too. The offline painter may not have
// run on a machine that only checks out the Godot project.
import {readFileSync} from "node:fs";
import assert from "node:assert/strict";
import {terraces} from "./terraces.mjs";
import {plots,checkPlacement} from "./ward-plan.mjs";

const json=file=>JSON.parse(readFileSync(new URL("../../../games/hollow/field/"+file,import.meta.url)));
const town=json("areas.json").village_bellhollow;
const stage=json("places/scenery.json").fields.village_bellhollow;
const count=type=>stage.filter(([kind])=>kind===type).length;

checkPlacement(town,stage);
assert.equal(count("wooden-bench"),5);
assert.equal(count("wheat"),plots.reduce((sum,[,,cols,rows])=>sum+cols*rows,0));
assert.equal(count("banister"),terraces.length*2);
assert.equal(terraces.length,6);
for(const [,,x,top,bottom,halfWidth,drop] of terraces){
  for(const side of [-1,1]){
    const u=x+side*(halfWidth-4);
    const rail=stage.find(([kind,a,b])=>kind==="banister"&&a===u&&b===(top+bottom)/2);
    assert.deepEqual(rail,["banister",u,(top+bottom)/2,bottom-top,drop,side]);
  }
}
for(let i=0;i<3;i++)assert.equal(count("booth-"+i),2);
assert.throws(()=>checkPlacement(town,[["oak-barrel",2198,697]]),/approach to cooperage/);
const [r,x,y]=town.roads[0];
assert.throws(()=>checkPlacement(town,[["wooden-bench",x+r*.5,y]]),/Seat in road/);
assert.throws(()=>checkPlacement(town,[["wheat",544,560],["rail",500,596,104]]),/Wheat too close/);
assert.throws(()=>checkPlacement(town,[["rail",600,3000,80]]),/at stair/);
console.log("Bellhollow placement checks passed for six stair pairs, six stalls, five seats and "+count("wheat")+" wheat patches.");
