// Run with Node and FFmpeg. Both the MIDI writer and chip synth play the same events.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { bars, bpm, rhythm, title } from './bellhollow.mjs'

const output = fileURLToPath(new URL('../../../art-previews/hollow/music/', import.meta.url))
const ppq = 480
const endTick = bars.length * 4 * ppq
const sampleRate = 48000
const peakTarget = 15500 // int16, leaving room for sound effects
const sampleAt = tick => Math.round(tick * sampleRate * 60 / bpm / ppq)
const voices = [
  // General MIDI patches are portable stand-ins for the chip oscillators.
  { name: 'Hollow pulse', channel: 0, patch: 80, volume: 86, pan: 60, gain: 0.32, gate: 0.91 },
  { name: 'Round answer', channel: 1, patch: 79, volume: 79, pan: 74, gain: 0.23, gate: 0.86 },
  { name: 'Triangle bass', channel: 2, patch: 38, volume: 84, pan: 64, gain: 0.43, gate: 0.83 },
  { name: 'Pluck', channel: 3, patch: 80, volume: 75, pan: 51, gain: 0.33, gate: 0.53 },
  { name: 'Noise', channel: 9, volume: 56, pan: 64, gain: 0.26 },
]

function pitch(note) {
  const [, letter, accidental, octave] = /^([A-G])([#b]?)(\d)$/.exec(note)
  return 12 * (Number(octave) + 1) + 'C D EF G A B'.indexOf(letter)
    + ({ '#': 1, b: -1, '': 0 })[accidental]
}

function sequence({ channel, gate }) {
  const notes = []
  bars.forEach((bar, i) => {
    let step = 0
    function add(key, length, velocity) {
      const start = (16 * i + step) * ppq / 4
      notes.push({ key, start, stop: start + Math.round(length * ppq / 4), velocity })
    }
    if (channel === 9) {
      for (const hit of rhythm[i]) {
        if (hit === 'x') add(42, 0.3, 50)
        if (hit === 's') add(37, 0.55, 66)
        step++
      }
    } else {
      for (const token of bar[channel].split(' ')) {
        const [note, duration = '2'] = token.split(':')
        const length = Number(duration)
        if (note !== '-') {
          const accent = step % 8 === 0 ? 10 : step % 4 === 0 ? 5 : 0
          const velocity = 83 + accent - (length === 1 ? 12 : 0) + (i === 8 && channel === 1 ? 12 : 0)
          add(pitch(note), length - Math.min(2, length) * (1 - gate), velocity)
        }
        step += length
      }
    }
    assert.equal(step, 16, 'Check bar ' + (i + 1) + ' on channel ' + channel)
  })
  return notes
}

// Standard MIDI file, type 1. Delta times and meta-event sizes use base-128 digits.
function variable(n) {
  const bytes = [n & 127]
  while ((n >>= 7)) bytes.unshift(128 | (n & 127))
  return bytes
}
const bytes = (n, size) => Array.from({ length: size }, (_, i) => (n >> (8 * (size - i - 1))) & 255)
const meta = (type, data) => [255, type, ...variable(data.length), ...data]
const label = (type, text) => meta(type, Buffer.from(text))
const chunk = (tag, data) => Buffer.from([...Buffer.from(tag), ...bytes(data.length, 4), ...data])

function track(events) {
  let cursor = 0
  const data = []
  for (const [tick, event] of [...events, [endTick, meta(47, [])]]) {
    assert(tick >= cursor)
    data.push(...variable(tick - cursor), ...event)
    cursor = tick
  }
  return chunk('MTrk', data)
}

function midi(parts) {
  const header = chunk('MThd', [0, 1, ...bytes(parts.length + 1, 2), ...bytes(ppq, 2)])
  const conductor = track([
    [0, label(3, title)], [0, meta(81, bytes(Math.round(60000000 / bpm), 3))],
    [0, meta(88, [4, 2, 24, 8])], [0, meta(89, [1, 0])],
    [0, label(6, 'loopStart')], [endTick, label(6, 'loopEnd')],
  ])
  const tracks = parts.map(({ name, channel, patch, volume, pan, notes }) => {
    const events = [[0, label(3, name)], [0, [176 + channel, 7, volume]], [0, [176 + channel, 10, pan]]]
    if (patch !== undefined) events.push([0, [192 + channel, patch]])
    for (const { start, stop, key, velocity } of notes) {
      events.push([start, [144 + channel, key, velocity]], [stop, [128 + channel, key, 0]])
    }
    return track(events)
  })
  return Buffer.concat([header, conductor, ...tracks])
}

// Band-limit each voice at its own pitch. Keep the high notes soft and leave
// the little gaps between notes dry so the two melodies stay separate.
const tau = 2 * Math.PI
function wavetable(channel, hz) {
  const table = new Float32Array(1024)
  for (let h = 1; h <= 24 && h * hz < 13000; h++) {
    const angle = h * Math.PI
    const amplitude = [
      Math.sin(angle * 0.32) / h ** 1.25,                  // pulse
      h % 2 ? 1 / h ** 1.7 : 0,                          // rounded square
      h % 2 ? Math.sin(angle / 2) / h ** 2 : 0,           // triangle
      Math.sin(angle * 0.2) / h ** 1.28,                  // narrow pulse
    ][channel] * Math.exp(-Math.pow((h - 1) * hz / 5600, 2))
    for (let i = 0; i < table.length; i++) table[i] += amplitude * Math.sin(tau * h * i / table.length)
  }
  const peak = Math.max(...table)
  return table.map(x => x / peak)
}

function render(parts) {
  const mix = new Float32Array(2 * sampleAt(endTick))
  let seed = 1703
  for (const { channel, gain, pan, notes } of parts) {
    const tables = new Map()
    for (const { start, stop, key, velocity } of notes) {
      const hz = 440 * 2 ** ((key - 69) / 12)
      if (channel !== 9 && !tables.has(key)) tables.set(key, wavetable(channel, hz))
      const wave = tables.get(key)
      const first = sampleAt(start)
      const length = sampleAt(stop) - first
      let phase = 0
      let previous = 0
      for (let i = 0; i < length; i++) {
        const time = i / sampleRate
        const left = (length - i - 1) / sampleRate
        let value
        if (channel === 9) {
          seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
          const bit = seed >>> 31 ? 1 : -1
          previous += (bit - previous) * (key === 37 ? 0.23 : 0.54)
          value = previous * Math.exp(-time * (key === 37 ? 54 : 105))
        } else {
          const vibrato = channel < 2 ? Math.min(1, Math.max(0, (time - 0.17) / 0.17)) : 0
          phase += hz / sampleRate * (1 + vibrato * 0.004 * Math.sin(tau * 5 * time))
          const envelope = channel === 3 ? Math.exp(-time * 16) : 0.72 + 0.28 * Math.exp(-time * 10)
          value = wave[Math.floor(phase * wave.length) % wave.length] * envelope
        }
        const edge = Math.min(1, time / (channel === 9 ? 0.001 : 0.005), left / 0.022)
        const mono = value * gain * velocity / 90 * edge
        mix[2 * (first + i)] += mono * (1 - (pan - 64) / 64)
        mix[2 * (first + i) + 1] += mono * (1 + (pan - 64) / 64)
      }
    }
  }
  const peak = mix.reduce((p, x) => Math.max(p, Math.abs(x)), 0)
  const pcm = Buffer.alloc(2 * mix.length)
  for (let i = 0; i < mix.length; i++) pcm.writeInt16LE(Math.round(mix[i] * peakTarget / peak), 2 * i)
  return pcm
}

assert.equal(rhythm.length, bars.length)
for (const bar of bars) assert.equal(bar.length, voices.length - 1)
const parts = voices.map(voice => ({ ...voice, notes: sequence(voice) }))
mkdirSync(output, { recursive: true })
const base = join(output, 'bellhollow')
writeFileSync(base + '.mid', midi(parts))
const pcm = render(parts)
const tags = ['-metadata', 'title=' + title, '-metadata', 'album=Loopbound']
const result = spawnSync('ffmpeg', [
  '-v', 'error', '-y', '-f', 's16le', '-ar', String(sampleRate), '-ac', '2', '-i', 'pipe:0',
  ...tags, '-c:a', 'libmp3lame', '-b:a', '192k', base + '.mp3',
  ...tags, '-c:a', 'libvorbis', '-q:a', '6', base + '.ogg',
], { input: pcm, stdio: ['pipe', 'inherit', 'inherit'] })
if (result.error) throw result.error
assert.equal(result.status, 0)
