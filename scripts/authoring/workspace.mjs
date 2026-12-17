import {
  copyFileSync, constants, existsSync, mkdirSync, readFileSync, readdirSync,
  realpathSync, renameSync, statSync, unlinkSync, writeFileSync,
} from "node:fs";
import { createHash, randomUUID } from "node:crypto";
import { spawnSync } from "node:child_process";
import { dirname, extname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { isDeepStrictEqual } from "node:util";

export const root = realpathSync(fileURLToPath(new URL("../..", import.meta.url)));
export const journal = "src/content/journal-authoring.json";
export const menuTheme = "src/content/ui-theme.json";
const cast = "src/ui/art/cast.json";
const bellhollow = "src/ui/maps/bellhollow.tmj";
const areaLayouts = "src/ui/maps/areaLayouts.json";
const anchors = "src/ui/maps/locationMapLayout.json";
const plans = "tools/godot/plans.json";
const groups = [
  ["Maps", [bellhollow, anchors, "src/ui/maps/hollowSurveyAreas.json", areaLayouts, plans]],
  ["Balance", ["src/content/balance.json", "src/content/framework.json"]],
  ["Quests", [journal, "src/content/core.json", "src/content/prologue-expansion.json"]],
  ["Characters", [cast]],
  ["Interface", [menuTheme]],
];

function inside(base, path) {
  const rel = relative(base, path);
  return rel !== "" && !isAbsolute(rel) && rel !== ".." && !rel.startsWith(".." + sep) && resolve(base, rel) === path;
}

function onDisk(path) {
  const full = resolve(root, path);
  if (!inside(root, full) || !inside(root, realpathSync(existsSync(full) ? full : dirname(full)))) {
    throw new Error("File is outside the Loopbound checkout");
  }
  return full;
}

function files(dir, allowed) {
  const abs = join(root, dir);
  return existsSync(abs) ? readdirSync(abs, { withFileTypes: true }).flatMap(entry => {
    const child = dir + "/" + entry.name;
    return entry.isDirectory() ? files(child, allowed) : entry.isFile() && allowed.test(entry.name) ? [child] : [];
  }).sort() : [];
}

function fileCatalog() {
  const documents = new Map();
  for (const [section, entries] of groups) {
    for (const path of entries) documents.set(path, { path, section });
  }
  for (const path of files("src/content/story", /\.json$/)) {
    if (!path.endsWith("/order.json")) documents.set(path, { path, section: "Quests" });
  }
  return documents;
}

const digest = text => createHash("sha256").update(text).digest("hex");
function read(path) {
  const text = readFileSync(onDisk(path), "utf8");
  return { path, revision: digest(text), value: JSON.parse(text) };
}

function imageSize(filename) {
  const bytes = readFileSync(filename);
  if (bytes.length < 24 || !bytes.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10])) ||
      bytes.toString("ascii", 12, 16) !== "IHDR") {
    throw new Error("Tiled map art must be a PNG");
  }
  return [bytes.readUInt32BE(16), bytes.readUInt32BE(20)];
}

function assets() {
  return [...files("src/ui/art", /\.(png|webp|jpe?g|ttf|otf|woff2?)$/i),
    ...files("art-previews", /\.(png|webp|jpe?g|gif)$/i)];
}

const libraryPiece = /^art-previews\/([a-z0-9-]+)\/(\d{2}-[a-z0-9-]+)\/([a-z0-9-]+\.png)$/;

function libraryCollections(paths) {
  const counts = new Map();
  for (const path of paths) {
    const match = libraryPiece.exec(path);
    if (match) counts.set(match[1], (counts.get(match[1]) ?? 0) + 1);
  }
  return [...counts].map(([name, count]) => ({ name, path: "art-previews/" + name, count }));
}

