// 配樂譜面。每個字是一個十六分音符：
//   'C4' 'F#3' 'Bb4' = 發音    '-' = 延長上一個音    '.' = 休止    'x' = 打擊（只在 noise 軌）
// 想換成真的音檔：在 file 填路徑（放 public/audio/ 底下，例 'audio/home.mp3'），譜面就不會用到。
// 依 CLAUDE.md 第 8 節的色溫：序幕冷、家暖、轉場是公文蓋章的小節奏。
// ⚠ Spoiler 規則：不要寫出滴答、鐘聲這類會聯想到終極獎品的音效。

export interface Track {
  wave: OscillatorType | 'noise';
  vol: number;        // 0～1，各軌相對音量
  notes: string;      // 空白分隔的譜面
  gate?: number;      // 發音長度比例（越小越斷奏），預設 0.9
}

export interface Theme {
  bpm: number;
  cutoff?: number;    // 低通濾波 Hz，越低越暖越悶，預設 6000
  tracks: Track[];
  file?: string;      // 有填就改播音檔（循環）
}

export type ThemeId = 'bureau' | 'home' | 'document' | 'battle' | 'alley' | 'stealth' | 'chase';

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
      { wave: 'triangle', vol: 0.55, gate: 0.4, notes: 'C2 . C2 . . . . . . . . . . . . . '.repeat(4) },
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

  // 5B 追逐戰：快、密集的半音貝斯，被追著跑
  chase: {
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
};
