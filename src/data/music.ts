// 配樂譜面。每個字是一個十六分音符：
//   'C4' 'F#3' 'Bb4' = 發音    '-' = 延長上一個音    '.' = 休止    'x' = 打擊（只在 noise 軌）
// 想換成真的音檔：在 file 填路徑（放 public/audio/ 底下，例 'audio/home.mp3'），譜面就不會用到。
// 依各場景的色溫：序幕冷、家暖、轉場是公文蓋章的小節奏。
// 音色：方波／鋸齒／三角／正弦（持續音）、noise（高頻打擊）、kick 底鼓、snare 小鼓、tick 滴答、
//   bell 鐘聲／音樂盒、pluck 撥弦、pad 慢起慢退的長音墊底。打擊類（noise／kick／snare／tick）用 x 標記。
// 滴答、鐘聲現在可以用（擁有者已同意，原本的 spoiler 限制作廢）。

export interface Track {
  wave: OscillatorType | 'noise' | 'kick' | 'snare' | 'tick' | 'bell' | 'pluck' | 'pad';
  vol: number;        // 0～1，各軌相對音量
  notes: string;      // 空白分隔的譜面
  gate?: number;      // 發音長度比例（越小越斷奏），預設 0.9
  detune?: number;    // 走音（音分），兩軌同音略微錯開可以做出厚度
}

export interface Theme {
  bpm: number;
  cutoff?: number;    // 低通濾波 Hz，越低越暖越悶，預設 6000
  tracks: Track[];
  file?: string;      // 有填就改播音檔（循環）
}

export type ThemeId =
  | 'bureau' | 'battle' | 'document'                       // 序幕大廳、對戰、公文轉場
  | 'home' | 'homeSoft' | 'blackout' | 'search' | 'balcony' | 'quiz' // 家（客廳／臥室浴室／停電／搜查／後陽台）、電視問答
  | 'jog'                                                   // 第三科・戶外慢跑
  | 'wheel'                                                 // 懲罰轉盤
  | 'alley' | 'paperwork' | 'endA'                          // 第五科：分岔、5A 公文地獄、普通結局
  | 'stealth' | 'nightOffice' | 'nightPantry' | 'nightArchive' | 'nightBoss' // 5B 夜間潛入：大廳、辦公區、茶水間／監視室、檔案室、主管室
  | 'chaseOffice' | 'chasePantry' | 'chaseArchive' | 'chaseEscape' | 'chaseFinal' // 5B 追逐戰
  | 'defect' | 'finale';                                    // 叛逃結局、真結局

// 寫譜小工具：一小節＝16 個十六分音符
const J = (...s: string[]) => s.map(x => x.trim()).join(' ');
const rep = (s: string, n: number) => Array(n).fill(s.trim()).join(' ');
const hold = (n: string, bars = 1) => [n, ...Array(bars * 16 - 1).fill('-')].join(' ');
const rest = (bars = 1) => rep('. . . . . . . . . . . . . . . .', bars);