export function catalog() {
  const documents = Array.from(fileCatalog().values());
  const records = [];
  const mapPositions = read("src/content/framework.json").value.mapPositions;
  for (const { path, section } of documents) {
    if (section !== "Quests" || path === journal) continue;
    const value = read(path).value;
    for (const [group, items] of Object.entries(value)) {
      if (!Array.isArray(items)) continue;
      items.forEach((item, index) => {
        if (!item || typeof item.id !== "string") return;
        const { id, displayName, title, name, regionId, travelEdges } = item;
        records.push({ path, group, index, id, name: displayName ?? title ?? name ?? id, regionId,
          ...(group === "regions" ? { edges: (travelEdges ?? []).map(edge => edge.toRegionId) } : {}) });
      });
    }
  }
  const assetPaths = assets();
  return {
    documents, records, assets: assetPaths, assetCollections: libraryCollections(assetPaths),
    mapPositions, routeAtlas: read("src/ui/maps/routeAtlas.json").value,
    sources: files("src/content", /\.ts$/).filter(path => !path.endsWith("/index.ts")).concat([
      "src/ui/maps/TowerMap.tsx", "src/ui/maps/HollowLandscape.tsx",
      "src/ui/styles.css", "scripts/build-player-sprites.mjs", "scripts/cast-parts.js",
      "src/ui/maps/authoring/village-sample.tmj", "docs/gameplay/bellhollow-map.md",
    ]),
  };
}

const deny = new Set(["__proto__", "prototype", "constructor"]);
function patch(document, ops) {
  const value = structuredClone(document);
  for (const op of ops) {
    if (!["set", "remove", "insert"].includes(op.action) || !Array.isArray(op.path) || !op.path.length ||
        op.path.some(part => deny.has(String(part)))) throw new Error("Invalid edit path or operation");
    let container = value;
    for (const part of op.path.slice(0, -1)) {
      if (typeof container !== "object" || container === null || !Object.hasOwn(container, part)) {
        throw new Error("Unknown edit path " + op.path.join("."));
      }
      container = container[part];
    }
    const key = op.path.at(-1);
    if (!container || typeof container !== "object") throw new Error("Edit path has no parent");
    if (Array.isArray(container)) {
      if (!Number.isInteger(key) || key < 0 || key > container.length ||
          (op.action === "remove" && key === container.length)) throw new Error("List index is out of range");
      if (op.action === "insert") container.splice(key, 0, op.value);
      else if (op.action === "remove") container.splice(key, 1);
      else container[key] = op.value;
    } else {
      if (op.action === "remove") delete container[key];
      else if (op.action === "set") container[key] = op.value;
      else throw new Error("Insert requires a list");
    }
  }
  return value;
}

const asMapAsset = path => path.startsWith("src/ui/art/village/") || /^src\/ui\/art\/bellhollow[^/]*\.png$/.test(path);
const safeAsset = /^(?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_.-]+$/;
const images = /\.(png|webp|jpe?g)$/i;
const fonts = /\.(ttf|otf|woff2?)$/i;

