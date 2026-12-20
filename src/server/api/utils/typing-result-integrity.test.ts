import { buildTypingMap, createTypingWord, executeTypingInput } from "lyrics-typing-engine";
import { describe, expect, it } from "vitest";
import { verifyTypingRunIntegrity } from "./typing-result-integrity";

const builtMapLines = buildTypingMap({
  rawMapLines: [
    { time: "0", lyrics: "あ", word: "あ" },
    { time: "2", lyrics: "end", word: "" },
  ],
  charPoint: 50,
});

const createValidRun = () => {
  const result = executeTypingInput({
    inputChar: "あ",
    inputMode: "kana",
    typingWord: createTypingWord(builtMapLines[0]!),
    isCaseSensitive: false,
  });
  return [
    {
      status: {
        point: result.updatePoint,
        timeBonus: 150,
        typeCount: 1,
        missCount: 0,
        lostCount: 0,
        typedHiragana: "あ",
        lostHiragana: "",
        lostWord: "",
        combo: 1,
        typingTime: 0.5,
        mode: "kana" as const,
        speed: 1,
      },
      types: [{ char: "あ", isCorrect: true, time: 0.5 }],
    },
    {
      status: { combo: 0, typingTime: 0, mode: "kana" as const, speed: 1 },
      types: [],
    },
  ];
};

describe("verifyTypingRunIntegrity", () => {
  it("replays a valid run and derives its ranking score", () => {
    const result = verifyTypingRunIntegrity({
      builtMapLines,
      runLineResults: createValidRun(),
      isMapCaseSensitive: false,
      isInputCaseSensitive: false,
      charPoint: 50,
    });

    expect(result.issues).toEqual([]);
    expect(result.metrics?.score).toBe(200);
    expect(result.metrics?.type).toBe(1);
    expect(result.metrics?.miss).toBe(0);
    expect(result.metrics?.kanaType).toBe(1);
    expect(result.metrics?.maxCombo).toBe(2);
  });

  it("rejects an input event that does not match the target", () => {
    const runLineResults = createValidRun();
    runLineResults[0]!.types[0]!.char = "え";

    const result = verifyTypingRunIntegrity({
      builtMapLines,
      runLineResults,
      isMapCaseSensitive: false,
      isInputCaseSensitive: false,
      charPoint: 50,
    });

    expect(result.issues.some((issue) => issue.code === "LINE_REPLAY_MISMATCH")).toBe(true);
    expect(result.metrics).toBeNull();
  });

  it("rejects a forged line point total", () => {
    const runLineResults = createValidRun();
    runLineResults[0]!.status.point = 9_999;

    const result = verifyTypingRunIntegrity({
      builtMapLines,
      runLineResults,
      isMapCaseSensitive: false,
      isInputCaseSensitive: false,
      charPoint: 50,
    });

    expect(result.issues.some((issue) => issue.code === "LINE_REPLAY_MISMATCH")).toBe(true);
  });
});