export const THEMES: Record<ThemeId, Theme> = {
  // 序幕・入境大廳：冷白日光燈下的等候室音樂，一本正經、略顯無聊
  bureau: {
    bpm: 92,
    cutoff: 4200,
    tracks: [
      {
        wave: 'triangle', vol: 0.5, gate: 0.8,
        notes:
          'E5 - . G5 - . B5 - - - . . A5 . G5 . ' +
          'E5 - - - . . C5 . E5 . G5 - - - . . ' +
          'F5 - . A5 - . C6 - - - . . B5 . A5 . ' +
          'G5 - - - - - . . D5 . F5 . B4 - - - ',
      },
      {
        wave: 'square', vol: 0.18, gate: 0.6,
        notes:
          'C3 . . . G2 . . . C3 . . . G2 . . . ' +
          'A2 . . . E2 . . . A2 . . . E2 . . . ' +
          'D3 . . . A2 . . . D3 . . . A2 . . . ' +
          'G2 . . . D3 . . . G2 . . . B2 . . . ',
      },
      { wave: 'noise', vol: 0.12, notes: '. . x . . . x . . . x . . . x x '.repeat(4) },
    ],
  },

  // 第一科・家：暖黃昏，慢一點、軟一點
  home: {
    bpm: 78,
    cutoff: 2600,
    tracks: [
      {
        wave: 'square', vol: 0.22,
        notes:
          'A4 - - . C5 - F5 - - - - - E5 - D5 - ' +
          'C5 - - - A4 - - - D5 - - . F5 - - - ' +
          'D5 - - . C5 - A#4 - - - - - A4 - G4 - ' +
          'A4 - - - - - - - G4 - - - . . . . ',
      },
      {
        wave: 'triangle', vol: 0.55, gate: 0.7,
        notes:
          'F2 . . . . . C3 . F3 . . . C3 . . . ' +
          'D2 . . . . . A2 . D3 . . . A2 . . . ' +
          'A#2 . . . . . F2 . A#2 . . . F2 . . . ' +
          'C3 . . . . . G2 . C3 . . . E3 . . . ',
      },
      {
        wave: 'square', vol: 0.07, gate: 0.5,
        notes:
          'F4 . A4 . C5 . A4 . F4 . A4 . C5 . A4 . ' +
          'D4 . F4 . A4 . F4 . D4 . F4 . A4 . F4 . ' +
          'A#3 . D4 . F4 . D4 . A#3 . D4 . F4 . D4 . ' +
          'C4 . E4 . G4 . E4 . C4 . E4 . G4 . E4 . ',
      },
    ],
  },

  // 第五科・巷口分岔：夜巷、切分節奏的小調貝斯線，帶點「要做壞事了」的懸疑感（和家／大廳完全不同曲）
  alley: {
    bpm: 118,
    cutoff: 3800,
    tracks: [
      {
        wave: 'square', vol: 0.17, gate: 0.5,
        notes:
          'E4 . E4 . G4 . . B4 . . A4 . G4 . . . ' +
          'E4 . E4 . G4 . . B4 . . C5 . B4 . . . ' +
          'A4 . A4 . C5 . . E5 . . D5 . C5 . . . ' +
          'B4 . . A4 . . G4 . . F#4 . D#4 . E4 - - ',
      },
      {
        wave: 'sawtooth', vol: 0.2, gate: 0.45,
        notes:
          'E2 . E3 . E2 . E3 . E2 . E3 . E2 . G2 . ' +
          'E2 . E3 . E2 . E3 . E2 . E3 . A2 . B2 . ' +
          'A2 . A3 . A2 . A3 . A2 . A3 . A2 . A3 . ' +
          'B2 . B3 . B2 . B3 . B2 . B3 . B2 . B2 . ',
      },
      { wave: 'noise', vol: 0.09, notes: 'x . . x . . x . x . . x . . x . '.repeat(4) },
    ],
  },

  // 5B 夜間潛入：低音長鳴＋半音上下的壓迫感、稀疏的高音提示，像有人在背後
  stealth: {
    bpm: 96,
    cutoff: 2400,
    tracks: [
      {
        wave: 'sawtooth', vol: 0.2, gate: 1,
        notes: 'E2 - - - - - - - - - - - - - - - E2 - - - - - - - - - - - - - - - F2 - - - - - - - - - - - - - - - D#2 - - - - - - - - - - - - - - - ',
      },
      // 低音脈動跟著長音的根音走（E → E → F → D#），不再獨自停在 C 上和長音打架
      { wave: 'triangle', vol: 0.55, gate: 0.4, notes: J(rep('E2 . E2 . . . . . . . . . . . . .', 2), 'F2 . F2 . . . . . . . . . . . . .', 'D#2 . D#2 . . . . . . . . . . . . .') },
      {
        wave: 'square', vol: 0.07, gate: 0.3,
        notes:
          '. . . . . . . . . . . . B4 . . . ' +
          '. . . . . . . . . . F5 . . . . . ' +
          '. . . . C5 . . . . . . . . . . . ' +
          '. . . . . . . . B4 . . . C5 . . . ',
      },
      { wave: 'noise', vol: 0.05, notes: '. . . . . . . . . . . . . . . x '.repeat(4) },
    ],
  },

  // 5B 追逐戰・辦公區：快、密集的半音貝斯，被追著跑
  chaseOffice: {
    bpm: 158,
    cutoff: 5000,
    tracks: [
      {
        wave: 'sawtooth', vol: 0.22, gate: 0.5,
        notes:
          'E2 . E2 . E2 . E2 . F2 . F2 . E2 . E2 . ' +
          'E2 . E2 . E2 . E2 . B2 . B2 . Bb2 . A2 . ' +
          'C3 . C3 . C3 . C3 . B2 . B2 . Bb2 . Bb2 . ' +
          'B2 . B2 . B2 . B2 . Bb2 . A2 . G#2 . F2 . ',
      },
      {
        wave: 'square', vol: 0.15, gate: 0.6,
        notes:
          'E5 . . E5 . . E5 . F5 . . . E5 . . . ' +
          'E5 . . E5 . . B5 . Bb5 . . . A5 . . . ' +
          'C6 . . C6 . . B5 . Bb5 . . . A5 . G5 . ' +
          'B5 . B5 . B5 . . . D#5 . F5 . B5 - - - ',
      },
      { wave: 'noise', vol: 0.12, notes: 'x . x . x . x . x . x . x . x x '.repeat(4) },
    ],
  },

  // 序幕・對戰鬧事大叔：快、緊張、有點中二
  battle: {
    bpm: 152,
    cutoff: 5200,
    tracks: [
      {
        wave: 'square', vol: 0.2, gate: 0.85,
        notes:
          'A4 - C5 - E5 - A5 - G5 - E5 - C5 - D5 - ' +
          'C5 - - - A4 - C5 - F5 - - - E5 - D5 - ' +
          'B4 - D5 - G5 - B5 - A5 - G5 - F5 - D5 - ' +
          'E5 - - - - - - - G#4 - B4 - D5 - E5 - ',
      },
      {
        wave: 'square', vol: 0.12, gate: 0.5,
        notes:
          'A2 . A3 . A2 . A3 . A2 . A3 . A2 . A3 . ' +
          'F2 . F3 . F2 . F3 . F2 . F3 . F2 . F3 . ' +
          'G2 . G3 . G2 . G3 . G2 . G3 . G2 . G3 . ' +
          'E2 . E3 . E2 . E3 . E2 . E3 . G#2 . G#3 . ',
      },
      { wave: 'noise', vol: 0.12, notes: 'x . x x x . x . x . x x x . x x '.repeat(4) },
    ],
  },

  // 結算公文轉場：短促、跑流程的感覺
  document: {
    bpm: 112,
    cutoff: 5000,
    tracks: [
      {
        wave: 'square', vol: 0.2, gate: 0.5,
        notes:
          'C5 . G4 . C5 . E5 . D5 . . . G4 . . . ' +
          'C5 . G4 . E5 . G5 . C6 - - - . . . . ',
      },
      {
        wave: 'triangle', vol: 0.5, gate: 0.6,
        notes:
          'C3 . . . G2 . . . C3 . . . G2 . . . ' +
          'C3 . . . G2 . . . C3 - - - . . . . ',
      },
      { wave: 'noise', vol: 0.1, notes: 'x . . . x . . . x . . . x . x . '.repeat(2) },
    ],
  },
  // 臥室、浴室、走廊：比客廳更軟更安靜，音樂盒式的撥弦在柔和的長音上慢慢落下
  homeSoft: {
    bpm: 66,
    cutoff: 2200,
    tracks: [
      { wave: 'sine', vol: 0.5, gate: 1, notes: J(hold('C3'), hold('A2'), hold('F2'), hold('G2')) },
      { wave: 'pad', vol: 0.22, notes: J(hold('G3'), hold('E3'), hold('C3'), hold('D3')) },
      { wave: 'pad', vol: 0.16, notes: J(hold('E4'), hold('C4'), hold('A3'), hold('B3')) },
      {
        wave: 'pluck', vol: 0.3,
        notes: J(
          'E5 . . . G5 . . . B5 . . . G5 . . .',
          'A5 . . . E5 . . . C5 . . . E5 . . .',
          'C5 . . . A4 . . . C5 . . . F5 . . .',
          'D5 . . . G5 . . . B4 . . . D5 - - -'),
      },
    ],
  },

  // 第二科・全屋停電：摸黑。低低的嗡聲、遠處的心跳，偶爾一滴水或一聲很遠的鈴
  blackout: {
    bpm: 58,
    cutoff: 1600,
    tracks: [
      { wave: 'sawtooth', vol: 0.1, gate: 1, notes: J(hold('D2', 2), hold('D2'), hold('Eb2')) },
      { wave: 'pad', vol: 0.2, notes: J(hold('A2', 2), hold('Ab2', 2)) },
      { wave: 'kick', vol: 0.12, notes: rep('x . . . . . x . . . . . . . . .', 4) },
      { wave: 'bell', vol: 0.12, notes: J('. . . . . . . . . . A5 . . . . .', rest(), '. . . . F5 . . . . . . . . . . .', rest()) },
      {
        wave: 'tick', vol: 0.05,
        notes: J('. . . . . x . . . . . . . . . .', rest(), '. . . . . . . . . . . x . . . .', '. . . x . . . . . . . . . . . .'),
      },
    ],
  },

  // 第二科・燈亮後的實境搜查：輕快、好奇，像在偷偷翻東西
  search: {
    bpm: 104,
    cutoff: 4800,
    tracks: [
      {
        wave: 'pluck', vol: 0.36,
        notes: J(
          'C5 . E5 . G5 . E5 . C5 . E5 . G5 . . .',
          'D5 . F5 . A5 . F5 . D5 . F5 . A5 . . .',
          'E5 . G5 . B5 . G5 . A5 . G5 . E5 . . .',
          'F5 . A5 . G5 . E5 . D5 . . C5 . . . .'),
      },
      {
        wave: 'triangle', vol: 0.5, gate: 0.6,
        notes: J(
          'C3 . . . G2 . . . C3 . . . G2 . . .',
          'D3 . . . A2 . . . D3 . . . A2 . . .',
          'E3 . . . B2 . . . E3 . . . B2 . . .',
          'F2 . . . . . . . G2 . . . . . . .'),
      },
      { wave: 'noise', vol: 0.06, notes: rep('. . x . . . x . . . x . . . x .', 4) },
      { wave: 'bell', vol: 0.1, notes: J(rest(), '. . . . . . . . . . . . . . E6 .', rest(), '. . . . . . . . . . . . . . G6 .') },
    ],
  },

  // 後陽台：洗衣機轉著、衣服在晾衣桿上晃，鬆鬆垮垮的小調子
  balcony: {
    bpm: 96,
    cutoff: 4200,
    tracks: [
      {
        wave: 'pluck', vol: 0.34,
        notes: J(
          'G4 . B4 . D5 . . B4 . D5 . G5 . . . .',
          'E5 . . D5 . B4 . G4 . A4 . B4 . . . .',
          'C5 . E5 . G5 . . E5 . G5 . C6 . . . .',
          'B5 . . A5 . G5 . D5 . . . G5 - - - -'),
      },
      {
        wave: 'triangle', vol: 0.5, gate: 0.55,
        notes: J(
          'G2 . D3 . G2 . D3 . G2 . D3 . G2 . D3 .',
          'E2 . B2 . E2 . B2 . E2 . B2 . E2 . B2 .',
          'C3 . G3 . C3 . G3 . C3 . G3 . C3 . G3 .',
          'D3 . A3 . D3 . A3 . D3 . . . G2 . . .'),
      },
      { wave: 'noise', vol: 0.05, notes: rep('x . x . x . x . x . x . x . x .', 4) },   // 洗衣機轉轉轉
      { wave: 'kick', vol: 0.1, notes: rep('x . . . . . . . x . . . . . . .', 4) },
    ],
  },

  // 電視問答（筆試）：緊張，但每一步都像在踮腳尖，帶點搞笑
  quiz: {
    bpm: 126,
    cutoff: 5000,
    tracks: [
      {
        wave: 'square', vol: 0.14, gate: 0.4,
        notes: J(
          '. . A4 . C5 . . . E5 . D5 . C5 . . .',
          '. . D5 . F5 . . . A5 . G5 . F5 . . .',
          'G#4 . B4 . D5 . B4 . G#4 . B4 . E5 - - -',
          'A5 . . E5 . . C5 . A4 . . . . . . .'),
      },
      {
        wave: 'triangle', vol: 0.5, gate: 0.5,
        notes: J(
          'A2 . E3 . A2 . E3 . A2 . E3 . A2 . E3 .',
          'D3 . A3 . D3 . A3 . D3 . A3 . D3 . A3 .',
          'E3 . B3 . E3 . B3 . E3 . G#3 . B3 . E3 .',
          'A2 . E3 . A2 . E3 . A2 . . . A2 . . .'),
      },
      { wave: 'tick', vol: 0.1, notes: rep('x . . . x . . . x . . . x . . .', 4) },
      { wave: 'snare', vol: 0.06, notes: J(rep('. . . . x . . . . . . . x . . .', 3), 'x . x . x . x x x x x x x x x x') },
    ],
  },

  // 第三科・戶外慢跑：明亮、有節奏，跑起來的感覺（G 大調）
  jog: {
    bpm: 132,
    cutoff: 7000,
    tracks: [
      {
        wave: 'square', vol: 0.15, gate: 0.7,
        notes: J(
          'B4 . D5 . G5 . . D5 . B4 . D5 . G5 . .',
          'F#5 . A5 . . F#5 . D5 . F#5 . A5 . . . .',
          'G5 . . E5 . G5 . B5 . . G5 . E5 . . .',
          'E5 . G5 . C6 . . G5 . A5 . . F#5 . D5 -'),
      },
      {
        wave: 'sawtooth', vol: 0.15, gate: 0.5,
        notes: J(
          'G2 . G3 . G2 . G3 . G2 . G3 . G2 . G3 .',
          'D3 . D3 . D3 . D3 . D3 . D3 . D3 . D3 .',
          'E3 . E3 . E3 . E3 . E3 . E3 . E3 . E3 .',
          'C3 . C3 . C3 . C3 . D3 . D3 . D3 . D3 .'),
      },
      { wave: 'kick', vol: 0.16, notes: rep('x . . . x . . . x . . . x . . .', 4) },
      { wave: 'snare', vol: 0.05, notes: rep('. . . . x . . . . . . . x . . .', 4) },
      { wave: 'noise', vol: 0.08, notes: rep('. . x . . . x . . . x . . . x .', 4) },
    ],
  },

  // 懲罰轉盤：綜藝節目的搞笑配樂，小號式的號角、滾鼓、叮噹
  wheel: {
    bpm: 140,
    cutoff: 6500,
    tracks: [
      {
        wave: 'sawtooth', vol: 0.14, gate: 0.6,
        notes: J(
          'C5 . C5 . E5 . G5 . C6 . . . G5 . . .',
          'A5 . A5 . F5 . A5 . G5 . . . E5 . . .',
          'D5 . D5 . F5 . A5 . D6 . . . A5 . . .',
          'G5 . F5 . E5 . D5 . C5 . . . . . . .'),
      },
      {
        wave: 'square', vol: 0.15, gate: 0.5,
        notes: J(
          'C3 . C3 . G2 . G2 . C3 . C3 . G2 . G2 .',
          'F3 . F3 . C3 . C3 . F3 . F3 . C3 . C3 .',
          'D3 . D3 . A2 . A2 . D3 . D3 . A2 . A2 .',
          'G2 . G2 . G2 . G2 . G2 . . . . . . .'),
      },
      { wave: 'kick', vol: 0.15, notes: rep('x . . . x . . . x . . . x . . .', 4) },
      { wave: 'snare', vol: 0.06, notes: J(rep('. . . . x . . . . . . . x . . .', 3), 'x . . . x . . . x . x . x x x x') },
      { wave: 'bell', vol: 0.14, notes: J(rest(2), '. . . . . . . . . . . . A6 . . .', '. . . . . . . . . . . . C7 . . .') },
    ],
  },

  // 5A 公文地獄：官僚的無限迴圈。同一個動機不斷重來，打字機、蓋章，偶爾櫃台「叮」一聲
  paperwork: {
    bpm: 100,
    cutoff: 4000,
    tracks: [
      {
        wave: 'square', vol: 0.13, gate: 0.5,
        notes: J(
          rep('D5 . F5 . A5 . F5 . D5 . F5 . A5 . F5 .', 3),
          'D5 . F5 . A5 . F5 . E5 . . . . . . .'),
      },
      {
        wave: 'triangle', vol: 0.5, gate: 0.5,
        notes: J(
          rep('D3 . . . A2 . . . D3 . . . A2 . . .', 3),
          'Bb2 . . . A2 . . . A2 . . . A2 . . .'),
      },
      { wave: 'tick', vol: 0.09, notes: rep('x . x . x . x . x . x . x . x .', 4) },     // 打字機
      { wave: 'kick', vol: 0.14, notes: rep('x . . . . . . . . . . . . . . .', 4) },    // 蓋章
      { wave: 'bell', vol: 0.14, notes: J(rest(3), '. . . . . . . . . . . . A6 . . .') },  // 叮——下一位
    ],
  },

  // 5A 普通結局：溫柔的期待。音樂盒慢慢數著，等著信箱裡的那封信
  endA: {
    bpm: 84,
    cutoff: 3400,
    tracks: [
      {
        wave: 'bell', vol: 0.26,
        notes: J(
          'F5 . . . A5 . . . C6 . . . A5 . . .',
          'G5 . . . Bb5 . . . D6 . . . Bb5 . . .',
          'A5 . . . C6 . . . F6 . . . C6 . . .',
          'G5 . . . E5 . . . C5 - - - . . . .'),
      },
      { wave: 'pad', vol: 0.2, notes: J(hold('F3'), hold('G3'), hold('A3'), hold('C3')) },
      { wave: 'pad', vol: 0.14, notes: J(hold('A3'), hold('Bb3'), hold('C4'), hold('E3')) },
      {
        wave: 'triangle', vol: 0.45, gate: 0.8,
        notes: J(
          'F2 . . . . . . . C3 . . . . . . .',
          'G2 . . . . . . . D3 . . . . . . .',
          'A2 . . . . . . . E3 . . . . . . .',
          'C3 . . . . . . . G2 . . . C3 - - -'),
      },
    ],
  },

  // 5B 辦公區（夜）：日光燈剩幾盞亮著，低音一步一步走，高音偶爾冒出來像腳步聲
  nightOffice: {
    bpm: 100,
    cutoff: 2800,
    tracks: [
      {
        wave: 'triangle', vol: 0.55, gate: 0.5,
        notes: J(
          'A2 . . . . . . . E2 . . . . . . .',
          'A2 . . . . . C3 . B2 . . . . . . .',
          'F2 . . . . . . . C3 . . . . . . .',
          'E2 . . . . . G#2 . B2 . . . . . . .'),
      },
      {
        wave: 'pluck', vol: 0.22,
        notes: J(
          '. . . . A4 . . . C5 . . . . . . .',
          '. . . . . . . . E5 . . . B4 . . .',
          '. . . . A4 . . . . . . . F4 . . .',
          '. . . . . . . . G#4 . . . . . . .'),
      },
      { wave: 'tick', vol: 0.06, notes: rep('x . . . x . . . x . . . x . . .', 4) },
      { wave: 'sawtooth', vol: 0.06, gate: 1, notes: J(hold('A1', 2), hold('F1'), hold('E1')) },
    ],
  },

  // 5B 茶水間／監視室：詼諧、笨拙的緊張，踮腳尖的皮齊卡托加上不太準的小聲嗶
  nightPantry: {
    bpm: 112,
    cutoff: 3600,
    tracks: [
      {
        wave: 'pluck', vol: 0.34,
        notes: J(
          'C4 . D4 . Eb4 . . . . . D4 . Eb4 . . .',
          'F4 . G4 . Ab4 . . . . . G4 . F4 . . .',
          'Eb4 . F4 . G4 . . . . . F4 . Eb4 . D4 .',
          'C4 . . . . . G3 . C4 . . . . . . .'),
      },
      {
        wave: 'triangle', vol: 0.5, gate: 0.45,
        notes: J(
          'C3 . . . . . G2 . C3 . . . . . G2 .',
          'F2 . . . . . C3 . F2 . . . . . C3 .',
          'Ab2 . . . . . Eb3 . Ab2 . . . . . Eb3 .',
          'G2 . . . . . D3 . G2 . . . . . . .'),
      },
      { wave: 'tick', vol: 0.09, notes: rep('. . x . . . x . . . x . . . x .', 4) },
      { wave: 'bell', vol: 0.1, notes: J(rest(), '. . . . . . . . . . . . . . . Bb6', rest(), rest()) },
    ],
  },

  // 5B 檔案室：沉悶。厚厚的灰、慢慢的長音、每拍一聲乾巴巴的滴答，紙張摩擦的沙沙
  nightArchive: {
    bpm: 72,
    cutoff: 1900,
    tracks: [
      { wave: 'pad', vol: 0.26, notes: J(hold('D3', 2), hold('Bb2', 2)) },
      { wave: 'pad', vol: 0.18, notes: J(hold('A3', 2), hold('F3', 2)) },
      {
        wave: 'triangle', vol: 0.4, gate: 0.9,
        notes: J(
          'D4 - - - - - - - F4 - - - - - - -',
          'E4 - - - - - - - D4 - - - - - - -',
          'Bb3 - - - - - - - D4 - - - - - - -',
          'C4 - - - - - - - F3 - - - - - - -'),
      },
      { wave: 'tick', vol: 0.06, notes: rep('x . . . . . . . . . . . . . . .', 4) },
      { wave: 'noise', vol: 0.03, notes: rep('. . . . . . x . . . . . . . . .', 4) },
    ],
  },

  // 5B 主管室／保險櫃：全曲最壓迫。滴答聲不停、低鐘聲一聲聲敲、三全音的對峙
  nightBoss: {
    bpm: 84,
    cutoff: 2400,
    tracks: [
      { wave: 'sawtooth', vol: 0.16, gate: 0.9, notes: J(hold('E2', 2), hold('Bb2', 2)) },
      { wave: 'tick', vol: 0.06, notes: J(rep('x . x . x . x . x . x . x . x .', 3), 'x . x . x . x . x x x x x x x x') },
      { wave: 'bell', vol: 0.22, notes: J('B3 . . . . . . . . . . . . . . .', rest(), 'F3 . . . . . . . . . . . . . . .', rest()) },
      { wave: 'kick', vol: 0.18, notes: rep('x . . . . . . . x . . . . . . .', 4) },
      {
        wave: 'square', vol: 0.06, gate: 0.4,
        notes: J(
          '. . . . . . . . . . F5 . . . . .',
          '. . . . B4 . . . . . . . . . . .',
          '. . . . . . . . . . Bb4 . . . . .',
          '. . . . E5 . . . . . . . F5 . . .'),
      },
    ],
  },

  // 5B 追逐戰・茶水間／儲藏室：喜劇追逐。小跑步的音階、oom-pah 低音，一群人繞著桌子跑
  chasePantry: {
    bpm: 168,
    cutoff: 5600,
    tracks: [
      {
        wave: 'square', vol: 0.15, gate: 0.6,
        notes: J(
          'C5 C#5 D5 D#5 E5 . G5 . E5 D#5 D5 C#5 C5 . . .',
          'F5 F#5 G5 G#5 A5 . C6 . A5 G#5 G5 F#5 F5 . . .',
          'D5 . D5 . D5 . D5 . E5 . F5 . G5 . A5 .',
          'G5 . . G5 . . G5 . C6 - - - C5 - - -'),
      },
      {
        wave: 'triangle', vol: 0.5, gate: 0.5,
        notes: J(
          'C3 . G3 . C3 . G3 . C3 . G3 . C3 . G3 .',
          'F3 . C4 . F3 . C4 . F3 . C4 . F3 . C4 .',
          'G3 . D4 . G3 . D4 . G3 . D4 . G3 . D4 .',
          'G3 . . . . . . . C3 . . . . . . .'),
      },
      { wave: 'snare', vol: 0.06, notes: rep('. . . . x . . . . . . . x . . .', 4) },
      { wave: 'noise', vol: 0.07, notes: rep('x . x . x . x . x . x . x . x .', 4) },
    ],
  },

  // 5B 追逐戰・檔案室：機械式的迷宮。滾動的鋸齒低音、紙堆倒下的重拍、尖銳的短音
  chaseArchive: {
    bpm: 150,
    cutoff: 4400,
    tracks: [
      {
        wave: 'sawtooth', vol: 0.2, gate: 0.5,
        notes: J(
          'D2 . D2 . D3 . D2 . D2 . D2 . D3 . A2 .',
          'Bb1 . Bb1 . Bb2 . Bb1 . Bb1 . Bb1 . Bb2 . F2 .',
          'C2 . C2 . C3 . C2 . C2 . C2 . C3 . G2 .',
          'A1 . A1 . A2 . A1 . E2 . E2 . E3 . E2 .'),
      },
      {
        wave: 'square', vol: 0.14, gate: 0.3,
        notes: J(
          'D5 . . D5 . . F5 . . . A5 . . . . .',
          'Bb4 . . Bb4 . . D5 . . . F5 . . . . .',
          'C5 . . C5 . . E5 . . . G5 . . . . .',
          'A4 . . A4 . . C#5 . . . E5 . . . E5 .'),
      },
      { wave: 'kick', vol: 0.18, notes: rep('x . . . x . . . x . . . x . . .', 4) },
      { wave: 'snare', vol: 0.07, notes: rep('. . . . x . . . . . . . x . . x', 4) },
      { wave: 'tick', vol: 0.08, notes: rep('x . x . x . x . x . x . x . x .', 4) },
    ],
  },

  // 5B 追逐戰・會議室逃脫段（被抓到之後的最後衝刺）：全曲最緊。16 分音符不停、警報似的高音
  chaseEscape: {
    bpm: 176,
    cutoff: 6500,
    tracks: [
      {
        wave: 'sawtooth', vol: 0.2, gate: 0.45,
        notes: J(
          'E2 E2 E3 E2 E2 E2 E3 E2 F2 F2 F3 F2 F2 F2 F3 F2',
          'E2 E2 E3 E2 E2 E2 E3 E2 B2 B2 B3 B2 Bb2 Bb2 A2 A2',
          'C3 C3 C4 C3 C3 C3 C4 C3 B2 B2 B3 B2 Bb2 Bb2 Bb3 Bb2',
          'B2 B2 B3 B2 B2 B2 B3 B2 Bb2 Bb2 A2 A2 G#2 G#2 B2 B2'),
      },
      {
        wave: 'square', vol: 0.14, gate: 0.55,
        notes: J(
          'B5 . B5 . B5 . C6 . B5 . Bb5 . A5 . . .',
          'B5 . B5 . B5 . F6 . E6 . D#6 . D6 . . .',
          'E6 . E6 . E6 . D6 . C6 . B5 . Bb5 . A5 .',
          'B5 . B5 . D#6 . F6 . B6 - - - . . . .'),
      },
      { wave: 'kick', vol: 0.2, notes: rep('x . . . x . . . x . . . x . . .', 4) },
      { wave: 'snare', vol: 0.08, notes: rep('. . . . x . . . . . . . x . x .', 4) },
      { wave: 'noise', vol: 0.07, notes: rep('. . x . . . x . . . x . . . x .', 4) },
    ],
  },

  // 5B 大廳最後衝刺：衝向出口大門。大調、鼓一路狂敲，驚慌之中帶著「就快到了」
  chaseFinal: {
    bpm: 184,
    cutoff: 6800,
    tracks: [
      {
        wave: 'square', vol: 0.13, gate: 0.6,
        notes: J(
          'C5 E5 G5 C6 G5 E5 G5 C6 D5 F5 A5 D6 A5 F5 A5 D6',
          'E5 G5 B5 E6 B5 G5 B5 E6 F5 A5 C6 F6 C6 A5 C6 F6',
          'G5 B5 D6 G6 D6 B5 D6 G6 G5 B5 D6 G6 F6 D6 B5 G5',
          'C6 . C6 . E6 . G6 . C7 - - - . . . .'),
      },
      {
        wave: 'sawtooth', vol: 0.17, gate: 0.5,
        notes: J(
          'C3 . C3 C3 . C3 C3 . D3 . D3 D3 . D3 D3 .',
          'E3 . E3 E3 . E3 E3 . F3 . F3 F3 . F3 F3 .',
          'G3 . G3 G3 . G3 G3 . G3 . G3 G3 . G3 G3 .',
          'C3 . C3 . C3 . C3 . C3 - - - . . . .'),
      },
      { wave: 'kick', vol: 0.2, notes: rep('x . . . x . . . x . . . x . . .', 4) },
      { wave: 'snare', vol: 0.08, notes: J(rep('. . . . x . . . . . . . x . . .', 3), 'x . x . x . x . x x x x x x x x') },
      { wave: 'noise', vol: 0.09, notes: rep('. . x . . . x . . . x . . . x .', 4) },
      { wave: 'bell', vol: 0.12, notes: J(rest(3), '. . . . . . . . C7 . . . . . . .') },
    ],
  },

  // 叛逃結局：由冷轉暖。前兩小節還是局裡冷白的空蕩，第三小節起撥弦一彈、鼓點一進，變成一個荒謬又輕鬆的逃出
  defect: {
    bpm: 108,
    cutoff: 4600,
    tracks: [
      {
        wave: 'pluck', vol: 0.32,
        notes: J(
          rest(2),
          'C5 . E5 . G5 . E5 . C5 . E5 . G5 . . .',
          'D5 . F5 . A5 . F5 . G5 . . . E5 . . .',
          'C5 . E5 . G5 . C6 . B5 . G5 . A5 . . .',
          'F5 . A5 . C6 . A5 . G5 . E5 . D5 . . .',
          'E5 . G5 . C6 . G5 . A5 . F5 . D5 . . .',
          'B5 . . G5 . . D5 . C5 - - - . . . .'),
      },
      {
        wave: 'triangle', vol: 0.5, gate: 0.55,
        notes: J(
          hold('C3'),
          hold('G2'),
          'C3 . G3 . C3 . G3 . C3 . G3 . C3 . G3 .',
          'F3 . C4 . F3 . C4 . G3 . D4 . G3 . D4 .',
          'C3 . G3 . C3 . G3 . A2 . E3 . A2 . E3 .',
          'F3 . C4 . F3 . C4 . G3 . D4 . G3 . D4 .',
          'C3 . G3 . C3 . G3 . F3 . C4 . F3 . C4 .',
          'G3 . D4 . G3 . D4 . C3 . . . . . . .'),
      },
      { wave: 'pad', vol: 0.16, notes: J(hold('E4', 2), rest(6)) },
      { wave: 'tick', vol: 0.07, notes: J(rep('x . . . . . . . . . . . . . . .', 2), rep('. . . . x . . . . . . . x . . .', 6)) },
      { wave: 'kick', vol: 0.14, notes: J(rest(2), rep('x . . . . . . . x . . . . . . .', 6)) },
      { wave: 'noise', vol: 0.06, notes: J(rest(4), rep('. . x . . . x . . . x . . . x .', 4)) },
      { wave: 'bell', vol: 0.12, notes: J(rest(7), '. . . . . . . . E6 . . . G6 . . .') },
    ],
  },

  // 真結局：全曲最完整、最溫暖。把前面各處的動機一路接起來——大廳、家、對戰、轉場——最後在高音的 C 上安穩收尾
  finale: {
    bpm: 88,
    cutoff: 4200,
    tracks: [
      {
        wave: 'triangle', vol: 0.5, gate: 0.85,
        notes: J(
          'E5 - . G5 - . B5 - - - . . A5 . G5 .',          // 大廳（序幕）
          'E5 - - - . . C5 . E5 . G5 - - - . .',
          'A4 - - . C5 - F5 - - - - - E5 - D5 -',          // 家（第一科）
          'C5 - - - A4 - - - D5 - - . F5 - - -',
          'A4 - C5 - E5 - A5 - G5 - E5 - C5 - D5 -',       // 鬧事大叔（序幕）
          'C5 - - - A4 - C5 - F5 - - - E5 - D5 -',
          'C5 . G4 . C5 . E5 . D5 . . . G4 . . .',         // 公文轉場
          'C5 . G4 . E5 . G5 . C6 - - - - - - -'),
      },
      {
        wave: 'pluck', vol: 0.2,
        notes: J(
          rest(2),
          'F4 . A4 . C5 . A4 . F4 . A4 . C5 . A4 .',
          'D4 . F4 . A4 . F4 . D4 . F4 . A4 . F4 .',
          'A3 . C4 . E4 . C4 . A3 . C4 . E4 . C4 .',
          'F3 . A3 . C4 . A3 . F3 . A3 . C4 . A3 .',
          'G3 . B3 . D4 . B3 . G3 . B3 . D4 . B3 .',
          'C4 . E4 . G4 . E4 . C5 - - - - - - -'),
      },
      {
        wave: 'triangle', vol: 0.45, gate: 0.8,
        notes: J(
          'C3 . . . . . G3 . . . . . . . . .',
          'A2 . . . . . E3 . . . . . . . . .',
          'F2 . . . . . C3 . . . . . . . . .',
          'D3 . . . . . A2 . . . . . . . . .',
          'A2 . . . . . E3 . . . . . . . . .',
          'F2 . . . . . C3 . . . . . . . . .',
          'G2 . . . . . D3 . . . . . . . . .',
          'C3 . . . . . G2 . C3 - - - - - - -'),
      },
      { wave: 'pad', vol: 0.18, notes: J(hold('G3', 2), hold('A3', 2), hold('E3', 2), hold('G3', 2)) },
      { wave: 'pad', vol: 0.13, notes: J(hold('E4', 2), hold('C4', 2), hold('C4', 2), hold('B3'), hold('E4')) },
      { wave: 'kick', vol: 0.12, notes: J(rest(4), rep('x . . . . . . . x . . . . . . .', 3), 'x . . . . . . . . . . . . . . .') },
      { wave: 'bell', vol: 0.14, notes: J(rest(6), '. . . . . . . . . . . . E6 . G6 .', '. . . . C7 - - - . . . . . . . .') },
    ],
  },
};