function validateTheme(data) {
  const defaults = ["bg", "bg-raise", "bg-raise2", "border", "text", "text-dim", "accent",
    "accent-soft", "persistent-progress", "current-activity", "danger", "ok", "doom"];
  const fields = {
    palette: defaults,
    fonts: ["heading", "body"],
    images: ["titleLogo", "menuBackground", "panelTexture"],
    navigation: ["world", "map", "schools", "memory", "journal", "settings"],
  };
  for (const [group, keys] of Object.entries(fields)) {
    if (!data[group] || Object.keys(data[group]).some(key => !keys.includes(key))) {
      throw new Error("Unknown or missing theme field in " + group);
    }
    for (const key of keys) {
      const input = data[group][key];
      if (typeof input !== "string") throw new Error("Missing theme value " + group + "." + key);
      if (group === "palette") {
        if (!/^#[0-9a-f]{6}$/i.test(input)) throw new Error("Use a six-digit hex colour for " + key);
      } else if (input && (!safeAsset.test(input) || !(group === "fonts" ? fonts : images).test(input) ||
        !existsSync(onDisk("src/ui/art/menu/" + input)))) {
        throw new Error("Missing or unsupported menu asset " + input);
      }
    }
  }
}

const statuses = ["active", "waiting", "nextLoop", "done", "learned"];
function validateQuests(data, content, conditions) {
  if (!Array.isArray(data.quests)) throw new Error("Journal content must have a quests list");
  const ids = new Set();
  const witnessed = new Set(content.storyEvents.map(event => event.id));
  for (const entry of data.quests) {
    if (!entry || typeof entry.id !== "string" || !/^[a-z][a-zA-Z0-9_]*$/.test(entry.id) || ids.has(entry.id) ||
        typeof entry.title !== "string" || !entry.title.trim() ||
        !Array.isArray(entry.steps) || !entry.steps.length) throw new Error("Journal quests need a unique ID, title and at least one step");
    ids.add(entry.id);
    conditions(entry.introduced, content, entry.id + " introduction");
    for (const key of ["sources", "story"]) {
      if (entry[key] !== undefined && !Array.isArray(entry[key])) throw new Error(entry.id + " needs a list for " + key);
    }
    for (const source of entry.sources ?? []) {
      if (!source || !Object.hasOwn(content.resources, source.resourceId) || typeof source.text !== "string" || !source.text.trim()) {
        throw new Error(entry.id + " supply sources need a known resource and directions");
      }
      if (source.action !== undefined && !Object.hasOwn(content.actions, source.action)) throw new Error("Unknown supply source action " + source.action);
      if (source.region !== undefined && !Object.hasOwn(content.regions, source.region)) throw new Error("Unknown supply source region " + source.region);
      if (source.action && source.region && content.actions[source.action].regionId !== source.region) {
        throw new Error("The supply source action is in a different region");
      }
      conditions(source.when, content, entry.id + " supply source");
    }
    for (const note of entry.story ?? []) {
      const valid = (typeof note?.text === "string" && note.text.trim() && note.topic === undefined) ||
        (note?.topic && note.text === undefined && Object.hasOwn(content.journalTopics, note.topic));
      if (!valid) throw new Error(entry.id + " story needs text or one known journal topic");
      conditions(note.when, content, entry.id + " story");
    }
    for (const step of entry.steps) {
      if (!step || typeof step.text !== "string" || !step.text.trim()) throw new Error(entry.id + " has an empty objective");
      for (const key of ["status", "detail", "hint", "action", "runningAction", "region", "witnessed"]) {
        if (step[key] !== undefined && (typeof step[key] !== "string" || !step[key].trim())) {
          throw new Error(entry.id + " needs text for " + key);
        }
      }
      if (step.status !== undefined && !statuses.includes(step.status)) throw new Error("Unknown quest status " + step.status);
      if (step.action && !Object.hasOwn(content.actions, step.action)) throw new Error("Unknown quest action " + step.action);
      if (step.method !== undefined && !content.actions[step.action]?.methods.some(method => method.id === step.method)) {
        throw new Error("Unknown objective method " + step.method);
      }
      if (step.supplies !== undefined && !Array.isArray(step.supplies)) throw new Error(entry.id + " supplies must be a list");
      const itemIds = new Set();
      for (const supply of step.supplies ?? []) {
        if (!supply || !Object.hasOwn(content.resources, supply.resourceId) || itemIds.has(supply.resourceId) ||
          !Number.isFinite(supply.amount) || supply.amount <= 0) throw new Error(entry.id + " needs unique known supplies with positive quantities");
        itemIds.add(supply.resourceId);
      }
      if (step.runningAction && !Object.hasOwn(content.actions, step.runningAction)) throw new Error("Unknown running action " + step.runningAction);
      if (step.region && !Object.hasOwn(content.regions, step.region)) throw new Error("Unknown quest region " + step.region);
      if (step.witnessed && !witnessed.has(step.witnessed)) throw new Error("Unknown witnessed event " + step.witnessed);
      conditions(step.when, content, entry.id + " objective");
      if (step.unless !== undefined) conditions([step.unless], content, entry.id + " exception");
    }
  }
}

function checkCoordinates(points) {
  for (const point of points) {
    if (!point || !Number.isFinite(point.x) || !Number.isFinite(point.y)) throw new Error("Map points require numeric coordinates");
  }
}

function checkPoints(value) {
  if (!value || Array.isArray(value) || typeof value !== "object") throw new Error("Missing map points");
  checkCoordinates(Object.values(value));
}

function validateFramework(framework, content) {
  const atlas = read("src/ui/maps/routeAtlas.json").value;
  for (const [region, point] of Object.entries(framework.mapPositions ?? {})) {
    if (!Object.hasOwn(content.regions, region)) throw new Error("Unknown route region " + region);
    if (point.x < atlas.x || point.y < atlas.y || point.x > atlas.x + atlas.width || point.y > atlas.y + atlas.height) {
      throw new Error("Route pin outside the world atlas for " + region);
    }
  }
  for (const [action, group] of Object.entries(framework.actionMasteryGroups ?? {})) {
    if (!Object.hasOwn(content.actions, action) || !Object.hasOwn(content.balance.mastery.groups, group)) {
      throw new Error("Unknown action or mastery group " + action + " / " + group);
    }
  }
  for (const [key, rate] of Object.entries(framework.practiceRatesPerSecond ?? {})) {
    const split = key.lastIndexOf(".");
    const action = content.actions[key.slice(0, split)];
    const method = key.slice(split + 1);
    if (!Number.isFinite(rate) || rate <= 0 || !action?.methods?.some(entry => entry.id === method && entry.practice)) {
      throw new Error("Invalid continuous practice rate " + key);
    }
  }
}

function validateMapObjects(data) {
  if (!Array.isArray(data.layers) || !Array.isArray(data.tilesets)) throw new Error("Missing Tiled layers or tilesets");
  const ids = new Set();
  const layerIds = new Set();
  const layerNames = new Set();
  for (const layer of data.layers) {
    if (!Number.isInteger(layer.id) || layerIds.has(layer.id) || !layer.name || layerNames.has(layer.name)) {
      throw new Error("Tiled layers need unique names and IDs");
    }
    layerIds.add(layer.id);
    layerNames.add(layer.name);
    if ((layer.opacity !== undefined && (!Number.isFinite(layer.opacity) || layer.opacity < 0 || layer.opacity > 1)) ||
        ["offsetx", "offsety"].some(key => layer[key] !== undefined && !Number.isFinite(layer[key]))) {
      throw new Error("Invalid opacity or offset for Tiled layer " + layer.name);
    }
    for (const object of layer.objects ?? []) {
      if (!Number.isInteger(object.id) || ids.has(object.id) ||
          !Number.isFinite(object.x) || !Number.isFinite(object.y)) {
        throw new Error("Tiled object needs a unique ID and numeric coordinates in " + layer.name);
      }
      if (object.gid !== undefined && (!Number.isFinite(object.width) || object.width <= 0 ||
          !Number.isFinite(object.height) || object.height <= 0)) {
        throw new Error("Tiled artwork needs positive dimensions in " + layer.name);
      }
      ids.add(object.id);
    }
  }
  if (!Number.isInteger(data.nextobjectid) || data.nextobjectid <= Math.max(0, ...ids) ||
      !Number.isInteger(data.nextlayerid) || data.nextlayerid <= Math.max(0, ...layerIds)) {
    throw new Error("Tiled next IDs must follow the existing objects and layers");
  }
}

async function withGame(candidate, use) {
  const { createServer } = await import("vite");
  const absolute = candidate && onDisk(candidate.path).replaceAll("\\", "/");
  const server = await createServer({
    root, configFile: false, logLevel: "silent", appType: "custom",
    server: { middlewareMode: true, watch: null, ws: false },
    cacheDir: "node_modules/.loopbound-authoring",
    plugins: candidate && candidate.path !== bellhollow ? [{
      name: "loopbound-authoring-candidate",
      enforce: "pre",
      load(id) { if (id === absolute) return JSON.stringify(candidate.value); },
    }] : [],
  });
  try { return await use(path => server.ssrLoadModule("/src/" + path)); }
  finally { await server.close(); }
}

function rawValidators(candidate) {
  for (const file of ["validate.mjs", "validate-action-semantics.mjs"]) {
    const result = spawnSync(process.execPath, [join(root, "content-schema", file)], {
      encoding: "utf8", cwd: root, input: candidate ? JSON.stringify(candidate) : undefined,
      env: { ...process.env, LOOPBOUND_CANDIDATE_JSON: candidate ? "1" : "" },
    });
    if (result.status !== 0) throw new Error((result.error?.message || result.stderr || result.stdout || "Validation failed").trim());
  }
}

function matchIds(type) {
  const source = readFileSync(join(root, "content-schema/validate.mjs"), "utf8");
  return Array.from(source.match(new RegExp("const " + type + " = new Set\\(\\[([\\s\\S]*?)\\]\\);"))?.[1].matchAll(/"([^"]+)"/g) ?? [],
    match => match[1]);
}

