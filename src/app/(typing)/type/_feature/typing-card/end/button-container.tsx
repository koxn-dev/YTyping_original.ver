import { BarChart3, RotateCcw, SlidersHorizontal } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { useHotkeys } from "react-hotkeys-hook";
import { restartPlay } from "@/app/(typing)/type/_feature/lib/play-restart";
import { type Session, useSession } from "@/auth/client";
import { Button } from "@/ui/button";
import { confirmDialog } from "@/ui/confirm-dialog";
import { useMinMediaSpeedState } from "../../youtube/youtube-player";
import { EndResultLineSheet } from "../line-result/line-result-sheet";
import { type EndSceneType, type PlayingSceneType, type SceneType, useSceneState } from "../typing-card";
import { RegisterRankingButton } from "./submit-ranking-button";

interface EndButtonContainerProps {
  bestScore: number | null;
  status: { score: number; miss: number; lost: number };
}

export const EndButtonContainer = ({ bestScore, status }: EndButtonContainerProps) => {
  const t = useTranslations("typing.end");
  const { data: session } = useSession();
  const scene = useSceneState();
  const [isSubmitRankingButtonDisabled, setIsSubmitRankingButtonDisabled] = useState(false);
  const minMediaSpeed = useMinMediaSpeedState();
  const isRankingRegistration = canRankingRegistration({ session, status, bestScore, scene, minMediaSpeed });

  return (
    <div className="mt-5 flex flex-col gap-3 border-t border-border/60 pt-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
        {isRankingRegistration && (
          <RegisterRankingButton
            isScoreUpdated={bestScore === null ? status.score > 0 : status.score >= bestScore}
            disabled={isSubmitRankingButtonDisabled}
            onSuccess={() => setIsSubmitRankingButtonDisabled(true)}
          />
        )}
        <EndResultLineSheet
          trigger={
            <Button size="4xl" variant="outline" className="h-40 w-full gap-2 border-primary/35 px-5 text-4xl md:h-12 md:w-auto md:min-w-44 md:text-sm">
              <BarChart3 className="size-8 md:size-4" aria-hidden="true" />
              {t("detail")}
            </Button>
          }
        />
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-end">
        <ModeChangeButton showAlert={isRankingRegistration && !isSubmitRankingButtonDisabled} />
        <RetryButton showAlert={isRankingRegistration && !isSubmitRankingButtonDisabled} />
      </div>
    </div>
  );
};

const canRankingRegistration = ({
  session,
  status,
  bestScore,
  scene,
  minMediaSpeed,
}: {
  session: Session | null;
  status: { score: number; miss: number; lost: number };
  bestScore: number | null;
  scene: SceneType;
  minMediaSpeed: number;
}) => {
  if (!session || scene !== "play_end" || minMediaSpeed < 1 || status.score <= 0) return false;
  if (status.miss === 0 && status.lost === 0) return true;
  if (bestScore === null) return true;
  if (status.score >= bestScore) return true;
  return false;
};

interface RetryButtonProps {
  showAlert: boolean;
}

const RetryButton = ({ showAlert }: RetryButtonProps) => {
  const t = useTranslations("typing.end");
  const scene = useSceneState();
  const buttonRef = useRef<HTMLButtonElement>(null);
  useHotkeys("F4", () => buttonRef.current?.click(), { enableOnFormTags: false, preventDefault: true });

  const handleRetry = async () => {
    const nextModeMap: Record<string, PlayingSceneType> = {
      practice_end: "practice",
      replay_end: "replay",
      play_end: "play",
    } satisfies Record<EndSceneType, PlayingSceneType>;

    const nextMode = nextModeMap[scene] ?? "play";

    if (!showAlert) {
      restartPlay(nextMode);
      return;
    }

    const isConfirmed = await confirmDialog.warning({
      title: t("retryTitle"),
      description: t("retryDescription"),
      confirmLabel: t("retry"),
    });

    if (isConfirmed) {
      restartPlay(nextMode);
    }
  };

  const buttonTextMap: Record<string, string> = {
    practice_end: t("againPractice"),
    replay_end: t("againReplay"),
    play_end: t("againPlay"),
  };

  return (
    <Button
      ref={buttonRef}
      size="4xl"
      variant="outline"
      className="h-32 w-full gap-2 px-4 text-3xl md:h-10 md:w-auto md:text-sm"
      onClick={handleRetry}
    >
      <RotateCcw className="size-8 md:size-4" aria-hidden="true" />
      {buttonTextMap[scene] ?? t("againPlay")}
      <kbd className="ml-1 hidden rounded border border-border/70 px-1 py-0.5 font-mono text-[9px] text-muted-foreground sm:inline">
        F4
      </kbd>
    </Button>
  );
};

interface ModeChangeButtonProps {
  showAlert: boolean;
}

const ModeChangeButton = ({ showAlert }: ModeChangeButtonProps) => {
  const t = useTranslations("typing.end");
  const scene = useSceneState();
  const buttonRef = useRef<HTMLButtonElement>(null);
  useHotkeys("F7", () => buttonRef.current?.click(), { enableOnFormTags: false, preventDefault: true });

  const handleModeChange = async () => {
    const nextMode = scene === "play_end" ? "practice" : "play";
    if (!showAlert) {
      restartPlay(nextMode);
      return;
    }

    const isConfirmed = await confirmDialog.warning({
      title: t("retryTitle"),
      description: t("retryDescription"),
      confirmLabel: t("retry"),
    });

    if (isConfirmed) {
      restartPlay(nextMode);
    }
  };

  return (
    <Button
      ref={buttonRef}
      size="4xl"
      variant="ghost"
      className="h-32 w-full gap-2 px-4 text-3xl text-muted-foreground hover:text-foreground md:h-10 md:w-auto md:text-sm"
      onClick={handleModeChange}
    >
      <SlidersHorizontal className="size-8 md:size-4" aria-hidden="true" />
      {scene === "play_end" ? t("toPractice") : t("toPlay")}
      <kbd className="ml-1 hidden rounded border border-border/70 px-1 py-0.5 font-mono text-[9px] text-muted-foreground sm:inline">
        F7
      </kbd>
    </Button>
  );
};
