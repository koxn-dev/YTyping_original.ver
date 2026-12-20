export type FlickMode = "kana" | "english" | "number";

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
