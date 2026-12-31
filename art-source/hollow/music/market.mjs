// Play the same performance into a MIDI file and a small stereo synth.
import assert from 'node:assert/strict'
import * as score from './first-light.mjs'
import { pitch, ppq, publish, sampleRate } from './midi.mjs'

const { bars, bpm, voicings } = score
const voices = [
  { name: 'Market tune', channel: 0, patch: 80, volume: 90, pan: 61, gain: .398 },
  { name: 'Ferry bass', channel: 1, patch: 38, volume: 95, pan: 64, gain: .399 },
  { name: 'Glass reply', channel: 2, patch: 10, volume: 73, pan: 80, gain: .239 },
  { name: 'Picked keys', channel: 3, patch: 4, volume: 78, pan: 45, gain: .293 },
  { name: 'Offbeats', channel: 4, patch: 5, volume: 60, pan: 72, gain: .162 },
  { name: 'Steps', channel: 9, volume: 84, pan: 64, gain: .396 },
].map(part => ({ ...part, notes: [] }))

const tickAt = step => step * ppq / 4 + (step % 2 ? 12 : 0)
const seconds = tick => tick / ppq * 60 / bpm
const sampleAt = tick => Math.round(seconds(tick) * sampleRate)
const duration = sampleAt(bars.length * 4 * ppq)
const tau = Math.PI * 2
const clamp = x => Math.min(1, Math.max(0, x))

// Sample the pitch wheel at 10 ms intervals. Give the lead a little vibrato
// after the attack and let the occasional bass note slide off the end.
function wheel(start, stop, scoop, fall, sing) {
  const bends = []
  const length = seconds(stop - start)
  for (let tick = start; tick < stop; tick += 7) {
    const t = seconds(tick - start)
    let pitch = sing ? .115 * clamp((t - .165) / .21) * Math.sin(tau * 5.25 * t) : 0
    if (scoop) pitch -= 1.95 * clamp(1 - t / .123) ** 2
    if (fall) pitch -= 1.95 * clamp(1 - (length - t) / .24) ** 2
    const value = Math.round(8192 + pitch * 4096)
    if (value !== bends.at(-1)?.[1]) bends.push([tick, value])
  }
  return bends.length > 1 ? bends : undefined
}

function phrase(index, bar, text, level) {
  let step = 0
  for (const token of text.split(' ')) {
    const [note, time = '2'] = token.split(':')
    const n = Number(time)
    if (note !== '-') {
      const key = pitch(note.replace(/[~>!]/g, ''))
      const start = tickAt(bar * 16 + step)
      const next = tickAt(bar * 16 + step + n)
      const stop = note.endsWith('!') ? start + 94 : next - Math.min(n, 2) * [8, 14, 18][index]
      const high = index === 0 ? Math.max(0, key - 73) : 0
      const velocity = level + (step % 4 === 0 ? 6 : 0) - (n === 1 ? 14 : 0) - high
      const bends = wheel(start, stop, note.startsWith('~'), note.startsWith('>'), index === 0)
      voices[index].notes.push({ start, stop, key, velocity, bends })
    }
    step += n
  }
  assert.equal(step, 16, 'Bad phrase length in bar ' + (bar + 1))
}

// A different picking hand in each section. Digits index a chord from low
// to high, dots lift the hand. The little chord stabs sit behind the beat.
const picking = [
  ['0.1.32..0..1..2.', '0..2..1.3...21..', '0.1...2..1.30...', '0..12.3.0.......'],
  ['0..1..2.0...3.1.', '0...21..0.1..2..', '0.1..2..0..31...', '0..12...0.1...2.'],
  ['..1..2.30...1...', '0..2..1...2..1..', '0.....12..0.3...', '0.12....0....21.'],
  ['0.1.2.3.2.1.0.1.', '0.1.3.2.0.1.2.1.', '0.1.2.1.0.2.1.2.', '0..1..2.3...1...'],
]
function accompany(bar, chords, pattern, busy) {
  assert.equal(pattern.length, 16)
  const keys = chords.split(' ').map(name => voicings[name].split(' ').map(pitch))
  for (const [i, slot] of [...pattern].entries()) {
    if (slot === '.') continue
    const key = keys[i >> 3][Number(slot)]
    const start = tickAt(16 * bar + i) + 4
    const stop = Math.min(start + 214, tickAt(16 * bar + 16))
    const velocity = (busy ? 69 : 77) - (i % 2 ? 8 : 0) + (i % 8 === 0 ? 7 : 0)
    voices[3].notes.push({ start, stop, key, velocity })
  }
  const hits = busy ? (bar % 2 ? [3, 6, 11] : [2, 7, 10, 14]) : [0, 8]
  for (const i of hits) {
    const chord = keys[i >> 3]
    for (const j of [0, 1, 3]) {
      const start = tickAt(16 * bar + i) + 8 + j * 6
      const stop = start + (busy ? 145 : 630)
      voices[4].notes.push({ start, stop, key: chord[j], velocity: busy ? 69 : 58 })
    }
  }
}

