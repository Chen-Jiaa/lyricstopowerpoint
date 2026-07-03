import pptxgen from "pptxgenjs";
import JSZip from "jszip";
import { PresentationConfig, LyricLine, SongItem } from "../types";

const sanitize = (str?: string) => (str || "").replace(/[\\/:*?"<>|]/g, "").trim();

export function getFilenameForSong(title?: string, artist?: string): string {
  const cleanTitle = sanitize(title);
  const cleanArtist = sanitize(artist);

  let baseName = "Song Lyrics";
  if (cleanTitle && cleanArtist) {
    baseName = `${cleanTitle}_${cleanArtist}`;
  } else if (cleanTitle) {
    baseName = cleanTitle;
  } else if (cleanArtist) {
    baseName = cleanArtist;
  }

  return `${baseName.substring(0, 80)}.pptx`;
}

function buildPresentationInstance(lines: LyricLine[], config: PresentationConfig) {
  const pptx = new pptxgen();

  const is169 = config.aspectRatio === "16:9";
  const slideWidth = is169 ? 13.33 : 10.0;
  const slideHeight = 7.5;

  if (is169) {
    pptx.defineLayout({ name: "SLIDE_169", width: 13.33, height: 7.5 });
    pptx.layout = "SLIDE_169";
  } else {
    pptx.defineLayout({ name: "SLIDE_43", width: 10.0, height: 7.5 });
    pptx.layout = "SLIDE_43";
  }

  const bgHex = "000000";
  const chineseColorHex = "FFFFFF";
  const pinyinColorHex = "FFFFFF";

  // 1. Start Blank Slide
  const startBlankSlide = pptx.addSlide();
  startBlankSlide.background = { color: bgHex };

  // 2. Lyrics Slides
  lines.forEach((line) => {
    const hasMainText = !!line.chinese.trim();
    const hasPinyinText = !!line.pinyin.trim();

    if (!hasMainText && !hasPinyinText) return;

    const slide = pptx.addSlide();
    slide.background = { color: bgHex };

    // If there is NO pinyin (e.g. English lyrics or simple lines), center the main text vertically
    if (!hasPinyinText) {
      slide.addText(line.chinese, {
        x: 0.8,
        y: 2.0,
        w: slideWidth - 1.6,
        h: 3.5,
        fontFace: config.chineseFont || "Arial",
        fontSize: config.chineseFontSize || 38,
        color: chineseColorHex,
        bold: true,
        align: config.textAlign || "center",
        valign: "middle",
        margin: 0
      });
    } else {
      // Dual text boxes (Chinese + Pinyin)
      const chineseY = ((config.chineseYPos || 28) / 100) * slideHeight;
      const chineseBoxHeight = 2.4;

      const pinyinY = ((config.pinyinYPos || 56) / 100) * slideHeight;
      const pinyinBoxHeight = 1.8;

      // Text Box 1: Chinese Words (Top Box)
      slide.addText(line.chinese, {
        x: 0.6,
        y: chineseY,
        w: slideWidth - 1.2,
        h: chineseBoxHeight,
        fontFace: config.chineseFont || "Microsoft YaHei",
        fontSize: config.chineseFontSize || 38,
        color: chineseColorHex,
        bold: true,
        align: config.textAlign || "center",
        valign: "middle",
        margin: 0
      });

      // Text Box 2: Pinyin
      slide.addText(line.pinyin, {
        x: 0.6,
        y: pinyinY,
        w: slideWidth - 1.2,
        h: pinyinBoxHeight,
        fontFace: config.pinyinFont || "Arial",
        fontSize: config.pinyinFontSize || 22,
        color: pinyinColorHex,
        italic: false,
        align: config.textAlign || "center",
        valign: "top",
        margin: 0
      });
    }
  });

  // 3. End Blank Slide
  const endBlankSlide = pptx.addSlide();
  endBlankSlide.background = { color: bgHex };

  const filename = getFilenameForSong(config.title, config.artist);

  return { pptx, filename };
}

export async function generatePowerPoint(
  lines: LyricLine[],
  config: PresentationConfig
) {
  const { pptx, filename } = buildPresentationInstance(lines, config);
  return pptx.writeFile({ fileName: filename });
}

export async function generatePowerPointBlob(
  lines: LyricLine[],
  config: PresentationConfig
): Promise<{ blob: Blob; filename: string }> {
  const { pptx, filename } = buildPresentationInstance(lines, config);
  const blob = (await pptx.write({ outputType: "blob" })) as Blob;
  return { blob, filename };
}

export async function downloadBatchAsZip(
  songs: SongItem[],
  baseConfig: PresentationConfig,
  zipFilename = "LyricstoSlide_Presentations.zip"
) {
  const readySongs = songs.filter((s) => s.lines && s.lines.length > 0);
  if (readySongs.length === 0) return;

  const zip = new JSZip();
  const usedFilenames = new Set<string>();

  for (const song of readySongs) {
    const songConfig: PresentationConfig = {
      ...baseConfig,
      title: song.title,
      artist: song.artist,
    };

    const { blob, filename } = await generatePowerPointBlob(song.lines, songConfig);

    // Prevent duplicate filenames in zip
    let finalFilename = filename;
    let counter = 1;
    while (usedFilenames.has(finalFilename)) {
      const nameWithoutExt = filename.replace(/\.pptx$/i, "");
      finalFilename = `${nameWithoutExt}_(${counter}).pptx`;
      counter++;
    }
    usedFilenames.add(finalFilename);

    zip.file(finalFilename, blob);
  }

  const zipBlob = await zip.generateAsync({ type: "blob" });

  // Trigger browser download
  const url = URL.createObjectURL(zipBlob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = zipFilename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
