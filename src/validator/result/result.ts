import { createInsertSchema } from "drizzle-orm/zod";
import z from "zod";
import { resultStatuses } from "@/server/drizzle/schema";

const ALLOWED_PLAY_SPEEDS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2] as const;
const MAX_TOTAL_INPUT_EVENTS = 200_000;

const CreateTypingResultJsonSchema = z
  .array(
    z.object({
      status: z.object({
        point: z.number().finite().optional(),
        timeBonus: z.number().finite().optional(),
        typeCount: z.number().int().nonnegative().optional(),
        missCount: z.number().int().nonnegative().optional(),
        lostCount: z.number().int().nonnegative().optional(),
        rkpm: z.number().finite().nonnegative().or(z.literal(Infinity)).optional(),
        kpm: z.number().finite().nonnegative().optional(),
        typedHiragana: z.string().nullable().optional(),
        lostHiragana: z.string().nullable().optional(),
        lostWord: z.string().nullable().optional(),
        combo: z.number().int().nonnegative(),
        typingTime: z.number().finite().nonnegative(),
        mode: z.enum(["roma", "kana", "flick"]),
        speed: z
          .number()
          .finite()
          .refine((value) => ALLOWED_PLAY_SPEEDS.includes(value as (typeof ALLOWED_PLAY_SPEEDS)[number])),
      }),
      types: z
        .array(
          z
            .object({
              isCorrect: z.boolean().optional(),
              char: z.string().min(1).max(32).optional(),
              code: z.string().max(64).optional(),
              shiftKey: z.boolean().optional(),
              option: z.enum(["roma", "kana", "speedChange"]).optional(),
              time: z.number().finite(),
            })
            .strict()
            .refine((event) => (typeof event.char === "string") !== (typeof event.option === "string"))
            .refine((event) => event.option === undefined || event.isCorrect === undefined),
        )
        .max(20_000),
    }),
  )
  .max(20_000)
  .superRefine((lineResults, ctx) => {
    const eventCount = lineResults.reduce((total, line) => total + line.types.length, 0);
    if (eventCount > MAX_TOTAL_INPUT_EVENTS) {
      ctx.addIssue({ code: "custom", message: "打鍵イベント数が上限を超えています" });
    }
  });

const CreateResultStatusSchema = createInsertSchema(resultStatuses)
  .pick({
    rkpm: true,
    kpm: true,
    score: true,
    minPlaySpeed: true,
    kanaToRomaKpm: true,
    kanaToRomaRkpm: true,
    romaType: true,
    kanaType: true,
    flickType: true,
    englishType: true,
    spaceType: true,
    symbolType: true,
    numType: true,
    miss: true,
    lost: true,
    maxCombo: true,
    clearRate: true,
    isCaseSensitive: true,
  })
  .required();

export const CreateResultSchema = z
  .object({
    mapId: z.number().int().positive(),
    /** プレイした譜面データの更新日時。登録時に譜面が更新されていないかの照合に使う */
    mapUpdatedAt: z.date(),
    status: CreateResultStatusSchema,
    lineResults: CreateTypingResultJsonSchema,
    /** 今回のプレイ専用ログ。自己ベストの行記録とは分離してサーバー側で検証する */
    runLineResults: CreateTypingResultJsonSchema,
  })
;

export type TypingLineResult = z.output<typeof CreateTypingResultJsonSchema>[number];
export type TypeResult = TypingLineResult["types"][number];
