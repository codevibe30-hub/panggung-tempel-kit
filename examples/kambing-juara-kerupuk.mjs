// Contoh cerita orisinal kit Panggung Tempel: "Kambing Juara Kerupuk".
// Durasi scene mengikuti VO 34,66 dtk (proporsi jumlah kata per baris).
const darma = { rig: 'berisi', skin: '#c98a5e', hair: 'peci', shirt: '#4361ee', accent: '#ffd94d', pants: '#3b4a6b', sarung: '#2a9d8f', shoe: '#5d3a1a' };
const panitia = { rig: 'stik', skin: '#f2c79b', hair: 'spiky', shirt: '#e63946', accent: '#ffffff', pants: '#22252d' };
const juri = { rig: 'berisi', skin: '#e0aa7e', hair: 'belah', shirt: '#fb8500', accent: '#7c2d12', pants: '#4a3b2c', kacamata: true };
const ibu = { rig: 'berisi', skin: '#f2c79b', hair: 'hijab', hairCol: '#ff8fab', shirt: '#ff8fab', pants: '#7b2d8b' };
const anak = { rig: 'stik', skin: '#e0aa7e', hair: 'keriting', shirt: '#ffd94d', accent: '#e63946', pants: '#2a9d8f' };
const bapak = { rig: 'stik', skin: '#c98a5e', hair: 'botak', shirt: '#2a9d8f', pants: '#5d3a1a', kumis: true };

export const TITLE = 'Kambing Juara Kerupuk';
export const SCENES = [
  { bg: 'kandang', dur: 4.8, cam: 'wide', words: 'Pagi lomba 17-an kambing Pak Darma lepas dari kandang'.split(' '),
    chars: [{ ...darma, x: 300, y: 1560, s: 660, expr: 'kaget', pose: 'kaget', sweat: true }],
    props: [{ kind: 'kambing', x: 720, y: 1560, s: 1.05 }] },
  { bg: 'lapangan', dur: 4.8, cam: 'wide', words: 'Dia lari ke lapangan langsung antre lomba makan kerupuk'.split(' '),
    chars: [
      { ...panitia, x: 250, y: 1520, s: 600, expr: 'netral', pose: 'pasif' },
      { ...anak, x: 830, y: 1500, s: 470, expr: 'senyum', pose: 'pasif', flip: true },
    ],
    propsBack: [{ kind: 'kerupuk', x: 250, y: 1080, s: .9 }, { kind: 'kerupuk', x: 540, y: 1060, s: .95 }, { kind: 'kerupuk', x: 830, y: 1080, s: .85 }],
    props: [{ kind: 'kambing', x: 540, y: 1540, s: 1.0 }] },
  { bg: 'lapangan', dur: 3.75, cam: 'medium', focus: [420, 980], words: 'Panitia bingung ini peserta atau lauk cadangan'.split(' '),
    chars: [
      { ...panitia, x: 360, y: 1560, s: 700, expr: 'curiga', pose: 'garuk', talk: true },
      { ...ibu, x: 760, y: 1540, s: 640, expr: 'kaget', pose: 'pinggang', flip: true },
    ],
    props: [{ kind: 'kambing', x: 560, y: 1620, s: .8 }] },
  { bg: 'panggung', dur: 4.8, cam: 'wide', words: 'Peluit bunyi semua peserta lompat kambingnya santai mengunyah'.split(' '),
    chars: [
      { ...panitia, x: 215, y: 1400, s: 560, expr: 'marah', pose: 'angkat', tilt: -.06 },
      { ...anak, x: 845, y: 1390, s: 450, expr: 'kaget', pose: 'kaget', tilt: .07, flip: true },
    ],
    propsBack: [{ kind: 'kerupuk', x: 215, y: 1010, s: .85 }, { kind: 'kerupuk', x: 540, y: 990, s: .9 }, { kind: 'kerupuk', x: 845, y: 1010, s: .8 }],
    props: [{ kind: 'kambing', x: 540, y: 1420, s: .95, makan: true }] },
  { bg: 'panggung', dur: 4.27, cam: 'close', focus: [540, 1080], words: 'Kerupuk habis tiga detik tali gantungnya ikut dimakan'.split(' '),
    chars: [],
    propsBack: [{ kind: 'kerupuk', x: 300, y: 1020, s: .8 }],
    props: [{ kind: 'kambing', x: 540, y: 1480, s: 1.35, makan: true }] },
  { bg: 'lapangan', dur: 3.2, cam: 'medium', focus: [540, 1000], words: 'Penonton teriak Pak Darma keringat dingin'.split(' '),
    chars: [
      { ...ibu, x: 210, y: 1500, s: 590, expr: 'tertawa', pose: 'tepuk' },
      { ...darma, x: 540, y: 1560, s: 690, expr: 'lelah', pose: 'pasif', sweat: true },
      { ...bapak, x: 870, y: 1500, s: 590, expr: 'gigi', pose: 'tepuk', flip: true },
    ], props: [] },
  { bg: 'panggung', dur: 4.27, cam: 'medium', focus: [540, 1020], words: 'Juri angkat piala juara satu kambing Pak Darma'.split(' '),
    chars: [
      { ...juri, x: 300, y: 1500, s: 660, expr: 'bangga', pose: 'angkat', talk: true },
      { ...darma, x: 820, y: 1500, s: 640, expr: 'gigi', pose: 'tepuk', flip: true },
    ],
    props: [{ kind: 'piala', x: 150, y: 1010, s: .9 }, { kind: 'kambing', x: 570, y: 1520, s: .9, kalung: true }] },
  { bg: 'jalan', dur: 4.8, cam: 'wide', words: 'Hadiahnya sekarung rumput kambingnya pulang paling bangga sekampung'.split(' '),
    chars: [
      { ...darma, x: 270, y: 1540, s: 640, expr: 'gigi', pose: 'jalan' },
      { ...anak, x: 880, y: 1500, s: 460, expr: 'tertawa', pose: 'tepuk', flip: true },
    ],
    props: [{ kind: 'karung', x: 130, y: 1600, s: .72, label: 'RUMPUT' }, { kind: 'kambing', x: 590, y: 1560, s: 1.05, kalung: true }, { kind: 'ayam', x: 880, y: 1620, s: .9 }] },
];
