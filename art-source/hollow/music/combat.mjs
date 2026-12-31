// Render with node art-source/hollow/music/combat.mjs (FFmpeg on PATH).
// Each row is four beats. The voices are lead, bass, then the answering pulse.
// Default eighths, :n for n sixteenths, ! for a short stab and ~ for a slide.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { pitch, sampleRate } from './midi.mjs'

const battle = [
  // An interrupted challenge over a descending bass.
  ['- A4! D5! - F5:3 E5:1 D5 A4',        'D2:3 A2:1 D3 D2 - D3 C3 A2',    '-:4 F4! A4! -:4 A3 D4'],
  ['~Bb4:3 A4:1 G4 E4 -:6 G4',           'C2 G2 C3:3 G2:1 C2 G2 E3 C3',  'E4:4 -:4 E5:1 D5:1 C5:1 Bb4:1 A4 G4!'],
  ['F4:3 A4:1 D5! - ~G5:4 F5 D5',       'Bb1:3 F2:1 Bb2 D3 F2 Bb2 A2 F2','D4 F4! -:4 D4 F4 Bb4 A4'],
  ['C#5:3 E5:1 A4:4 -:8',                'A1 E2 A2 C#3 E3 D3 C#3 E2',    'E4:4 -:4 C#5:1 A4:1 E4:1 C#4:1 -:4'],

  ['- A4! D5! - F5:3 E5:1 D5 A4',        'D2:3 A2:1 D3 D2 A2:3 D3:1 C3 A2','-:4 F4! A4! -:4 F4 D4'],
  ['~Bb4:3 D5:1 G5 F5 E5:3 -:1 C5 E5', 'C2 G2 C3:3 G2:1 C2:3 E2:1 G2 C3','E4 G4 -:4 C5 G4 E4 C4'],
  ['F5:3 C5:1 A4 F4 - G4 A4 Bb4',       'A1:3 E2:1 A2 C3 F2 C3 A2 F2',   'A4:4 - F4 C5 A4 F4 C4'],
  ['A4 E5:1 C#5:1 A4 G4 E4:4 -:4',     'A1 E2 A2:3 G2:1 E2:3 -:1 A1 A2','E4:4 -:4 C#4 E4:1 G4:1 A4 C#5'],

  // A moment to breathe. Let the thin pulse take the high line.
  ['-:8 Bb4:3 A4:1 G4 D4',               'G2:5 D3:1 G3 F3 D3 Bb2 A2',    'D5:3 F5:1 ~G5:5 F5:1 D5 Bb4 A4'],
  ['~F4:5 -:1 A4 C5:4 -:4',              'F2:5 C3:1 F3 E3 C3 A2 F2',     'C5:3 A4:1 F4:4 A4 C5 F5:3 E5:1'],
  ['D5:3 G5:1 F5 D5 Bb4:3 A4:1 G4 F4', 'Eb2:3 Bb2:1 Eb3 Bb2 G2:3 Bb2:1 Eb3 G2','Bb4:4 -:4 D5:3 C5:1 Bb4 G4'],
  ['~E4:4 - A4 C#5 E5 G5:3 E5:1',      'E2 A2 C#3 E3 A2:3 E2:1 A1 A2', 'C#4 E4:1 G4:1 A4 C#5 -:4 E4 A4'],

  // The challenge returns a third higher and tumbles back to the first bass hit.
  ['- D5! F5! - ~A5:3 G5:1 F5 D5',      'D2:3 A2:1 D3 D2 - D3 F3 D3',   '-:4 A4! D5! -:4 D4 F4'],
  ['~Bb5:4 G5 F5 D5:3 -:1 Bb4 D5',      'Bb1 F2 Bb2:3 F2:1 D3 Bb2 F2 D2','D5:4 -:4 F4 D4 F4 Bb4'],
  ['E5:3 G5:1 E5 C5 ~F5:4 D5 Bb4',     'C2:3 G2:1 C3 G2 Bb1:3 F2:1 Bb2 D3','G4 C5 - E4 F4 D4 Bb3 D4'],
  ['A4:3 C#5:1 E5 G5 ~A5:3 -:1 E5 C#5','A1 E2 A2 C#3 E3:3 A2:1 G2 E2','E4:4 A4:3 G4:1 E4:4 C#4 E4'],
]

