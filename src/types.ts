export interface LyricLine {
  id: string;
  chinese: string;
  pinyin: string;
}

export interface SongItem {
  id: string;
  title: string;
  artist: string;
  rawLyrics: string;
  lines: LyricLine[];
  status: "draft" | "processing" | "ready" | "error";
  errorMsg?: string;
}

export type AspectRatio = "16:9" | "4:3";

export interface PresentationConfig {
  title: string;
  artist: string;
  aspectRatio: AspectRatio;

  // Slide Background
  backgroundColor: string;

  // Chinese Text Box (Box 1)
  chineseFont: string;
  chineseFontSize: number; // in pt
  chineseFontColor: string;
  chineseBold: boolean;
  chineseYPos: number; // percentage from top (e.g. 28)

  // Pinyin Text Box (Box 2)
  pinyinFont: string;
  pinyinFontSize: number; // in pt
  pinyinFontColor: string;
  pinyinItalic: boolean;
  pinyinYPos: number; // percentage from top (e.g. 56)

  // Alignment & Layout
  textAlign: "center" | "left" | "right";
}

export interface AIProcessingResponse {
  title?: string;
  artist?: string;
  lines: LyricLine[];
}
