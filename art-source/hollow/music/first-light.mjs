// First Light at Well Market • Bellhollow
// Each row has a chord for each half-bar, then the tune, bass and bell reply.
// Numbers after ":" count sixteenths. Default duration is an eighth.
// "-" rests, "~" scoops into the note, ">" falls away and "!" clips it.
export const title = 'First Light at Well Market'
export const bpm = 90
export const sharps = 2
export const voicings = {
  D: 'A3 D4 F#4 A4', Dadd9: 'A3 D4 E4 F#4', D6: 'A3 B3 D4 F#4',
  Dmaj7: 'A3 C#4 E4 F#4', D7: 'A3 C4 D4 F#4', G: 'B3 D4 G4 A4',
  Gmaj7: 'G3 B3 D4 F#4', Gm: 'Bb3 D4 G4 A4', A: 'A3 C#4 E4 A4',
  A6: 'A3 C#4 E4 F#4', A7: 'G3 A3 C#4 E4', As: 'G3 B3 D4 E4',
  Bm: 'F#3 A3 D4 F#4', Bm9: 'A3 C#4 D4 F#4', B7: 'F#3 A3 D#4 F#4',
  Em: 'G3 B3 D4 E4', Em9: 'G3 B3 D4 F#4', E7: 'G#3 B3 D4 E4',
  'F#m': 'A3 C#4 E4 F#4', 'F#7': 'A#3 C#4 E4 F#4',
}

