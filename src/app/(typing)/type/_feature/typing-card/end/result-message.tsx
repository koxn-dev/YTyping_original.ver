import { useTranslations } from "next-intl";
import { type Session, useSession } from "@/auth/client";
import { useMinMediaSpeedState } from "../../youtube/youtube-player";
import { type SceneType, useSceneState } from "../typing-card";
import { RandomEmoji } from "./random-emoji";

export const ResultMessage = ({
  bestScore,
  status,
}: {
  bestScore: number | null;
  status: { score: number; miss: number; lost: number };
}) => {
  const t = useTranslations("typing.end");
  const { data: session } = useSession();
  const scene = useSceneState();
  const minMediaSpeed = useMinMediaSpeedState();
  const isPerfect = status.miss === 0 && status.lost === 0 && scene === "play_end";

  return (
    <div className="mx-1 flex flex-col gap-4 sm:mx-2" id="end_text">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-2">
          <p className="font-mono text-3xl font-bold tracking-[0.2em] text-primary-light md:text-[10px]">
            FORGE / SESSION REPORT
          </p>
          <div className="text-5xl font-semibold leading-relaxed text-foreground md:text-xl">
            {isPerfect && (
              <span className="mr-2 inline-flex items-center rounded-full border border-success/30 bg-success/10 px-2 py-0.5 align-middle font-mono text-2xl font-bold tracking-[0.12em] text-success md:text-[9px]">
                {t("perfect")}
              </span>
            )}
            <Message bestScore={bestScore} score={status.score} scene={scene} session={session} />
          </div>
        </div>
        <div className="hidden shrink-0 rounded-lg border border-border/60 bg-background/40 px-3 py-2 font-mono text-2xl font-semibold tracking-[0.16em] text-muted-foreground md:block md:text-[9px]">
          RESULT / 01
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <ResultMetric label="SCORE" value={status.score} emphasis />
        <ResultMetric label="MISS" value={status.miss} />
        <ResultMetric label="LOST" value={status.lost} />
      </div>

      {minMediaSpeed < 1 && (
        <div className="flex items-center gap-2 rounded-lg border border-warning/25 bg-warning/10 px-3 py-2 text-3xl font-medium text-warning-foreground md:text-xs">
          <span className="size-1.5 shrink-0 rounded-full bg-warning" />
          {t("needSpeed")}
        </div>
      )}
    </div>
  );
};

const ResultMetric = ({ label, value, emphasis = false }: { label: string; value: number; emphasis?: boolean }) => (
  <div
    className={
      emphasis
        ? "rounded-lg border border-primary/30 bg-primary/[0.07] px-3 py-3"
        : "rounded-lg border border-border/60 bg-background/45 px-3 py-3"
    }
  >
    <p className="font-mono text-3xl font-semibold tracking-[0.14em] text-muted-foreground md:text-[9px]">{label}</p>
    <p
      className={
        emphasis
          ? "mt-1 text-5xl font-bold tabular-nums text-primary-light md:text-3xl"
          : "mt-1 text-5xl font-bold tabular-nums text-foreground md:text-3xl"
      }
    >
      {value.toLocaleString()}
    </p>
  </div>
);

const Message = ({
  bestScore,
  score,
  scene,
  session,
}: {
  bestScore: number | null;
  score: number;
  scene: SceneType;
  session: Session | null;
}) => {
  const t = useTranslations("typing.end");
  if (scene === "practice_end") return t("practiceEnd");
  if (scene === "replay_end") return t("replayEnd");
  if (!session) return t("scoreLogin", { score });
  if (bestScore === null) return t("firstRecord", { score });
  if (score >= bestScore)
    return (
      <>
        {t("newBest", { best: bestScore, score })}
        <wbr />
        <RandomEmoji />
      </>
    );
  return t("bestInfo", { best: bestScore, diff: bestScore - score });
};
