import {
  createDisplayWord,
  createTypingWord,
  evaluateRomaInput,
  executeTypingInput,
  recreateTypingWord,
  type BuiltMapLine,
  type InputMode,
} from "lyrics-typing-engine";
import type { TypingLineResult } from "@/validator/result/result";

const MISS_PENALTY_POINT = 25;
const ALLOWED_PLAY_SPEEDS = new Set([0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2]);

export interface TypingResultIntegrityIssue {
  code: "LINE_COUNT_MISMATCH" | "EVENT_LIMIT_EXCEEDED" | "INVALID_LINE_METADATA" | "LINE_REPLAY_MISMATCH";
  lineIndex?: number;
}

export interface VerifiedTypingRunMetrics {
  score: number;
  type: number;
  miss: number;
  lost: number;
  maxCombo: number;
  minPlaySpeed: number;
  clearRate: number;
  kpm: number;
  kanaToRomaKpm: number;
  romaType: number;
  kanaType: number;
  flickType: number;
  englishType: number;
  spaceType: number;
  symbolType: number;
  numType: number;
}

type IntegrityMapLine = BuiltMapLine<unknown>;

interface ReplayedLine {
  valid: boolean;
  correctCount: number;
  missCount: number;
  lostCount: number;
  point: number;
  timeBonus: number;
  pointLostNotes: number;
  combo: number;
  maxCombo: number;
  kanaToRomaConvertCount: number;
  lastKpm: number;
  romaType: number;
  kanaType: number;
  flickType: number;
  englishType: number;
  spaceType: number;
  symbolType: number;
  numType: number;
}

const emptyLine = (combo = 0, maxCombo = 0): ReplayedLine => ({
  valid: true,
  correctCount: 0,
  missCount: 0,
  lostCount: 0,
  point: 0,
  timeBonus: 0,
  pointLostNotes: 0,
  combo,
  maxCombo,
  kanaToRomaConvertCount: 0,
  lastKpm: 0,
  romaType: 0,
  kanaType: 0,
  flickType: 0,
  englishType: 0,
  spaceType: 0,
  symbolType: 0,
  numType: 0,
});

const hasTypingSnapshot = (lineResult: TypingLineResult) =>
  typeof lineResult.status.typedHiragana === "string" ||
  typeof lineResult.status.lostHiragana === "string" ||
  typeof lineResult.status.lostWord === "string";

const countPerMinute = (count: number, seconds: number) =>
  seconds <= 0 ? 0 : Math.floor((count / seconds) * 60);