export function vocabulary() {
  return { conditions: matchIds("CONDITION_TYPES"), effects: matchIds("EFFECT_TYPES"), triggers: matchIds("TRIGGER_TYPES") };
}

export async function check(candidate) {
  if (candidate?.path === plans) {
    if (!Array.isArray(candidate.value.marks) || candidate.value.marks.some(mark =>
      !mark || typeof mark.label !== "string" || !["waypoint", "path", "boundary"].includes(mark.kind) ||
      !Array.isArray(mark.points) || mark.points.length < (mark.kind === "waypoint" ? 1 : mark.kind === "boundary" ? 3 : 2))) {
      throw new Error("Invalid planning marks");
    }
    candidate.value.marks.forEach(mark => checkCoordinates(mark.points));
    return { message: "Planning overlay valid" };
  }
  if (!candidate || candidate.path.startsWith("src/content/")) rawValidators(candidate);
  const readCandidate = path => candidate?.path === path ? candidate.value : read(path).value;
  validateTheme(readCandidate(menuTheme));
  const layout = readCandidate(anchors).hollow;
  for (const key of ["roots", "spring", "deadfall", "banks", "camp", "trail", "stones", "watch", "hero"]) {
    if (!layout?.[key]) throw new Error("Missing Hollow map marker " + key);
  }
  checkPoints(layout);
  checkPoints(readCandidate("src/content/framework.json").mapPositions);
  const survey = readCandidate("src/ui/maps/hollowSurveyAreas.json");
  if (!survey.clearing) throw new Error("The Hollow requires its starting clearing polygon");
  for (const polygon of Object.values(survey)) {
    if (!Array.isArray(polygon) || polygon.length < 3 ||
        polygon.some(point => !Array.isArray(point) || point.length !== 2 || point.some(n => !Number.isFinite(n)))) {
      throw new Error("Hollow survey areas require polygons with three or more points");
    }
  }

  return await withGame(candidate, async load => {
    const { loadContent } = await load("content/index.ts");
    const content = loadContent();
    const { validateAreas } = await load("ui/maps/validateAreas.ts");
    const areas = readCandidate(areaLayouts);
    validateAreas(areas, content);
    const backgrounds = new Set(readdirSync(join(root, "src/ui/art/terrain")));
    for (const [id, area] of Object.entries(areas)) {
      if (!backgrounds.has(area.terrain)) throw new Error(id + " has missing terrain " + area.terrain);
    }
    const { validateConditionList } = await load("content/runtimeOverrides.ts");
    const rawJournal = readCandidate(journal);
    const questIds = rawJournal.quests?.map?.(quest => quest?.id);
    if (!questIds || questIds.some(id => typeof id !== "string") || new Set(questIds).size !== questIds.length) {
      throw new Error("Journal quests need a unique ID, title and at least one step");
    }
    const { materializeJournalQuests } = await load("content/journalQuests.ts");
    const definitions = candidate?.path === journal && candidate.journalMaterialized
      ? rawJournal.quests : materializeJournalQuests(rawJournal.quests);
    validateQuests({ quests: definitions }, content, validateConditionList);
    validateFramework(readCandidate("src/content/framework.json"), content);
    const { recipes, castLayers } = await load("ui/cast.ts");
    if (!Object.hasOwn(recipes, "sentry")) throw new Error("The Hollow requires the sentry cast recipe");
    for (const [id, look] of Object.entries(recipes)) {
      if (!/^[a-z][a-z0-9_]*$/.test(id) || ["head", "hat", "outfit", "coat", "prop"].some(slot => typeof look?.[slot] !== "string")) {
        throw new Error("Invalid cast recipe " + id);
      }
      castLayers(look);
    }
    const { readTiledMap } = await load("ui/maps/tiledMap.ts");
    const art = Object.fromEntries(assets().filter(path => asMapAsset(path) && /\.png$/i.test(path))
      .map(path => [path.replace("src/ui/", "../"), path]));
    const source = readCandidate(bellhollow);
    validateMapObjects(source);
    const map = readTiledMap(JSON.stringify(source), art);
    if (!content.regions[map.region]) throw new Error("Tiled map has an unknown region");
    const milestones = new Set((content.regions[map.region].exploration?.milestones ?? []).map(point => point.id));
    for (const stop of map.stops) {
      for (const action of stop.actions ?? []) if (!content.actions[action]) throw new Error(stop.name + " has an unknown action " + action);
    }
    const linked = [...map.stops, ...map.residents, ...map.lights, ...map.effects,
      ...map.layers.flatMap(layer => [layer, ...layer.images])];
    for (const item of linked) if (item.poi && !milestones.has(item.poi)) throw new Error("Unknown map discovery " + item.poi);
    return { message: "Content, Journal, cast, Bellhollow, area maps and menu theme valid" };
  });
}