// Start with a ticking rim, open the full groove at bar 13 and pull it
// right out of the middle eight. All percussion is synthesized.
function steps(bar, busy) {
  const hit = (i, key, velocity, delay = 0) => {
    const start = tickAt(16 * bar + i) + delay
    voices[5].notes.push({ start, stop: start + 85, key, velocity })
  }
  if (bar === 3 || bar === 11 || bar === 27) {
    for (const i of [10, 12, 13, 14, 15]) hit(i, i % 2 ? 42 : 37, 44 + (i - 10) * 7)
  }
  if (!busy && !(bar >= 4 && bar <= 11) && bar !== 26) return
  if (busy || bar >= 8) {
    for (const i of (bar % 2 ? [0, 6, 10] : [0, 7, 8])) hit(i, 36, i === 0 ? 96 : i === 7 ? 57 : 79)
  }
  for (const i of [4, 12]) {
    if (i === 12 && bar === 11) continue
    hit(i, busy ? 38 : 37, busy ? 91 : 69, 12)
  }
  for (const i of (busy ? [0, 2, 4, 6, 8, 10, 12, 14] : [2, 6, 10, 14])) {
    hit(i, i === 14 && busy && bar % 4 === 2 ? 46 : 42, i % 4 ? 59 : 34)
  }
  if (busy && bar % 4 === 3) {
    hit(11, 38, 42)
    hit(14, 38, 55)
    hit(15, 42, 43)
  }
}

bars.forEach(([chords, tune, bass, reply], bar) => {
  const busy = (bar >= 12 && bar < 20) || (bar >= 28 && bar < 34)
  const bridge = bar >= 20 && bar < 28
  const pattern = picking[busy ? 2 : bridge ? 3 : bar < 4 ? 0 : 1][bar % 4]
  phrase(0, bar, tune, busy ? 96 : bridge ? 64 : 88)
  phrase(1, bar, bass, busy ? 95 : 83)
  phrase(2, bar, reply, bridge ? 104 : bar < 4 ? 83 : 73)
  accompany(bar, chords, bar === 35 ? '0..1..2.3.......' : pattern, busy)
  steps(bar, busy)
})

for (const { notes } of voices) {
  const ends = new Map()
  for (const { start, stop, key } of notes.sort((a, b) => a.start - b.start)) {
    assert(start >= (ends.get(key) ?? 0), 'Overlapping attacks at ' + start)
    ends.set(key, stop)
  }
}

// A short bright attack above a hollow pulse makes the lead sound picked.
// As the upper partials die away the pitch wheel becomes more audible.
function tone(channel, p, t, velocity) {
  const f = Math.sin(p)
  switch (channel) {
    case 0: {
      const bite = Math.exp(-t * 11) * velocity
      const pulse = Math.tanh(2.8 * (f + .4 * Math.sin(2 * p) + .24 * Math.sin(3 * p)))
      const twang = Math.sin(2 * p + .7 * Math.sin(3 * p)) + .42 * Math.sin(5 * p) + .24 * Math.sin(8 * p)
      const pick = Math.sin(p + 2.45 * bite * Math.sin(3 * p + .23))
      const body = .45 * pulse + .34 * pick + .16 * Math.sin(p * 1.004) + (.146 + .285 * bite) * twang
      return body * (.64 * Math.exp(-t * 1.05) + .36 * Math.exp(-t * 4.6))
    }
    case 1: {
      const snap = Math.exp(-t * 9)
      const rounded = Math.sin(p + (.55 + .82 * snap) * Math.sin(p))
      return (.59 * rounded + .31 * f + (.13 + .11 * snap) * Math.sin(3 * p) + .092 * Math.sin(4 * p + .43 * Math.sin(5 * p))) * (.57 + .43 * snap)
    }
    case 2: {
      const shine = Math.exp(-t * 16)
      return (.73 * Math.sin(p + (.19 + .94 * shine) * Math.sin(2.01 * p))
        + .24 * Math.sin(p * 3) + .13 * Math.sin(p * 4.016) * shine) * Math.exp(-t * 3.6)
    }
    case 3:
      return (.7 * Math.sin(p + (2.35 * Math.exp(-t * 14) + .28) * Math.sin(p * 2.002)) + .27 * Math.sin(p * 2 + .56 * Math.sin(p * 3)) + .13 * Math.sin(5 * p)) * Math.exp(-t * 4.5)
    case 4:
      return (.56 * Math.tanh(1.8 * f) + .35 * Math.sin(p * .994 + .75 * Math.sin(2 * p))) * Math.exp(-t * 4.3)
  }
}