const replayLine = ({
  line,
  lineResult,
  isMapCaseSensitive,
  isInputCaseSensitive,
  charPoint,
  startingCombo,
  startingMaxCombo,
  startingTypeCount,
  priorTotalTypeTime,
}: {
  line: IntegrityMapLine;
  lineResult: TypingLineResult;
  isMapCaseSensitive: boolean;
  isInputCaseSensitive: boolean;
  charPoint: number;
  startingCombo: number;
  startingMaxCombo: number;
  startingTypeCount: number;
  priorTotalTypeTime: number;
}): ReplayedLine => {
  const { status, types } = lineResult;
  const counts = emptyLine(startingCombo, startingMaxCombo);

  if (line.notes.roma <= 0) {
    const hasCapturedState = types.length > 0 || status.typingTime > 0 || status.combo > 0;
    if (types.some((event) => typeof event.char === "string")) return { ...counts, valid: false };
    if (
      hasCapturedState &&
      (status.combo !== startingCombo || Math.abs(status.typingTime - priorTotalTypeTime) > 0.001)
    ) {
      return { ...counts, valid: false };
    }
    return counts;
  }

  if (!hasTypingSnapshot(lineResult)) {
    const isUntouched =
      types.length === 0 &&
      (status.typeCount ?? 0) === 0 &&
      (status.missCount ?? 0) === 0 &&
      (status.point ?? 0) === 0 &&
      (status.timeBonus ?? 0) === 0 &&
      status.combo === 0 &&
      status.typingTime === 0 &&
      status.lostWord === null;
    return isUntouched ? counts : { ...counts, valid: false };
  }

  let typingWord = createTypingWord(line);
  let inputMode: InputMode = status.mode;
  let correctCount = 0;
  let missCount = 0;
  let point = 0;
  let combo = startingCombo;
  let maxCombo = startingMaxCombo;
  let lastKpm = 0;
  let completionTime: number | null = null;
  let globalTypeCount = startingTypeCount;
  const categoryCounts = emptyLine(startingCombo, startingMaxCombo);

  for (const event of types) {
    if (!Number.isFinite(event.time)) return { ...counts, valid: false };

    if (event.option) {
      if (event.option === "roma") {
        inputMode = "roma";
        typingWord = recreateTypingWord(typingWord);
      } else if (event.option === "kana") {
        inputMode = "kana";
      }
      continue;
    }

    if (typeof event.char !== "string" || event.char.length === 0 || event.char.length > 32) {
      return { ...counts, valid: false };
    }

    const evaluation =
      inputMode === "roma"
        ? evaluateRomaInput({
            event: {
              key: event.char,
              code: event.code ?? `Key${event.char.toUpperCase()}`,
              shiftKey: event.shiftKey ?? false,
              getModifierState: () => false,
            },
            typingWord,
            isCaseSensitive: isInputCaseSensitive,
          })
        : executeTypingInput({
            inputChar: event.char,
            inputMode,
            typingWord,
            isCaseSensitive: isInputCaseSensitive,
          });

    const isActuallyCorrect = Boolean(evaluation.successKey);
    if (isActuallyCorrect !== (event.isCorrect === true)) return { ...counts, valid: false };

    if (isActuallyCorrect) {
      if (evaluation.successKey !== event.char) return { ...counts, valid: false };

      correctCount += 1;
      globalTypeCount += 1;
      point += evaluation.updatePoint;
      typingWord = evaluation.nextTypingWord;
      combo += 1;
      // Mirror the existing client-side max-combo calculation.
      maxCombo = Math.max(maxCombo, combo + 1);
      lastKpm = countPerMinute(globalTypeCount, priorTotalTypeTime + event.time);

      if (evaluation.isCompleted && completionTime === null) completionTime = event.time;

      if (evaluation.chunkType === "kana") {
        if (inputMode === "roma") categoryCounts.romaType += 1;
        else if (inputMode === "kana") categoryCounts.kanaType += 1;
        else categoryCounts.flickType += 1;
      } else if (evaluation.chunkType === "alphabet") {
        categoryCounts.englishType += 1;
      } else if (evaluation.chunkType === "num") {
        categoryCounts.numType += 1;
      } else if (evaluation.chunkType === "space") {
        categoryCounts.spaceType += 1;
      } else if (evaluation.chunkType === "symbol") {
        categoryCounts.symbolType += 1;
      }
    } else {
      missCount += 1;
      point -= MISS_PENALTY_POINT;
      combo = 0;
    }
  }

  const isCompleted = typingWord.nextChunk.kana === "";
  const { nextChar, remainWord } = createDisplayWord(typingWord);
  const typedHiragana = isMapCaseSensitive
    ? typingWord.correct.kana
    : typingWord.correct.kana.toLowerCase();
  const lostHiragana = isCompleted
    ? ""
    : `${typingWord.nextChunk.kana}${typingWord.wordChunks
        .slice(typingWord.wordChunksIndex)
        .map((chunk) => chunk.kana)
        .join("")}`;
  const lostWord = isCompleted
    ? ""
    : inputMode === "roma"
      ? `${nextChar.roma}${remainWord.roma}`
      : `${nextChar.kana}${remainWord.kana}`;
  const lostCount =
    inputMode === "roma"
      ? lostWord.length
      : lostHiragana.length + (lostHiragana.match(/[ゔがぎぐげござじずぜぞだぢづでどばびぶべぼぱぴぷぺぽ]/g) ?? []).length;
  const pointLostNotes = isCompleted ? 0 : typingWord.nextChunk.point / charPoint + remainWord.roma.length;
  const timeBonus = completionTime === null ? 0 : Math.floor((line.duration - completionTime) * 100);

  const valid =
    status.typeCount === correctCount &&
    status.missCount === missCount &&
    status.point === point &&
    status.timeBonus === timeBonus &&
    status.typedHiragana === typedHiragana &&
    status.lostHiragana === lostHiragana &&
    status.lostWord === lostWord &&
    status.lostCount === lostCount &&
    status.combo === combo;

  return {
    valid,
    correctCount,
    missCount,
    lostCount,
    point,
    timeBonus,
    pointLostNotes,
    combo,
    maxCombo,
    kanaToRomaConvertCount: typingWord.correct.roma.length,
    lastKpm,
    romaType: categoryCounts.romaType,
    kanaType: categoryCounts.kanaType,
    flickType: categoryCounts.flickType,
    englishType: categoryCounts.englishType,
    spaceType: categoryCounts.spaceType,
    symbolType: categoryCounts.symbolType,
    numType: categoryCounts.numType,
  };
};

