import "server-only";
import { ENV } from "varlock/env";

type DailyTypingStats = {
  userId: number;
  date: string;
  romaType: number;
  kanaType: number;
  flickType: number;
  englishType: number;
  spaceType: number;
  symbolType: number;
  numType: number;
  typingTime: number;
  maxCombo: number;
};

type DailyImeStats = {
  userId: number;
  date: string;
  imeTypeCount: number;
  typingTime: number;
};

type BestScore = {
  userId: number;
  mapId: number;
  sourceResultId: number;
  score: number;
  pp: number;
  kpm: number;
  rkpm: number;
  maxCombo: number;
  missCount: number;
  lostCount: number;
  clearRate: number;
  inputMode: "roma" | "kana" | "romakana" | "english" | "other";
};

const postToD1 = async (path: string, payload: Record<string, string | number>) => {
  const baseUrl = ENV.FORGE_TYPE_D1_API_URL;
  const secret = ENV.FORGE_TYPE_D1_API_SECRET;
  if (!baseUrl || !secret) return;

  try {
    const base = new URL(baseUrl);
    if (base.protocol !== "https:" || !base.hostname.endsWith(".workers.dev")) {
      throw new Error("D1 API URL must be an HTTPS Cloudflare Workers endpoint");
    }

    const endpoint = new URL(path.replace(/^\/+/, ""), base.href.endsWith("/") ? base : `${base.href}/`);
    if (endpoint.origin !== base.origin) throw new Error("D1 API endpoint origin mismatch");

    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        authorization: `Bearer ${secret}`,
        "content-type": "application/json",
      },
      body: JSON.stringify(payload),
      cache: "no-store",
      signal: AbortSignal.timeout(8_000),
    });

    if (!response.ok) {
      console.warn("[FORGE TYPE D1] mirror request failed", { path, status: response.status });
    }
  } catch (error) {
    console.warn("[FORGE TYPE D1] mirror request failed", {
      path,
      message: error instanceof Error ? error.message : "Unknown error",
    });
  }
};

export const mirrorForgeTypeTypingStats = (data: DailyTypingStats) => postToD1("v1/stats/typing", data);

export const mirrorForgeTypeImeStats = (data: DailyImeStats) => postToD1("v1/stats/ime", data);

export const mirrorForgeTypeMapCompletion = (data: { userId: number; mapId: number }) =>
  postToD1("v1/map-completion", data);

export const mirrorForgeTypeBestScore = (data: BestScore) => postToD1("v1/best-score", data);
