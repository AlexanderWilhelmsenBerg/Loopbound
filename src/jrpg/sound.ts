let audio: AudioContext | undefined;
let muted = localStorage.getItem("hollow.mute") === "1";
export const isMuted = () => muted;
export function toggleMute() {
  muted = !muted;
  localStorage.setItem("hollow.mute", muted ? "1" : "0");
  play("menu");
}
const notes = {
  menu: [494, 740],
  found: [440, 554, 659, 988],
  gather: [659, 784, 988, 1318],
  combat_melee: [145, 78, 62],
  guard: [247, 196],
  stealth: [370, 294, 247],
  spellcast_evocation: [330, 494, 660, 988, 1320],
  drink: [392, 523],
  ready: [330, 247],
};
export function play(cue: keyof typeof notes) {
  if (muted || !window.AudioContext) return;
  audio ??= new AudioContext();
  if (audio.state === "suspended") void audio.resume();
  const ctx = audio;
  notes[cue].forEach((hz, i) => {
    const osc = ctx.createOscillator(),
      gain = ctx.createGain();
    const t = ctx.currentTime + i * 0.085;
    osc.type = cue === "combat_melee" ? "sawtooth" : "triangle";
    osc.frequency.value = hz;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.085, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.41);
  });
}
