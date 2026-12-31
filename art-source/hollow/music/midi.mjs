import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

export const ppq = 480
export const sampleRate = 48000

export function pitch(note) {
  const [, letter, accidental, octave] = /^([A-G])([#b]?)(\d)$/.exec(note)
  return 12 * (Number(octave) + 1) + 'C D EF G A B'.indexOf(letter)
    + ({ '#': 1, b: -1, '': 0 })[accidental]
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

function track(events, endTick) {
  let cursor = 0
  const data = []
  for (const [tick, event] of [...events, [endTick, meta(47, [])]]) {
    assert(tick >= cursor)
    data.push(...variable(tick - cursor), ...event)
    cursor = tick
  }
  return chunk('MTrk', data)
}

function midi(parts, { title, bpm, sharps = 1 }, endTick) {
  const header = chunk('MThd', [0, 1, ...bytes(parts.length + 1, 2), ...bytes(ppq, 2)])
  const conductor = track([
    [0, label(3, title)], [0, meta(81, bytes(Math.round(60000000 / bpm), 3))],
    [0, meta(88, [4, 2, 24, 8])], [0, meta(89, [sharps, 0])],
    [0, label(6, 'loopStart')], [endTick, label(6, 'loopEnd')],
  ], endTick)
  const tracks = parts.map(({ name, channel, patch, volume, pan, notes }) => {
    const events = [[0, label(3, name)], [0, [176 + channel, 7, volume]], [0, [176 + channel, 10, pan]]]
    if (patch !== undefined) events.push([0, [192 + channel, patch]])
    for (const { start, stop, key, velocity, bends } of notes) {
      assert(key >= 0 && key < 128 && velocity > 0 && velocity < 128 && stop > start)
      // Wheel values use the General MIDI default range of two semitones.
      const wheel = (tick, value) => [tick, [224 + channel, value & 127, value >> 7]]
      if (bends) events.push(wheel(start, bends[0][1]))
      events.push([start, [144 + channel, key, velocity]])
      if (bends) {
        for (const [tick, value] of bends.slice(1)) events.push(wheel(tick, value))
      }
      events.push([stop, [128 + channel, key, 0]])
      if (bends) events.push(wheel(stop, 8192))
    }
    return track(events.sort((a, b) => a[0] - b[0]), endTick)
  })
  return Buffer.concat([header, conductor, ...tracks])
}

export function publish(stem, score, parts, pcm) {
  const output = fileURLToPath(new URL('../../../art-previews/hollow/music/', import.meta.url))
  const endTick = score.bars.length * 4 * ppq
  assert.equal(pcm.length, 4 * Math.round(endTick * sampleRate * 60 / score.bpm / ppq))
  mkdirSync(output, { recursive: true })
  const base = join(output, stem)
  writeFileSync(base + '.mid', midi(parts, score, endTick))
  const { title } = score
  const tags = ['-metadata', 'title=' + title, '-metadata', 'album=Loopbound']
  const result = spawnSync('ffmpeg', [
    '-v', 'error', '-y', '-f', 's16le', '-ar', String(sampleRate), '-ac', '2', '-i', 'pipe:0',
    ...tags, '-c:a', 'libmp3lame', '-b:a', '192k', base + '.mp3',
    ...tags, '-c:a', 'libvorbis', '-q:a', '6', base + '.ogg',
  ], { input: pcm, stdio: ['pipe', 'inherit', 'inherit'] })
  if (result.error) throw result.error
  assert.equal(result.status, 0)
}
