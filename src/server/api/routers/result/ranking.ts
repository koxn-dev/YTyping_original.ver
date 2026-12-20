import { ORPCError } from "@orpc/server";
import { and, desc, eq, inArray, isNotNull, lte, max, sql } from "drizzle-orm";
import { buildTypingMap } from "lyrics-typing-engine";
import { alias, type SelectedFields } from "drizzle-orm/pg-core";
import { ENV } from "varlock/env";
import z from "zod/v4";
import { downloadPublicFile, uploadPublicFile } from "@/server/api/lib/storage";
import { CHAR_POINT } from "@/app/(typing)/type/_feature/lib/const";
import { RawMapSchema } from "@/validator/map/raw-map-json";
import { mirrorForgeTypeBestScore } from "@/server/api/lib/forge-type-d1";
import type { TXType } from "@/server/drizzle/client";
import {
  maps,
  notificationOverTakes,
  notifications,
  resultClaps,
  resultStatuses,
  results,
  users,
} from "@/server/drizzle/schema";
import { calcRawPP, resultToRawPPInput } from "@/shared/result/pp/calc";
import { CreateResultSchema } from "@/validator/result/result";
import { type ORPCContext, protectedProcedure, publicProcedure } from "../../orpc";
import { gzipCompress } from "../../utils/gzip";
import { recalculateUserPP } from "../../utils/recalculate-user-pp";
import { isValidResult } from "../../utils/result-ranking";
import { verifyTypingRunIntegrity } from "../../utils/typing-result-integrity";
import { generateNotificationId } from "../notification";

const player = alias(users, "player");
const myClap = alias(resultClaps, "my_clap");

const buildRankingSelect = (session: ORPCContext["session"]) =>
  ({
    id: results.id,
    updatedAt: results.updatedAt,
    rank: results.rank,
    playVideo: { platform: results.playVideoPlatform, videoId: results.playVideoId },
    score: resultStatuses.score,
    player: { id: player.id, name: player.name },
    typeCounts: {
      romaType: resultStatuses.romaType,
      kanaType: resultStatuses.kanaType,
      flickType: resultStatuses.flickType,
      englishType: resultStatuses.englishType,
      symbolType: resultStatuses.symbolType,
      spaceType: resultStatuses.spaceType,
      numType: resultStatuses.numType,
    },
    otherStatus: {
      playSpeed: resultStatuses.minPlaySpeed,
      miss: resultStatuses.miss,
      lost: resultStatuses.lost,
      maxCombo: resultStatuses.maxCombo,
      clearRate: resultStatuses.clearRate,
      isCaseSensitive: resultStatuses.isCaseSensitive,
      pp: resultStatuses.pp,
    },
    typeSpeed: {
      kpm: resultStatuses.kpm,
      rkpm: resultStatuses.rkpm,
      kanaToRomaKpm: resultStatuses.kanaToRomaKpm,
      kanaToRomaRkpm: resultStatuses.kanaToRomaRkpm,
    },
    clap: {
      count: results.clapCount,
      hasClapped: session ? sql`COALESCE(${myClap.hasClapped}, false)`.mapWith(Boolean) : sql`0`.mapWith(Boolean),
    },
  }) satisfies SelectedFields;

