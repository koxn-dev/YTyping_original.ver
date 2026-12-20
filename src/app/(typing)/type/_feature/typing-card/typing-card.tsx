"use client";
import { useAtomValue } from "jotai/react";
import { atom } from "jotai/vanilla";
import { useTranslations } from "next-intl";
import { Card, CardContent, CardFooter, CardHeader } from "@/ui/card";
import { cn } from "@/utils/cn";
import { useBuiltMapState } from "../atoms/built-map";
import { store } from "../atoms/store";
import { playingInputModeAtom } from "../atoms/typing-word";
import { useYTStartedState } from "../youtube/youtube-player";
import { EternalCustomStyle, LineCustomStyle } from "./custom-style";
import { EndScene } from "./end/end-scene";
import { TypingCardFooter } from "./footer/container";
import { PlaybackTimeDisplay } from "./footer/playback-time";
import { SkipGuideMessage } from "./footer/skip";
import { TotalTimeProgress } from "./footer/total-time-progress";
import { Combo } from "./header/combo";
import { LineKpm } from "./header/line-kpm";
import { LineTimeProgress } from "./header/line-time-progress";
import { PlayingNotify } from "./header/notify";
import { LineRemainTime } from "./header/remain-time";
import { PracticeLineSheet } from "./playing/line-practice/line-practice-sheet";
import { PlayingScene } from "./playing/playing-scene";
import { ReadyScene } from "./ready/ready-scene";

export type PlayingSceneType = "play" | "replay" | "practice";
export type EndSceneType = "play_end" | "practice_end" | "replay_end";
export type SceneType = "ready" | PlayingSceneType | EndSceneType;

const sceneAtom = atom<SceneType>("ready");
export const resetScene = () => store.set(sceneAtom, "ready");
const sceneGroupAtom = atom((get) => {
  const scene = get(sceneAtom);
  switch (scene) {
    case "ready": {
      return "Ready";
    }
    case "play":
    case "practice":
    case "replay": {
      return "Playing";
    }
    case "play_end":
    case "practice_end":
    case "replay_end": {
      return "End";
    }
  }
});

const isFlickPlayingAtom = atom((get) => {
  const scene = get(sceneAtom);
  return (scene === "play" || scene === "practice") && get(playingInputModeAtom) === "flick";
});

export const useSceneState = () => useAtomValue(sceneAtom);
export const getScene = () => store.get(sceneAtom);
export const useSceneGroupState = () => useAtomValue(sceneGroupAtom);
export const getSceneGroup = () => store.get(sceneGroupAtom);
export const useIsFlickPlaying = () => useAtomValue(isFlickPlayingAtom);

export const setScene = (value: Extract<SceneType, "play" | "practice" | "replay">) => store.set(sceneAtom, value);
export const transitionToEndScene = (currentScene: SceneType) => {
  switch (currentScene) {
    case "play":
      store.set(sceneAtom, "play_end");
      break;
    case "practice":
      store.set(sceneAtom, "practice_end");
      break;
    case "replay":
      store.set(sceneAtom, "replay_end");
      break;
    default:
      break;
  }
};

export const TypingCard = ({ className }: { className?: string }) => {
  const sceneGroup = useSceneGroupState();
  const isFlickPlaying = useIsFlickPlaying();
  if (isFlickPlaying) return null;

  return (
    <Card
      className={cn(
        "typing-card block overflow-hidden rounded-xl border border-border/70 bg-card/95 p-0 shadow-xl shadow-black/15 ring-1 ring-white/5",
        className,
      )}
      id="typing_card"
    >
      <GameCardHeader className="mx-2 block px-2 py-0 md:mx-3" />
      <GameCardContent
        className={cn(
          "block",
          sceneGroup === "Playing" ? "pt-0 pr-0 pb-4 pl-12" : "px-4 py-3 md:px-8 md:py-4",
        )}
      />
      <GameCardFooter className="mx-2 flex-col px-2 py-0 md:mx-3" />
    </Card>
  );
};

const GameCardHeader = ({ className }: { className?: string }) => {
  const t = useTranslations("typing.card");
  const sceneGroup = useSceneGroupState();
  const isYTStarted = useYTStartedState();
  const isPlayed = isYTStarted && sceneGroup === "Playing";

  return (
    <CardHeader className={className}>
      <section
        className={cn(
          "relative mt-3 mb-2 grid grid-cols-3 gap-2 font-mono",
          !isPlayed && "invisible",
        )}
      >
        <div className="flex min-w-0 items-center justify-between gap-2 rounded-lg border border-border/60 bg-background/45 px-3 py-4 md:py-2">
          <span className="text-3xl font-semibold tracking-[0.14em] text-muted-foreground md:text-[9px]">COMBO</span>
          <span className="text-5xl font-bold tabular-nums text-foreground md:text-2xl">
            <Combo />
          </span>
        </div>
        <div className="flex min-w-0 items-center justify-between gap-2 rounded-lg border border-border/60 bg-background/45 px-3 py-4 md:py-2">
          <span className="text-3xl font-semibold tracking-[0.14em] text-muted-foreground md:text-[9px]">KPM</span>
          <span className="text-5xl font-bold tabular-nums text-primary-light md:text-2xl">
            <LineKpm />
          </span>
        </div>
        <div className="flex min-w-0 items-center justify-between gap-2 rounded-lg border border-border/60 bg-background/45 px-3 py-4 md:py-2">
          <span className="text-3xl font-semibold tracking-[0.12em] text-muted-foreground md:text-[9px]">{t("remain")}</span>
          <span className="whitespace-nowrap text-5xl font-bold tabular-nums text-foreground md:text-2xl">
            <LineRemainTime className="mr-1" />
            <span className="text-2xl font-semibold text-muted-foreground md:text-[10px]">{t("seconds")}</span>
          </span>
        </div>
        <PlayingNotify />
      </section>
      <LineTimeProgress id="line_progress" />
    </CardHeader>
  );
};

interface TypingCardBodyProps {
  className?: string;
}

const GameCardContent = ({ className }: TypingCardBodyProps) => {
  const map = useBuiltMapState();
  const sceneGroup = useSceneGroupState();
  const scene = useSceneState();
  const isYTStarted = useYTStartedState();
  const isReady = sceneGroup === "Ready" || !isYTStarted || !map;
  const isPlayed = isYTStarted && sceneGroup === "Playing";

  const minHeight = "min-h-[460px] md:min-h-[300px]";
  return (
    <CardContent className={className}>
      {isReady ? (
        <ReadyScene className={minHeight} />
      ) : isPlayed ? (
        <PlayingScene className={minHeight} />
      ) : (
        <EndScene className={minHeight} />
      )}

      {scene === "practice" && <PracticeLineSheet />}
      {(sceneGroup === "Playing" || sceneGroup === "End") && (
        <>
          <EternalCustomStyle />
          <LineCustomStyle />
        </>
      )}
    </CardContent>
  );
};

const GameCardFooter = ({ className }: { className?: string }) => {
  const isYTStarted = useYTStartedState();
  const sceneGroup = useSceneGroupState();
  const isPlayed = isYTStarted && sceneGroup === "Playing";
  return (
    <CardFooter className={className}>
      <section
        className={cn(
          "bottom-card-text flex w-full items-center justify-between gap-3 px-2 pb-2 font-mono text-2xl font-semibold tracking-wide text-muted-foreground md:text-xs",
          !isPlayed && "invisible",
        )}
      >
        <SkipGuideMessage />
        <PlaybackTimeDisplay />
      </section>
      <TotalTimeProgress id="total_progress" />
      <TypingCardFooter />
    </CardFooter>
  );
};