export const bars = [
  // A shutter opens. The answering sound comes from across the quay.
  ['Dadd9 D',  '-:4 A4:3 F#4:1 ~E4:5 -:3',            'D2:7 -:1 A2:4 D3:3 -:1',    '-:10 A5:1 D6:1 F#6:1 A5:1 D6:1 -:1'],
  ['Gmaj7 G',  'D4:3 -:1 B3 D4 A4:6 -',                'G2:6 D3 G2:4 -:4',          '-:9 B5:1 A5! F#5 D5'],
  ['D6 Bm', '- F#4 A4 B4 ~D5:5 C#5:1 B4',          'F#2:5 A2:3 B2:6 F#2',       'A4 D5 F#5:3 -:9'],
  ['As A7', 'A4:3 G4:1 E4:4 -:6 A3',               'E2:6 G2 A2:5 -:1 >A2',      '-:6 A4:1 B4:1 C#5 E5 G5:1 E5:1 C#5'],

  // The walk to the market. A little catch on the first downbeat.
  ['Dadd9 D6', '-:1 F#4:1 A4 ~D5:3 -:1 B4:3 A4:1 F#4 E4', 'D2:5 A2:3 D3:3 -:1 A2:4',  '-:6 F#5:1 E5:1 D5:4 -:4'],
  ['A A6',  '~C#4:4 - E4 F#4 A4:4 E4',             'C#2:5 -:1 A2 C#3:4 E3 C#3', '-:3 A4:1 C#5 E5 -:4 A5:3 -:1'],
  ['Bm Bm9', 'D4 F#4 B4:3 C#5:1 ~D5:4 F#5:3 E5:1', 'B1:6 F#2 B2:3 A2:1 F#2:4', '-:8 B4:4 -:4'],
  ['A6 A',  'C#5:3 A4:1 E4:5 -:5 F#4',             'A1:4 E2:3 -:1 A2:5 -:1 A2','-:6 C#5 E5:3 F#5:1 E5 C#5'],
  ['Gmaj7 G',  'G4:3 A4:1 ~B4:3 -:1 E5 D5:3 -:1 B4',  'G2:5 D3:3 G2:4 D3 F#2',     'D5:4 -:4 G5:3 F#5:1 D5:4'],
  ['D D6',  'A4:3 F#4:1 D4 A3:3 -:1 D4 F#4 A4',   'F#2:6 A2 D3:5 -:1 A2',      '-:6 F#5 A5:3 F#5:1 E5 D5'],
  ['Em Em9', '~B4:5 A4:1 G4 -:1 B4:1 E5 D5 B4',     'E2:5 B2:3 E3:4 D3 B2',      '-:4 G5:1 F#5:1 E5 B4:4 -:4'],
  ['As A7', 'A4:6 G4 E4:3 -:1 A3 C#4',             'A1:6 E2 A2:3 -:1 G2 A2',    'D5:4 -:4 C#5:1 E5:1 G5:1 A5:1 -:4'],

  // Stalls open. The pulse starts answering the pluck on the offbeats.
  ['Dadd9 D6', '-:1 F#4:1 A4 ~D5:3 -:1 B4:3 A4:1 F#4 E4', 'D2:3 A2:1 - F#2 A2:3 D3:1 - A2', '-:6 A5:1 F#5:1 D5:3 -:1 B4 A4'],
  ['A A6',  'C#4:3 E4:1 - A4 C#5:3 -:1 A4:1 B4:1 C#5', 'C#2:5 A2:1 E2 C#3:3 -:1 E3 C#3','-:4 E5 F#5 E5:4 -:4'],
  ['Bm Bm9', 'D5:3 B4:1 F#4:3 A4:1 ~B4:3 C#5:1 D5 F#5', 'B1:4 F#2:3 -:1 B2:3 D3:1 F#3 B2', '-:5 D5:1 B4 A4:3 -:5'],
  ['A6 A',  'E5:3 F#5:1 E5 C#5 A4:4 - E4',         'A1:5 E2:1 A2 - C#3 B2 A2',  'C#5:4 -:4 E5:3 C#5:1 A4 E5'],
  ['Gmaj7 G',  'G4:3 A4:1 B4 D5 E5:3 -:1 D5 B4',      'G2:3 D3:1 B2 D3 G2:5 -:1 D3','-:6 F#5:1 G5:1 B5:3 A5:1 G5 D5'],
  ['F#m B7', 'C#5:3 A4:1 F#4:4 ~D#5:4 F#5:3 D#5:1','F#2:6 C#3 B1:4 F#2 A2',    'E5:4 - A4 B4:3 -:1 A4 B4'],
  ['Em A7', 'E5:3 D5:1 B4 G4 A4:3 G4:1 E4 C#4',    'E2:3 B2:1 G2 B2 A2:4 E2 A1','G5:4 - B4 C#5 E5 G5:3 E5:1'],
  ['Dadd9 D7', 'D4:6 - F#4:3 A4:1 ~C5:4',              'D2:5 -:1 A2 D3:3 A2:1 C3 D3','- D5 F#5:3 E5:1 D5:4 A4:4'],

  // Under the awnings. Drop the kit and let the chimes take the tune.
  ['Gmaj7 G',  '-:8 D4:3 G4:1 A4 B4',                  'G2:8 D3:6 B2',              'B4:3 D5:1 ~A5:5 -:1 G5 F#5 D5'],
  ['F#m Bm', 'A4:3 -:1 F#4:3 -:9',                   'F#2:6 A2 B2:6 F#2',        'E5:3 C#5:1 A4 F#4 ~B4:4 D5 F#5'],
  ['Em9 A7', '-:4 G4:3 E4:1 C#4 E4 A4:3 G4:1',       'E2:6 B2 A2:5 -:1 E2',       'E5:3 D5:1 B4:4 A4:3 C#5:1 E5:4'],
  ['Dmaj7 D7', 'F#4:6 - A3 C4 D4 F#4',                 'D2:6 A2 D3:4 C3 A2',        'F#5:5 E5:1 D5 C5:4 -:4'],
  ['Gmaj7 Gm', 'G4:3 D4:1 B3 D4 ~Bb4:5 A4:1 G4',       'G2:4 D3:4 G2:4 Bb2 D3',     'D5:3 E5:1 F#5:4 D5:4 -:4'],
  ['D F#7',  'A4:4 - F#4 C#5:3 A#4:1 F#4 C#4',      'F#2:5 A2:3 F#2:4 A#2 C#3',  '- D5 E5 F#5 E5:4 C#5:3 A#4:1'],
  ['Bm E7', 'D4 F#4 A4 B4 ~E5:4 D5 B4',             'B1:6 F#2 E2:3 B2:1 D3 B2',  'B4:4 -:4 G#4 B4 E5:3 D5:1'],
  ['As A7', '>A4:6 -:4 E4:1 G4:1 A4 C#5',           'A1:4 E2:3 -:1 A2:3 -:1 E2 A2','D5:3 E5:1 G5:1 A5:1 B5:1 G5:1 E5 C#5 -:4'],

  // A last pass through the square, then the quay falls quiet again.
  ['Dadd9 D6', '~F#5:3 E5:1 D5:3 -:1 B4:3 A4:1 F#4 E4', 'D2:3 A2:1 - F#2 A2:3 D3:1 - A2','A4:3 D5:1 F#5:3 E5:1 D5:4 B4 A4'],
  ['A A6',  'C#4:4 - E4 F#4 A4:3 B4:1 C#5',        'C#2:5 -:1 A2 C#3:3 -:1 E3 C#3','- A4:1 C#5:1 E5:3 F#5:1 E5:4 -:4'],
  ['Bm Bm9', 'D5:3 F#5:1 B5:3 A5:1 F#5:3 E5:1 D5 B4','B1:5 F#2:1 A2 B2:5 -:1 F#2','F#4:4 B4 D5 -:4 B4 F#4'],
  ['A6 A',  '~C#5:5 B4:1 A4 E4:4 - F#4',            'A1:6 E2 A2:3 E3:1 C#3 A2',   'A4:3 -:1 E5! F#5 E5:3 C#5:1 A4 E5'],
  ['Gmaj7 Gm', 'G4:3 A4:1 B4 D5 ~G5:4 D5 Bb4',         'G2:5 D3:3 G2:3 -:1 Bb2 D3',  '-:6 G4:1 A4:1 Bb4:4 G4:4'],
  ['D6 Bm', 'A4:3 F#4:1 D4 A3:3 -:1 D4 F#4 B4',    'F#2:6 A2 B2:4 A2 F#2',       'F#5:4 E5 D5 F#5:4 -:4'],
  ['Em A7', 'G4:3 F#4:1 E4 B3 ~C#4:4 E4 G4',        'E2:6 B2 A2:6 A1',            'B4:3 D5:1 E5:3 -:1 A4 C#5 E5:3 C#5:1'],
  ['Dadd9 D6', 'F#4:3 E4:1 D4:7 -:5',                  'D2:9 -:7',                    '-:4 A4 D5 F#5:4 E5:3 -:1'],
]