function atomicWrite(path, oldRevision, text) {
  const full = onDisk(path);
  const token = full + ".authoring-lock";
  try { writeFileSync(token, "", { flag: "wx" }); }
  catch (error) {
    if (error.code === "EEXIST") throw new Error("Another author is saving " + path);
    throw error;
  }
  const temp = full + "." + randomUUID() + ".tmp";
  try {
    if (read(path).revision !== oldRevision) throw new Error("The file changed on disk. Reload it before saving.");
    writeFileSync(temp, text, { flag: "wx" });
    renameSync(temp, full);
  } finally {
    if (existsSync(temp)) unlinkSync(temp);
    unlinkSync(token);
  }
}

async function resolvedQuests() {
  return withGame(null, async load => {
    const { defaultJournalQuests, orchardQuest, rescueQuest, sideJournalQuests } = await load("content/journalQuests.ts");
    return { defaults: defaultJournalQuests, value: { quests: [orchardQuest, rescueQuest, ...sideJournalQuests] } };
  });
}

async function readDocument(path) {
  if (!fileCatalog().has(path)) throw new Error("Unknown authoring document " + path);
  const result = read(path);
  if (path === journal) {
    const resolved = await resolvedQuests();
    result.value = JSON.parse(JSON.stringify(resolved.value));
    result.defaults = JSON.parse(JSON.stringify(resolved.defaults));
    result.revision = digest(result.revision + JSON.stringify(result.defaults));
  }
  return result;
}