export const resultRankingRouter = {
  get: publicProcedure.input(z.object({ mapId: z.number() })).handler(async ({ input, context }) => {
    const { db, session } = context;
    const { mapId } = input;

    return db
      .select(buildRankingSelect(session))
      .from(results)
      .innerJoin(resultStatuses, eq(resultStatuses.resultId, results.id))
      .innerJoin(player, eq(player.id, results.userId))
      .leftJoin(myClap, session ? and(eq(myClap.resultId, results.id), eq(myClap.userId, session.user.id)) : sql`false`)
      .where(and(eq(results.mapId, mapId), eq(player.banned, false), isValidResult))
      .orderBy(desc(resultStatuses.score));
  }),

  /** 確認中（無効）の記録。本人は自分の記録、管理者は譜面の全記録が見える。それ以外は空 */
  getInvalid: publicProcedure.input(z.object({ mapId: z.number() })).handler(async ({ input, context }) => {
    const { db, session } = context;
    const { mapId } = input;

    if (!session) return [];
    const isAdmin = session.user.role === "ADMIN";

    return db
      .select(buildRankingSelect(session))
      .from(results)
      .innerJoin(resultStatuses, eq(resultStatuses.resultId, results.id))
      .innerJoin(player, eq(player.id, results.userId))
      .leftJoin(myClap, and(eq(myClap.resultId, results.id), eq(myClap.userId, session.user.id)))
      .where(
        and(
          eq(results.mapId, mapId),
          isNotNull(results.invalidatedAt),
          isAdmin ? undefined : eq(results.userId, session.user.id),
        ),
      )
      .orderBy(desc(resultStatuses.score));
  }),

  register: protectedProcedure.input(CreateResultSchema).handler(async ({ input, context }) => {
    if (ENV.NODE_ENV === "development") throw new ORPCError("FORBIDDEN");
    const { db, session } = context;
    const { id: userId } = session.user;
    const { mapId, mapUpdatedAt, lineResults, runLineResults, status } = input;

    const map = await db.query.mapDifficulties.findFirst({ columns: { rating: true }, where: { mapId } });
    if (!map) throw new ORPCError("NOT_FOUND");

    // プレイ後に譜面が編集されていると、プレイした難易度と異なる rating でPPが計算されてしまう
    const mapRow = await db.query.maps.findFirst({ columns: { updatedAt: true }, where: { id: mapId } });
    if (!mapRow) throw new ORPCError("NOT_FOUND");
    if (mapRow.updatedAt.getTime() !== mapUpdatedAt.getTime()) {
      throw new ORPCError("CONFLICT", {
        message:
          "プレイ後に譜面が更新されたため、ランキングに登録できません。ページを再読み込みして、もう一度プレイしてください",
      });
    }

    if (status.score <= 0 || status.minPlaySpeed < 1) {
      throw new ORPCError("FORBIDDEN", {
        message: "ランキング登録の条件を満たしていません",
      });
    }

    const mapJsonData = await downloadPublicFile(`map-json/${mapId}.json`);
    if (!mapJsonData) throw new ORPCError("NOT_FOUND", { message: "譜面データが見つかりません" });

    let rawMapJson: unknown;
    try {
      rawMapJson = JSON.parse(new TextDecoder().decode(mapJsonData));
    } catch {
      throw new ORPCError("INTERNAL_SERVER_ERROR", { message: "譜面データを読み込めませんでした" });
    }
    const parsedMapJson = RawMapSchema.safeParse(rawMapJson);
    if (!parsedMapJson.success) {
      console.error("[typing-integrity] Stored map JSON failed validation", { mapId });
      throw new ORPCError("INTERNAL_SERVER_ERROR", { message: "譜面データを検証できませんでした" });
    }

    const builtMapLines = buildTypingMap({
      rawMapLines: parsedMapJson.data,
      charPoint: CHAR_POINT,
    });
    const runValidation = verifyTypingRunIntegrity({
      builtMapLines,
      runLineResults,
      isMapCaseSensitive: builtMapLines[0]?.options?.isCaseSensitive ?? false,
      isInputCaseSensitive: status.isCaseSensitive || (builtMapLines[0]?.options?.isCaseSensitive ?? false),
      charPoint: CHAR_POINT,
    });

    if (runValidation.issues.length > 0 || !runValidation.metrics) {
      console.warn("[typing-integrity] Ranking submission rejected", {
        userId,
        mapId,
        issues: runValidation.issues,
      });
      throw new ORPCError("BAD_REQUEST", {
        message: "入力記録の整合性を確認できませんでした。ページを再読み込みして、もう一度プレイしてください",
      });
    }

    const verified = runValidation.metrics;
    const isStatusConsistent =
      status.score === verified.score &&
      status.type === verified.type &&
      status.miss === verified.miss &&
      status.lost === verified.lost &&
      status.maxCombo === verified.maxCombo &&
      status.kpm === verified.kpm &&
      status.kanaToRomaKpm === verified.kanaToRomaKpm &&
      status.romaType === verified.romaType &&
      status.kanaType === verified.kanaType &&
      status.flickType === verified.flickType &&
      status.englishType === verified.englishType &&
      status.spaceType === verified.spaceType &&
      status.symbolType === verified.symbolType &&
      status.numType === verified.numType &&
      status.minPlaySpeed === verified.minPlaySpeed &&
      Math.abs(status.clearRate - verified.clearRate) <= 0.11;

    if (!isStatusConsistent) {
      console.warn("[typing-integrity] Submitted summary differs from replay", {
        userId,
        mapId,
        status,
        verified,
      });
      throw new ORPCError("BAD_REQUEST", {
        message: "集計結果が入力記録と一致しません。ページを再読み込みして、もう一度プレイしてください",
      });
    }

    const verifiedStatus = {
      ...status,
      score: verified.score,
      type: verified.type,
      miss: verified.miss,
      lost: verified.lost,
      maxCombo: verified.maxCombo,
      kpm: verified.kpm,
      kanaToRomaKpm: verified.kanaToRomaKpm,
      romaType: verified.romaType,
      kanaType: verified.kanaType,
      flickType: verified.flickType,
      englishType: verified.englishType,
      spaceType: verified.spaceType,
      symbolType: verified.symbolType,
      numType: verified.numType,
      minPlaySpeed: verified.minPlaySpeed,
      clearRate: verified.clearRate,
    };
    const pp = calcRawPP(resultToRawPPInput(verifiedStatus), map.rating);
    const statusWithPp = { ...verifiedStatus, pp, starRatingSnapshot: map.rating };

    const existingResult = await db.query.results.findFirst({
      where: { userId, mapId },
      columns: { id: true, invalidatedAt: true },
    });
    // 運営に無効とされた記録がある譜面には、再登録できない
    if (existingResult?.invalidatedAt) {
      throw new ORPCError("FORBIDDEN", { message: "この譜面の記録は無効とされているため、ランキングに登録できません" });
    }

    const previousStatus = existingResult
      ? await db.query.resultStatuses.findFirst({
          columns: { score: true },
          where: { resultId: existingResult.id },
        })
      : null;
    if (
      previousStatus &&
      (verified.miss > 0 || verified.lost > 0) &&
      verified.score < previousStatus.score
    ) {
      throw new ORPCError("FORBIDDEN", {
        message: "ミスまたは未入力を含む記録で、既存の自己ベストを下回る結果は登録できません",
      });
    }

    const result = await db.transaction(async (tx) => {
      let resultId: number | undefined;

      if (existingResult) {
        resultId = await tx
          .update(results)
          .set({ updatedAt: new Date() })
          .where(eq(results.id, existingResult.id))
          .returning({ id: results.id })
          .then((res) => res[0]?.id);
      } else {
        const nextId = await getNextResultId(tx);

        resultId = await tx
          .insert(results)
          .values({ id: nextId, mapId, userId })
          .returning({ id: results.id })
          .then((res) => res[0]?.id);
      }
      if (!resultId) throw new ORPCError("PRECONDITION_FAILED");

      await tx
        .insert(resultStatuses)
        .values({ resultId, ...statusWithPp })
        .onConflictDoUpdate({ target: [resultStatuses.resultId], set: statusWithPp });

      await recalculateUserPP(tx, userId);

      const rankedUsers = await tx
        .select({
          userId: results.userId,
          rank: results.rank,
          score: resultStatuses.score,
        })
        .from(results)
        .innerJoin(resultStatuses, eq(resultStatuses.resultId, results.id))
        .innerJoin(users, eq(users.id, results.userId))
        .where(and(eq(results.mapId, mapId), eq(users.banned, false), isValidResult))
        .orderBy(desc(resultStatuses.score));

      await removeStaleOvertakeNotifications({ tx, mapId, userId, rankedUsers });
      await applyNewRanks(tx, mapId, rankedUsers);
      await sendOvertakeNotifications(tx, { mapId, submitterId: userId, rankedUsers });

      await tx.update(maps).set({ rankingCount: rankedUsers.length }).where(eq(maps.id, mapId));

      const myRankIndex = rankedUsers.findIndex((user) => user.userId === userId);
      const myRank = myRankIndex !== -1 ? myRankIndex + 1 : null;

      return { id: resultId, rankingCount: rankedUsers.length, myRank, myRankUpdatedAt: new Date() };
    });

    const jsonString = JSON.stringify(lineResults, null, 2);
    const compressed = await gzipCompress(Buffer.from(jsonString, "utf8"));

    await uploadPublicFile({
      key: `result-json/${result.id}.json.gz`,
      body: compressed,
      contentType: "application/gzip",
    });

    const inputMode =
      status.romaType > 0 && status.kanaType > 0
        ? "romakana"
        : status.kanaType > 0
          ? "kana"
          : status.romaType > 0
            ? "roma"
            : status.englishType > 0
              ? "english"
              : "other";

    await mirrorForgeTypeBestScore({
      userId,
      mapId,
      sourceResultId: result.id,
      score: statusWithPp.score,
      pp: statusWithPp.pp,
      kpm: statusWithPp.kpm,
      rkpm: statusWithPp.rkpm,
      maxCombo: statusWithPp.maxCombo,
      missCount: statusWithPp.miss,
      lostCount: statusWithPp.lost,
      clearRate: statusWithPp.clearRate,
      inputMode,
    });

    return result;
  }),
};

