// Encode the 640 × 360 RGB capture from living-paths.gd. Keep the timing
// and labels in the clip definitions beside the input waypoints.
import {readFileSync,statSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {join,resolve} from 'node:path';

const folder = resolve(process.argv[2]);
const input = join(folder, 'tour.rgb');
const output = join(folder, 'tour.mp4');
const supper = process.argv[3]==="supper";
const script = supper || process.argv[3]==="town" ? "town-day.gd" : "living-paths.gd";
const file = readFileSync(new URL(script,import.meta.url),'utf8').replaceAll('\r\n','\n');
const clips = JSON.parse(file.split(supper ? 'const SUPPER := ' : 'const CLIPS := ')[1].split('\n]')[0]+'\n]');
const fonts = 'games/hollow/field/type/';
const filters = [
  'pad=640:402:0:42:color=0x101d20',
  'drawbox=x=0:y=40:w=640:h=2:color=0xb48343:t=fill'
];
let frame = 0;
for (const [,place,detail,,length] of clips) {
  const show = ":enable='between(n,"+frame+","+(frame+length-1)+")'";
  filters.push("drawtext=fontfile="+fonts+"Almendra-Bold.ttf:text='"+place+"':x=16:y=10:fontsize=23:fontcolor=0xffe2a5"+show);
  filters.push("drawtext=fontfile="+fonts+"CrimsonText-SemiBold.ttf:text='"+detail+"':x=w-tw-16:y=13:fontsize=17:fontcolor=0xe9e2c7"+show);
  frame+=length;
}
if (statSync(input).size!==frame*640*360*3) throw Error('Incomplete field tour');
execFileSync('ffmpeg',['-v','error','-n','-nostdin','-f','rawvideo','-pix_fmt','rgb24','-s','640x360','-framerate','30','-i',input,
  '-vf',filters.join(','),'-an','-c:v','libx264','-crf','19','-preset','slow','-pix_fmt','yuv420p','-movflags','+faststart',output],
  {stdio:'inherit'});
execFileSync('ffmpeg',['-v','error','-xerror','-nostdin','-i',output,'-f','null','-'],{stdio:'inherit'});
console.log('Verified',frame,'frames in',output);