// Answer the two stabs in D major with the second one lifted to F sharp.
const victory = [
  ['-:1 D5!:3 F#5! A5:3 G5:1 E5 A4 C#5','D2:3 A2:1 D3 F#3 A2:3 E3:1 G3 E3','F#4! A4! D5:4 C#5 A4 G4 E4'],
  ['~D5:3 F#5:1 E5 F#5:5 -:5',         'D3:3 A2:1 D2:8 -:4',             'A4 D5 F#5 A5:1 D6:5 -:4'],
]

const tau = Math.PI * 2
const voices = [
  { gain: .37, pan: -.075, gate: .93, release: .072 },
  { gain: .41, pan: 0, gate: .82, release: .035 },
  { gain: .235, pan: .23, gate: .79, release: .13 },
]

function tone(part, phase, t, bright) {
  const sin = Math.sin(phase)
  const pluck = Math.exp(-t * 13)
  if (part === 1) {
    const fm = Math.sin(phase + (.65 + .89 * pluck) * sin)
    return (.58 * fm + .35 * sin + .13 * Math.sin(3 * phase)) * (.62 + .38 * pluck)
  }
  if (part === 2) {
    const bell = Math.sin(phase + (.23 + pluck) * Math.sin(2.01 * phase))
    return (.7 * bell + .22 * Math.sin(3 * phase) + .1 * Math.sin(5 * phase)) * Math.exp(-t * 2.9)
  }
  const pick = Math.sin(phase + pluck * 1.68 * Math.sin(phase * 3))
  const pulse = Math.tanh(2.9 * (sin + .38 * Math.sin(2 * phase)))
  const ring = Math.sin(phase * 2 + .6 * Math.sin(phase * 3))
  return (.46 * pulse + .27 * pick + .21 * Math.sin(phase * 1.004)
    + (bright ? .18 : .1) * ring) * (.78 + .22 * pluck) * Math.exp(-t * .82)
}