async function save(request, validateOnly = false) {
  const { path, revision } = request;
  const document = await readDocument(path);
  if (revision !== document.revision) throw new Error("The file changed on disk. Reload it before saving.");
  const proposed = request.operations ? patch(document.value, request.operations) : request.value;
  if (!proposed || Array.isArray(proposed) || typeof proposed !== "object") throw new Error("Expected a document object");
  let value = proposed;
  if (path !== journal && isDeepStrictEqual(document.value, value)) return { ...document, message: "No changes" };
  if (path === journal && Array.isArray(value.quests)) {
    const byId = new Map(document.defaults.map(quest => [quest.id, quest]));
    for (const id of byId.keys()) {
      if (value.quests.filter(quest => quest?.id === id).length !== 1) {
        throw new Error("Built-in quest IDs must remain present and unique. Restore the default for " + id + ".");
      }
    }
    value = { quests: value.quests.flatMap(quest => {
      const original = byId.get(quest?.id);
      if (!original) return [quest];
      const changed = Object.entries(quest).filter(([key, field]) => key !== "id" && !isDeepStrictEqual(field, original[key]));
      for (const key of ["introduced", "sources", "story"]) {
        if (original[key] && !Object.hasOwn(quest, key)) changed.push([key, []]);
      }
      return changed.length ? [{ id: quest.id, ...Object.fromEntries(changed) }] : [];
    }) };
  }
  const source = readFileSync(onDisk(path), "utf8");
  const diskRevision = digest(source);
  if (path !== journal && diskRevision !== revision) throw new Error("The file changed on disk. Reload it before saving.");
  if (path === journal && digest(diskRevision + JSON.stringify(document.defaults)) !== revision) {
    throw new Error("The Journal changed on disk. Reload it before saving.");
  }
  // Validate the full draft first so removed or malformed required fields
  // cannot silently fall back to generated defaults.
  await check({ path, value: proposed, journalMaterialized: path === journal });
  if (validateOnly) return { message: "Draft validates", value };
  const text = path === plans ? JSON.stringify(value, null, 2) + "\n"
    : (await import("./json-source.mjs")).formatJsonEdit(source, value);
  atomicWrite(path, diskRevision, text);
  return { ...await readDocument(path), message: "Saved and validated" };
}