export const verifyTypingRunIntegrity = ({
  builtMapLines,
  runLineResults,
  isMapCaseSensitive,
  isInputCaseSensitive,
  charPoint,
}: {
  builtMapLines: IntegrityMapLine[];
  runLineResults: TypingLineResult[];
  isMapCaseSensitive: boolean;
  isInputCaseSensitive: boolean;
  charPoint: number;
}): { issues: TypingResultIntegrityIssue[]; metrics: VerifiedTypingRunMetrics | null } => {
  if (runLineResults.length !== builtMapLines.length) {
    return { issues: [{ code: "LINE_COUNT_MISMATCH" }], metrics: null };
  }

  const eventCount = runLineResults.reduce((total, line) => total + line.types.length, 0);
  if (eventCount > 200_000) return { issues: [{ code: "EVENT_LIMIT_EXCEEDED" }], metrics: null };

  let score = 0;
  let type = 0;
  let miss = 0;
  let lost = 0;
  let combo = 0;
  let maxCombo = 0;
  let pointLostNotes = 0;
  let totalTypeTime = 0;
  let minPlaySpeed = Infinity;
  let lastKpm = 0;
  let kanaToRomaConvertCount = 0;
  let romaType = 0;
  let kanaType = 0;
  let flickType = 0;
  let englishType = 0;
  let spaceType = 0;
  let symbolType = 0;
  let numType = 0;

  const issues: TypingResultIntegrityIssue[] = [];

  for (const [lineIndex, line] of builtMapLines.entries()) {
    const lineResult = runLineResults[lineIndex];
    if (!lineResult) {
      issues.push({ code: "LINE_COUNT_MISMATCH", lineIndex });
      continue;
    }

    const { status, types } = lineResult;
    if (
      !ALLOWED_PLAY_SPEEDS.has(status.speed) ||
      status.speed < 1 ||
      !Number.isFinite(status.typingTime) ||
      status.typingTime < 0 ||
      !Number.isSafeInteger(status.combo) ||
      status.combo < 0
    ) {
      issues.push({ code: "INVALID_LINE_METADATA", lineIndex });
      continue;
    }

    const isCapturedLine =
      hasTypingSnapshot(lineResult) ||
      types.length > 0 ||
      status.typingTime > 0 ||
      status.combo > 0;
    const replayed = replayLine({
      line,
      lineResult,
      isMapCaseSensitive,
      isInputCaseSensitive,
      charPoint,
      startingCombo: combo,
      startingMaxCombo: maxCombo,
      startingTypeCount: type,
      priorTotalTypeTime: totalTypeTime,
    });
    if (!replayed.valid) {
      issues.push({ code: "LINE_REPLAY_MISMATCH", lineIndex });
      continue;
    }

    if (isCapturedLine) {
      combo = replayed.combo;
      maxCombo = replayed.maxCombo;
      score += replayed.point + replayed.timeBonus;
      type += replayed.correctCount;
      miss += replayed.missCount;
      lost += replayed.lostCount;
      pointLostNotes += replayed.pointLostNotes;
      kanaToRomaConvertCount += replayed.kanaToRomaConvertCount;
      if (replayed.correctCount > 0) lastKpm = replayed.lastKpm;
      romaType += replayed.romaType;
      kanaType += replayed.kanaType;
      flickType += replayed.flickType;
      englishType += replayed.englishType;
      spaceType += replayed.spaceType;
      symbolType += replayed.symbolType;
      numType += replayed.numType;

      if (status.typingTime > 0) {
        if (status.typingTime + 0.001 < totalTypeTime) {
          issues.push({ code: "INVALID_LINE_METADATA", lineIndex });
          continue;
        }
        totalTypeTime = Math.max(totalTypeTime, status.typingTime);
        minPlaySpeed = Math.min(minPlaySpeed, status.speed);
      }
    }
  }

  if (issues.length > 0) return { issues, metrics: null };

  const totalNotes = builtMapLines.reduce((total, line) => total + line.notes.roma, 0);
  const keyRate = totalNotes > 0 ? 100 / totalNotes : 0;
  const missRate = keyRate / 2;
  const clearRate = Number(Math.max(0, 100 - miss * missRate - pointLostNotes * keyRate).toFixed(1));

  return {
    issues: [],
    metrics: {
      score,
      type,
      miss,
      lost,
      maxCombo,
      minPlaySpeed: Number.isFinite(minPlaySpeed) ? minPlaySpeed : 1,
      clearRate,
      kpm: lastKpm,
      kanaToRomaKpm: totalTypeTime > 0 ? Math.floor((kanaToRomaConvertCount / totalTypeTime) * 60) : 0,
      romaType,
      kanaType,
      flickType,
      englishType,
      spaceType,
      symbolType,
      numType,
    },
  };
};