function render(name, bars, bpm, loop) {
  const step = sampleRate * 15 / bpm
  const frames = Math.round(bars.length * 16 * step)
  const mix = new Float32Array(frames * 2)
  const echo = new Float32Array(frames * 2)
  function add(frame, value, pan, send) {
    if (!loop && frame >= frames) return
    const pos = 2 * (frame % frames)
    mix[pos] += value * (1 - pan)
    mix[pos + 1] += value * (1 + pan)
    echo[pos] += value * (1 - pan) * send
    echo[pos + 1] += value * (1 + pan) * send
  }
  function play(part, start, note, count) {
    const { gain, pan, gate, release } = voices[part]
    const midi = pitch(note.replace(/[~!]/g, ''))
    const delta = tau * 440 * 2 ** ((midi - 69) / 12) / sampleRate
    const hold = (note.endsWith('!') ? .85 : count * gate) * step
    const velocity = (count === 1 ? .79 : 1) * (start % 4 ? .93 : 1.08)
    const level = gain * velocity * (1 - Math.max(0, midi - 74) * .016)
    const bend = note.startsWith('~')
    const first = Math.round(start * step)
    let phase = 0
    for (let i = 0; i < hold + release * sampleRate; i++) {
      const t = i / sampleRate
      const slide = bend ? -.102 * Math.max(0, 1 - t / .081) ** 2 : 0
      const vibrato = part === 0 && t > .13 ? .005 * Math.sin(tau * (t - .13) * 5.4) : 0
      phase += delta * (1 + slide + vibrato)
      const envelope = Math.min(1, t * 490) * Math.min(1, 1 - (i - hold) / (release * sampleRate)) ** 2
      add(first + i, tone(part, phase, t, !loop) * level * envelope, pan, part === 1 ? .05 : 1)
    }
  }

  let seed = 8401
  function drum(index, kind, level) {
    const first = Math.round(step * index)
    let low = 0
    for (let i = 0; i < .32 * sampleRate; i++) {
      const t = i / sampleRate
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      const noise = seed / 0x80000000 - 1
      low += .42 * (noise - low)
      let value
      if (kind === 'kick') {
        value = Math.sin(tau * (57 * t + 1.6 * (1 - Math.exp(-95 * t)))) * Math.exp(-t * 17)
      } else if (kind === 'snare') {
        value = .43 * Math.sin(tau * (194 * t + .62 * (1 - Math.exp(-109 * t)))) * Math.exp(-t * 33)
          + low * Math.exp(-t * 20)
      } else {
        value = (noise - low) * Math.exp(-t * (kind === 'open' ? 19 : 74))
      }
      add(first + i, value * level * Math.min(1, t * 1600), kind === 'hat' ? -.22 : 0, .11)
    }
  }

  bars.forEach((row, bar) => {
    const offset = 16 * bar
    row.forEach((line, part) => {
      let beat = 0
      for (const token of line.split(' ')) {
        const [note, length = '2'] = token.split(':')
        if (note !== '-') play(part, offset + beat, note, Number(length))
        beat += Number(length)
      }
      assert.equal(beat, 16, 'Check bar ' + (bar + 1) + ' voice ' + part)
    })
    if (!loop) {
      drum(offset, 'kick', .4)
      drum(offset, 'open', .16)
      for (const i of (bar === 0 ? [3, 4, 8, 12, 14, 15] : [4, 6])) drum(offset + i, 'snare', .23)
      return
    }
    const sparse = bar === 8 || bar === 9
    const kicks = sparse ? [0, 10] : bar % 2 ? [0, 3, 8, 10] : [0, 6, 8]
    for (const i of kicks) drum(offset + i, 'kick', i === 0 ? .48 : .36)
    for (const i of sparse ? [8] : [4, 12]) drum(offset + i, 'snare', .36)
    for (let i = 0; i < 16; i += sparse ? 4 : 2) {
      drum(offset + i, i === 14 && bar % 2 === 0 ? 'open' : 'hat', i % 4 ? .16 : .085)
    }
    if (bar % 4 === 3) {
      for (const i of [11, 14, 15]) drum(offset + i, 'snare', i === 15 ? .3 : .17)
    }
  })

  // Wrap only the battle loop. Leave the victory cue's final decay clear.
  for (const [delay, left, right] of [[.038, .05, .09], [.076, .08, .05], [30 / bpm, .12, .066], [45 / bpm, .045, .098]]) {
    let target = Math.round(delay * sampleRate) * 2
    for (let i = 0; i < echo.length; i += 2) {
      if (target >= mix.length) {
        if (!loop) break
        target = 0
      }
      mix[target++] += echo[i + 1] * left
      mix[target++] += echo[i] * right
    }
  }
  const pcm = Buffer.alloc(4 * frames)
  for (let i = 0; i < mix.length; i++) {
    const tail = loop ? 1 : Math.min(1, (mix.length - i - 1) / (.19 * sampleRate * 2))
    pcm.writeInt16LE(Math.round(19800 * tail * Math.tanh(.91 * mix[i])), i * 2)
  }
  const dir = new URL('../../../games/hollow/field/music/', import.meta.url)
  mkdirSync(dir, { recursive: true })
  const output = fileURLToPath(new URL(name + '.ogg', dir))
  const result = spawnSync('ffmpeg', ['-v', 'error', '-y', '-f', 's16le', '-ar', String(sampleRate),
    '-ac', '2', '-i', 'pipe:0', '-c:a', 'libvorbis', '-q:a', '6', output],
  { input: pcm, stdio: ['pipe', 'inherit', 'inherit'] })
  if (result.error) throw result.error
  assert.equal(result.status, 0)
}

render('battle', battle, 136, true)
render('victory', victory, 144, false)
