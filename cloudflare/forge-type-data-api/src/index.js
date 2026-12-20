const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
    },
  });

const isSafeInteger = (value, minimum = 0, maximum = 2_000_000_000) =>
  Number.isSafeInteger(value) && value >= minimum && value <= maximum;

const isFiniteNumber = (value, minimum = 0, maximum = 10_000_000_000) =>
  typeof value === "number" && Number.isFinite(value) && value >= minimum && value <= maximum;

const isDateKey = (value) => {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + "T00:00:00.000Z");
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
};

const safeEqual = (left, right) => {
  const a = new TextEncoder().encode(left);
  const b = new TextEncoder().encode(right);
  if (a.length !== b.length) return false;
  let difference = 0;
  for (let i = 0; i < a.length; i += 1) difference |= a[i] ^ b[i];
  return difference === 0;
};

const parseBody = async (request) => {
  const length = Number(request.headers.get("content-length") || 0);
  if (length > 16_384) return null;
  const text = await request.text();
  if (text.length > 16_384) return null;
  try {
    const parsed = JSON.parse(text);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
};

const updateTypingStats = async (db, data) => {
  const fields = [
    "userId",
    "romaType",
    "kanaType",
    "flickType",
    "englishType",
    "spaceType",
    "symbolType",
    "numType",
    "typingTime",
    "maxCombo",
  ];
  if (!isSafeInteger(data.userId, 1) || !isDateKey(data.date)) return false;
  if (!fields.slice(1, 8).every((key) => isSafeInteger(data[key]))) return false;
  if (!isFiniteNumber(data.typingTime) || !isSafeInteger(data.maxCombo)) return false;

  await db
    .prepare(
      "INSERT INTO forge_type_daily_activity " +
        "(user_id, date, roma_type_count, kana_type_count, flick_type_count, english_type_count, other_type_count, total_typing_time, max_combo) " +
        "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) " +
        "ON CONFLICT(user_id, date) DO UPDATE SET " +
        "roma_type_count = roma_type_count + excluded.roma_type_count, " +
        "kana_type_count = kana_type_count + excluded.kana_type_count, " +
        "flick_type_count = flick_type_count + excluded.flick_type_count, " +
        "english_type_count = english_type_count + excluded.english_type_count, " +
        "other_type_count = other_type_count + excluded.other_type_count, " +
        "total_typing_time = total_typing_time + excluded.total_typing_time, " +
        "max_combo = MAX(max_combo, excluded.max_combo), " +
        "updated_at = CURRENT_TIMESTAMP",
    )
    .bind(
      data.userId,
      data.date,
      data.romaType,
      data.kanaType,
      data.flickType,
      data.englishType,
      data.spaceType + data.symbolType + data.numType,
      data.typingTime,
      data.maxCombo,
    )
    .run();
  return true;
};

const updateImeStats = async (db, data) => {
  if (!isSafeInteger(data.userId, 1) || !isDateKey(data.date)) return false;
  if (!isSafeInteger(data.imeTypeCount) || !isFiniteNumber(data.typingTime)) return false;

  await db
    .prepare(
      "INSERT INTO forge_type_daily_activity (user_id, date, ime_type_count, total_typing_time) " +
        "VALUES (?, ?, ?, ?) " +
        "ON CONFLICT(user_id, date) DO UPDATE SET " +
        "ime_type_count = ime_type_count + excluded.ime_type_count, " +
        "total_typing_time = total_typing_time + excluded.total_typing_time, " +
        "updated_at = CURRENT_TIMESTAMP",
    )
    .bind(data.userId, data.date, data.imeTypeCount, data.typingTime)
    .run();
  return true;
};

const updateMapCompletion = async (db, data) => {
  if (!isSafeInteger(data.userId, 1) || !isSafeInteger(data.mapId, 1)) return false;

  await db
    .prepare(
      "INSERT INTO forge_type_map_play_counts (user_id, map_id, completed_count) VALUES (?, ?, 1) " +
        "ON CONFLICT(user_id, map_id) DO UPDATE SET " +
        "completed_count = completed_count + 1, updated_at = CURRENT_TIMESTAMP",
    )
    .bind(data.userId, data.mapId)
    .run();
  return true;
};

const updateBestScore = async (db, data) => {
  if (!isSafeInteger(data.userId, 1) || !isSafeInteger(data.mapId, 1) || !isSafeInteger(data.sourceResultId, 1))
    return false;
  if (!isSafeInteger(data.score) || !isFiniteNumber(data.pp) || !isSafeInteger(data.kpm) || !isSafeInteger(data.rkpm))
    return false;
  if (!isSafeInteger(data.maxCombo) || !isSafeInteger(data.missCount) || !isSafeInteger(data.lostCount)) return false;
  if (!isFiniteNumber(data.clearRate, 0, 100)) return false;
  if (!["roma", "kana", "romakana", "english", "other"].includes(data.inputMode)) return false;

  await db
    .prepare(
      "INSERT INTO forge_type_best_scores " +
        "(user_id, map_id, source_result_id, score, pp, kpm, rkpm, max_combo, miss_count, lost_count, clear_rate, input_mode) " +
        "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) " +
        "ON CONFLICT(user_id, map_id) DO UPDATE SET " +
        "source_result_id = excluded.source_result_id, score = excluded.score, pp = excluded.pp, " +
        "kpm = excluded.kpm, rkpm = excluded.rkpm, max_combo = excluded.max_combo, " +
        "miss_count = excluded.miss_count, lost_count = excluded.lost_count, " +
        "clear_rate = excluded.clear_rate, input_mode = excluded.input_mode, updated_at = CURRENT_TIMESTAMP " +
        "WHERE excluded.score >= forge_type_best_scores.score",
    )
    .bind(
      data.userId,
      data.mapId,
      data.sourceResultId,
      data.score,
      data.pp,
      data.kpm,
      data.rkpm,
      data.maxCombo,
      data.missCount,
      data.lostCount,
      data.clearRate,
      data.inputMode,
    )
    .run();
  return true;
};

// biome-ignore lint/style/noDefaultExport: Cloudflare requires a default Worker export
export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === "GET" && url.pathname === "/health") {
      return json({ ok: true, service: "forge-type-data-api" });
    }

    if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);
    if (!env.API_SECRET || env.API_SECRET.length < 32) {
      return json({ error: "Service unavailable" }, 503);
    }

    const authorization = request.headers.get("authorization") || "";
    if (!safeEqual(authorization, "Bearer " + env.API_SECRET)) {
      return json({ error: "Unauthorized" }, 401);
    }

    const data = await parseBody(request);
    if (!data) return json({ error: "Invalid request body" }, 400);

    try {
      let accepted = false;
      switch (url.pathname) {
        case "/v1/stats/typing":
          accepted = await updateTypingStats(env.DB, data);
          break;
        case "/v1/stats/ime":
          accepted = await updateImeStats(env.DB, data);
          break;
        case "/v1/map-completion":
          accepted = await updateMapCompletion(env.DB, data);
          break;
        case "/v1/best-score":
          accepted = await updateBestScore(env.DB, data);
          break;
        default:
          return json({ error: "Not found" }, 404);
      }

      if (!accepted) return json({ error: "Invalid field values" }, 400);
      return json({ ok: true });
    } catch {
      return json({ error: "Database operation failed" }, 500);
    }
  },
};
