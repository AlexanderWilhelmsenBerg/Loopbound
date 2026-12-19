import { existsSync, readFileSync, writeFileSync, copyFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const root = fileURLToPath(new URL(".", import.meta.url));
const native = join(root, "android");
const main = join(native, "app/src/main");
const cap = fileURLToPath(new URL("../node_modules/@capacitor/cli/bin/capacitor", import.meta.url));
const options = { cwd: root, stdio: "inherit", windowsHide: true };
const first = !existsSync(native);
if (
  !first &&
  !readFileSync(join(native, "app/build.gradle"), "utf8").includes('applicationId "com.loopbound.hollow"')
)
  throw new Error("Unexpected Android project in jrpg/android");

execFileSync(process.execPath, [cap, first ? "add" : "sync", "android"], options);
const manifest = join(main, "AndroidManifest.xml");
const activity = 'android:name=".MainActivity"';
const xml = readFileSync(manifest, "utf8")
  .replace(/android:(icon|roundIcon)="[^"]+"/g, 'android:$1="@drawable/pendant"')
  .replace(/\s+android:screenOrientation="[^"]+"/g, "")
  .replace(activity, activity + ' android:screenOrientation="sensorLandscape"')
  .replace("@style/AppTheme.NoActionBarLaunch", "@style/AppTheme.NoActionBar");
if (!xml.includes("sensorLandscape") || !xml.includes("@drawable/pendant"))
  throw new Error("Unexpected Capacitor manifest");
writeFileSync(manifest, xml);
copyFileSync(join(root, "pendant.xml"), join(main, "res/drawable/pendant.xml"));
copyFileSync(join(root, "MainActivity.java"), join(main, "java/com/loopbound/hollow/MainActivity.java"));
const windows = process.platform === "win32";
const args = [":app:assembleDebug", "--console=plain"];
execFileSync(windows ? "cmd.exe" : "./gradlew", windows ? ["/d", "/c", "gradlew.bat", ...args] : args, {
  ...options,
  cwd: native,
});
const apk = join(root, "Loopbound-The-Hollow-debug.apk");
copyFileSync(join(native, "app/build/outputs/apk/debug/app-debug.apk"), apk);
console.log(apk);