let seed = 413
function percussion(key, t, hiss, rim) {
  if (key === 36) {
    const thud = Math.sin(tau * (58 * t + 1.72 * (1 - Math.exp(-78 * t))))
    return (1.14 * thud + .22 * hiss * Math.exp(-450 * t)) * Math.exp(-t * 14)
  }
  if (key === 37) {
    return (.48 * Math.sin(tau * 620 * t) + .35 * Math.sin(tau * 1030 * t) + rim) * Math.exp(-t * 63)
  }
  if (key === 38) {
    const snap = t < .009 ? 1 : t < .017 ? .6 : t < .024 ? .95 : .69
    const shell = Math.sin(tau * (182 * t + .74 * (1 - Math.exp(-110 * t))))
    return .45 * shell * Math.exp(-t * 34) + 1.01 * rim * snap * Math.exp(-t * 16)
  }
  return .36 * hiss * Math.exp(-t * (key === 46 ? 15 : 59))
}

const dry = new Float32Array(duration * 2)
const send = new Float32Array(duration * 2)
function play({ channel, notes, pan, gain }) {
  for (const { start, stop, key, velocity, bends } of notes) {
    const first = sampleAt(start)
    const length = sampleAt(stop) - first
    const tail = channel === 9 ? .25 : [.133, .042, .43, .29, .15][channel]
    const base = tau * 440 / sampleRate * 2 ** ((key - 69) / 12)
    const level = gain * (velocity / 100) ** 1.3
    const balance = (pan - 64) / 64
    const wet = channel === 9 ? (key === 38 ? .25 : 0) : [1.31, .1, 1.23, .85, .7][channel]
    let phase = 0, delta = base, bend = 0
    let last = 0, low = 0, mid = 0
    for (let i = 0; i < length + tail * sampleRate; i++) {
      const t = i / sampleRate
      let sample
      if (channel === 9) {
        seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
        const white = seed / 0x80000000 - 1
        low += .06 * (white - low)
        mid += .54 * (white - mid)
        sample = percussion(key, t, white - last, mid - low) * Math.min(1, t * 1400)
        last = white
      } else {
        if (bends && bend < bends.length && i + first >= sampleAt(bends[bend][0])) {
          delta = base * 2 ** ((bends[bend++][1] - 8192) / 49152)
        }
        phase += delta
        const attack = Math.min(1, t / (channel === 4 ? .011 : .002))
        const release = clamp(1 - (i - length) / (tail * sampleRate))
        sample = tone(channel, phase, t, velocity / 100) * attack * release ** 2
      }
      const pos = 2 * ((first + i) % duration)
      const left = sample * level * (1 - balance)
      const right = sample * level * (1 + balance)
      dry[pos] += left
      dry[pos + 1] += right
      send[pos] += left * wet
      send[pos + 1] += right * wet
    }
  }
}

function mix() {
  for (const voice of voices) play(voice)
  // Wrap the reverb and the tempo-synced taps onto the head of the loop.
  for (const [time, l, r] of [
    [.026, .071, -.028], [.039, -.022, .076], [.053, .075, .041], [.071, .045, .066],
    [.091, -.045, .027], [.113, .032, -.038], [.129, -.026, .042], [.157, .033, -.019],
    [.188, .024, .015], [.236, -.018, .02], [30 / bpm, .118, .06], [45 / bpm, .078, .129],
    [75 / bpm, .036, .027],
  ]) {
    let target = Math.round(time * sampleRate) * 2
    let left = 0, right = 0
    for (let i = 0; i < send.length; i += 2) {
      left += .45 * (send[i + 1] - left)
      right += .45 * (send[i] - right)
      dry[target++] += left * l
      dry[target++] += right * r
      if (target === dry.length) target = 0
    }
  }
  const pcm = Buffer.alloc(dry.length * 2)
  for (let i = 0; i < dry.length; i++) pcm.writeInt16LE(Math.round(21000 * Math.tanh(.86 * dry[i])), i * 2)
  return pcm
}

publish('first-light', score, voices, mix())
