// Bread Before the Bell • Bellhollow, Alder Vale
// Each row is a bar. Durations after ":" count sixteenths, defaulting to
// one eighth. "-" rests. The columns are four independent monophonic parts.
export const title = 'Bread Before the Bell'
export const bpm = 100
export const bars = [
  // Quayside. Let the second pulse finish the lead's sentences.
  // Lead                                 Answer                         Bass                          Pluck
  ['B4:3 D5:1 A4 B4:4 - G4 A4',           '-:8 D4 G4:3 F#4:1 D4',        'G2:5 -:1 D3 G3:3 -:1 D3:4',  '- B3 D4 - - G3 B3 -'],
  ['F#4:3 A4:1 D5:6 -:4 D5',              'D4:4 -:2 A3 D4 F#4 A4:3 F#4:1','F#2:4 A2:3 -:1 D3:5 -:1 F#2','- A3 D4 - - A3 - D4'],
  ['E5:3 D5:1 B4 G4:3 -:1 B4 D5 E5',      'G4:5 -:1 E4:4 -:2 G4:4',      'E2:6 B2 E3:3 -:1 B2 D3',     '- G3 B3 - - E4 - B3'],
  ['F#5 D5:5 -:1 -:4 D5:3 B4:1',          'A4:4 - F#4 B4:3 A4:1 F#4 D4', 'D2:4 A2:4 D3:6 B2',           '- F#3 A3 - - D4 - A3'],

  ['C5:3 E5:1 B4 C5:4 - A4 B4',           'E4:4 -:4 G4 E4:3 D4:1 C4',    'C3:5 -:1 G2 C3:3 -:1 E3:4',  '- G3 C4 - - G3 C4 -'],
  ['G4:3 B4:1 D5:4 B4:3 -:1 G4:4',         'D4:5 -:1 G4:4 D4 G3 B3',     'B2:4 D3:3 -:1 G2:6 B2',      '- G3 B3 - - G3 D4 -'],
  ['A4:3 B4:1 C5 E5:3 -:1 D5 C5 B4',      'C4:4 E4:4 A4:4 E4:3 D4:1',    'A2:6 E3 A2:3 -:1 C3 E3',     '- E3 A3 - - C4 - A3'],
  ['A4:6 - D4 F#4 A4 D5',                 'F#4:3 E4:1 D4 C4:3 -:1 A3:6','D3:5 -:1 A2 D2:4 D3:3 -:1',  '- F#3 A3 C4 -:8'],

  // Across the bridge. The lower line gets to sing on its own here.
  ['-:8 B4:3 D5:1 E5:4',                  'G4:3 B4:1 F#4 G4:4 - E4 G4',   'E2:6 B2 E3:6 B2',             'B3 - - E4 - - B3 -'],
  ['D5:5 -:1 B4 A4:4 -:4',                'F#4:4 D4:3 -:1 F#4 A4 B4 D5', 'B2:6 F#2 B2:4 D3:4',         'D4 - - B3 - - F#3 -'],
  ['G5:3 F#5:1 E5:4 - C5 G4 A4',          'E4:6 G4 C5:3 -:1 E4:4',       'C3:6 G2 C3:5 -:1 E3',        'G3 - - C4 - G3 - C4'],
  ['B4:6 - D5:3 C5:1 B4 G4',              'G4:3 E4:1 D4 G4 B4:4 F4:4',    'D3:6 G2 B2:6 D3',            'D4 - B3 - - G3 - D4'],

  ['E5:4 - E5 D5 C5:4 G4',                'G4:3 A4:1 C5:4 E4:3 G4:1 A4:4','C3:6 G2 E3:6 C3',            '- G3 - C4 - G3 C4 -'],
  ['F#4 A4 B4:3 -:1 G4 B4 E5:4',          'D4:6 F#4 E4:4 G4 B4',         'B2:6 F#2 E2:6 B2',           '- F#3 B3 - - E3 B3 -'],
  ['C#5:4 B4:1 C#5:1 E5 A5:4 G5 E5',      'E4:3 G4:1 A4:4 C#5:4 B4 A4',   'A2:4 E3:4 C#3:6 A2',         '- A3 - C#4 - A3 - E4'],
  ['F#5:6 E5 D5:4 -:4',                   'A4:4 D5:4 A4:3 -:1 F#4 D4',    'D3:4 A2:4 D2:4 - D3',        '- D4 - F#4 -:8'],

  // Home. The last turn borrows the minor fourth, then picks up into bar 1.
  ['B4:3 D5:1 A4 B4:4 - G4 A4',           'G4:4 F#4 G4:4 D4:3 E4:1 F#4', 'G2:5 -:1 D3 G3:3 -:1 D3:4',  '- B3 D4 - - G3 B3 -'],
  ['F#4:3 A4:1 D5:5 -:1 A4 B4 D5',        'D4:6 F#4 A4:3 -:1 F#4:4',     'F#2:4 A2:3 -:1 D3:5 -:1 F#2','- A3 D4 - - A3 - D4'],
  ['E5:3 D5:1 B4 G4:3 -:1 B4 D5 E5',      'G4:4 E4:4 B3:3 D4:1 E4 G4',   'E2:6 B2 E3:3 -:1 B2 D3',     '- G3 B3 - - E4 - B3'],
  ['G5:6 F5 E5:1 F5:1 D5:4 B4',           'B4:4 - G4 B4:4 G4:3 F4:1',     'G2:4 D3:4 F3:6 D3',          '- B3 D4 - - B3 - G3'],

  ['C5:3 E5:1 B4 C5:4 - E5 G5',           'E4:4 -:4 G4 E4:3 G4:1 C5',    'C3:5 -:1 G2 C3:3 -:1 E3:4',  '- G3 C4 - - G3 C4 -'],
  ['G5:4 Eb5:3 D5:1 C5:5 -:1 G4',         'C5:3 G4:1 Ab4:4 G4:4 Eb4 C4',  'C3:6 G2 Eb3:4 C3:4',         '- G3 C4 - - G3 - Eb4'],
  ['B4:3 D5:1 G4 A4 B4:3 G#4:1 E4 G#4',   'G4:4 D4:4 G#4:4 B3:4',         'D3:4 G2:4 E2:4 B2:4',        '- B3 D4 - - E3 - B3'],
  ['A4:3 C5:1 E5 C5 A4:3 -:1 D4 F#4',     'C4:4 E4:4 F#4:3 E4:1 C4 A3',  'A2:4 E3:4 D3:6 D2',          '- E3 - G3 - A3 -:4'],
]

// A single short noise voice. Dots are silent sixteenths.
const step = '......x.....s.x.'
const skip = '..x...x.....s...'
const hush = '............x...'
const turn = '......x...x.s..x'
export const rhythm = [
  step, skip, step, turn, step, skip, step, hush,
  hush, hush, step, skip, step, skip, turn, '....x.x.........',
  step, skip, step, turn, step, hush, skip, '......x...x.....',
]