function importAsset(source, target) {
  if (!["menu", "village"].includes(target)) throw new Error("Choose Menu or Village artwork");
  if (typeof source !== "string" || !statSync(source).isFile()) throw new Error("Choose an asset file");
  if (statSync(source).size > 25 * 1024 * 1024) throw new Error("The asset exceeds 25 MiB");
  const ext = extname(source).toLowerCase();
  if (target === "village") imageSize(source);
  if (target === "menu" && !images.test(ext) && !fonts.test(ext)) throw new Error("Use an image or font file");
  const slug = source.split(/[\\/]/).at(-1).slice(0, -ext.length).toLowerCase().replace(/[^a-z0-9_-]+/g, "-");
  const folder = "src/ui/art/" + target + "/imported";
  mkdirSync(onDisk(folder), { recursive: true });
  const path = folder + "/" + (slug || "asset") + (target === "village" ? ".png" : ext);
  copyFileSync(source, onDisk(path), constants.COPYFILE_EXCL);
  return { path, message: "Asset added" };
}

function stageLibraryAsset(path) {
  const match = typeof path === "string" && libraryPiece.exec(path);
  if (!match) throw new Error("Choose an individual PNG from an asset collection");
  const [, collection, sheet, filename] = match;
  const source = onDisk(path);
  if (!statSync(source).isFile() || statSync(source).size > 25 * 1024 * 1024) {
    throw new Error("Choose a PNG asset under 25 MiB");
  }
  imageSize(source);
  let folder = "src/ui/art/village/imported";
  mkdirSync(onDisk(folder), { recursive: true });
  for (const segment of [collection, sheet]) {
    folder += "/" + segment;
    mkdirSync(onDisk(folder), { recursive: true });
  }
  const staged = folder + "/" + filename;
  const target = onDisk(staged);
  try {
    copyFileSync(source, target, constants.COPYFILE_EXCL);
  } catch (error) {
    if (error.code !== "EEXIST") throw error;
    if (!readFileSync(target).equals(readFileSync(source))) {
      throw new Error("This map artwork already has a different version. Rename the library PNG to place it separately.");
    }
    return { path: staged, message: "Map artwork is already available" };
  }
  return { path: staged, message: "Map artwork added" };
}

export async function handle(request) {
  switch (request.command) {
    case "catalog": return { ...catalog(), vocabulary: vocabulary() };
    case "get": return readDocument(request.path);
    case "check": return check();
    case "save": return save(request);
    case "checkEdit": return save(request, true);
    case "import": return importAsset(request.source, request.target);
    case "stageLibraryAsset": return stageLibraryAsset(request.path);
    default: throw new Error("Unknown authoring command");
  }
}
