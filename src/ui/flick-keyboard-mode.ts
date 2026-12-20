export type FlickMode = "kana" | "english" | "number";

export interface FlickKey {
  id: string;
  c: string;
  l?: string;
  u?: string;
  r?: string;
  d?: string;
  face?: string;
  sub?: string;
  toggle?: string[];
  type?: string;
}

export type FlickEvent =
  | { type: "tap"; key: FlickKey }
  | { type: "flick"; char: string }
  | { type: "space" }
  | { type: "delete" }
  | { type: "mod" }
  | { type: "modConfirm" }
  | { type: "modeSwitch"; to: FlickMode };

export const MOD_CYCLE: Record<string, string[]> = {
  あ: ["あ", "ぁ"],
  い: ["い", "ぃ"],
  う: ["う", "ぅ", "ゔ"],
  え: ["え", "ぇ"],
  お: ["お", "ぉ"],
  か: ["か", "が"],
  き: ["き", "ぎ"],
  く: ["く", "ぐ"],
  け: ["け", "げ"],
  こ: ["こ", "ご"],
  さ: ["さ", "ざ"],
  し: ["し", "じ"],
  す: ["す", "ず"],
  せ: ["せ", "ぜ"],
  そ: ["そ", "ぞ"],
  た: ["た", "だ"],
  ち: ["ち", "ぢ"],
  つ: ["つ", "っ", "づ"],
  て: ["て", "で"],
  と: ["と", "ど"],
  は: ["は", "ば", "ぱ"],
  ひ: ["ひ", "び", "ぴ"],
  ふ: ["ふ", "ぶ", "ぷ"],
  へ: ["へ", "べ", "ぺ"],
  ほ: ["ほ", "ぼ", "ぽ"],
  や: ["や", "ゃ"],
  ゆ: ["ゆ", "ゅ"],
  よ: ["よ", "ょ"],
  わ: ["わ", "ゎ"],
};

// 軽量な文字種判定。大きなキーボードUIを読み込まずに通常入力側から利用できる。
// 文字集合は flick-keyboard.tsx のキー定義と同期させる。
const KANA_CHARS = new Set(
  [..."あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをんー〜小、。「」？！…ぁぃぅぇぉゔがぎぐげござじずぜぞだぢづでどばびぶべぼぱぴぷぺぽゃゅょっゎ゛゜"],
);
const NUMBER_CHARS = new Set([..."1234567890☆♪→¥$€%\"#〒○・+×÷<=>&°@_\\|^~/()[]〜…−.,-"]);

export const getFlickModeForChar = (char: string | undefined): FlickMode => {
  if (!char) return "english";
  if (KANA_CHARS.has(char)) return "kana";
  if (NUMBER_CHARS.has(char)) return "number";
  return "english";
};