const getNextResultId = async (db: TXType) => {
  const maxId = await db
    .select({ maxId: max(results.id) })
    .from(results)
    .then((rows) => rows[0]?.maxId ?? 0);

  return maxId + 1;
};

const removeStaleOvertakeNotifications = async ({
  tx,
  mapId,
  userId,
  rankedUsers,
}: {
  tx: TXType;
  mapId: number;
  userId: number;
  rankedUsers: { userId: number; rank: number | null; score: number }[];
}) => {
  const myResult = rankedUsers.find((record) => record.userId === userId);
  if (!myResult) return;

  const staleIds = await tx
    .select({ notificationId: notificationOverTakes.notificationId })
    .from(notificationOverTakes)
    .innerJoin(notifications, eq(notifications.id, notificationOverTakes.notificationId))
    .innerJoin(
      results,
      and(eq(results.userId, notificationOverTakes.visitorId), eq(results.mapId, notificationOverTakes.mapId)),
    )
    .innerJoin(resultStatuses, eq(resultStatuses.resultId, results.id))
    .where(
      and(
        eq(notificationOverTakes.visitedId, userId),
        eq(notificationOverTakes.mapId, mapId),
        eq(notifications.type, "OVER_TAKE"),
        lte(resultStatuses.score, myResult.score),
      ),
    )
    .then((rows) => rows.map(({ notificationId }) => notificationId));

  if (staleIds.length > 0) {
    await tx.delete(notifications).where(inArray(notifications.id, staleIds));
  }
};

const applyNewRanks = async (tx: TXType, mapId: number, rankedUsers: { userId: number }[]) => {
  for (const [index, entry] of rankedUsers.entries()) {
    await tx
      .update(results)
      .set({ rank: index + 1 })
      .where(and(eq(results.mapId, mapId), eq(results.userId, entry.userId)));
  }
};

const sendOvertakeNotifications = async (
  tx: TXType,
  {
    mapId,
    submitterId,
    rankedUsers,
  }: { mapId: number; submitterId: number; rankedUsers: { userId: number; rank: number | null }[] },
) => {
  for (const [index, entry] of rankedUsers.entries()) {
    const newRank = index + 1;
    const oldRank = entry.rank;
    if (oldRank === null) continue;
    const wasDisplacedInTop5 = entry.userId !== submitterId && oldRank <= 5 && oldRank !== newRank;
    if (!wasDisplacedInTop5) continue;

    await upsertOvertakeNotification(tx, {
      mapId,
      submitterId,
      overtakenUserId: entry.userId,
      oldRank,
    });
  }
};

const upsertOvertakeNotification = async (
  tx: TXType,
  {
    mapId,
    submitterId,
    overtakenUserId,
    oldRank,
  }: { mapId: number; submitterId: number; overtakenUserId: number; oldRank: number },
) => {
  const priorNotificationId = await tx
    .select({ notificationId: notificationOverTakes.notificationId })
    .from(notificationOverTakes)
    .where(
      and(
        eq(notificationOverTakes.visitorId, submitterId),
        eq(notificationOverTakes.visitedId, overtakenUserId),
        eq(notificationOverTakes.mapId, mapId),
      ),
    )
    .limit(1)
    .then((res) => res[0]?.notificationId ?? null);

  if (priorNotificationId) {
    await tx
      .update(notifications)
      .set({ checked: false, updatedAt: new Date() })
      .where(eq(notifications.id, priorNotificationId));

    await tx
      .update(notificationOverTakes)
      .set({ prevRank: oldRank })
      .where(eq(notificationOverTakes.notificationId, priorNotificationId));
  } else {
    const notificationId = generateNotificationId();

    await tx.insert(notifications).values({
      id: notificationId,
      recipientId: overtakenUserId,
      type: "OVER_TAKE",
    });

    await tx.insert(notificationOverTakes).values({
      notificationId,
      visitorId: submitterId,
      visitedId: overtakenUserId,
      mapId,
      prevRank: oldRank,
    });
  }
};
