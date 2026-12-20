import { useTranslations } from "next-intl";
import type React from "react";
import { useRef } from "react";
import { useHotkeys } from "react-hotkeys-hook";
import { Button } from "@/ui/button";
import { TooltipWrapper } from "@/ui/tooltip";
import { isDialogOpen } from "@/utils/is-dialog-option";
import { stepYTPlaybackRate } from "../../atoms/youtube-player";
import { useMediaSpeedState } from "../../youtube/youtube-player";

const hotKeyOptions = {
  enableOnFormTags: false,
  preventDefault: true,
};

export const ReadyPlaySpeed = () => {
  const t = useTranslations("typing.ready");
  const playSpeed = useMediaSpeedState();
  const speedUpButtonRef = useRef<HTMLButtonElement>(null);
  const speedDownButtonRef = useRef<HTMLButtonElement>(null);

  useHotkeys(
    "F9",
    () => {
      if (isDialogOpen() || !speedDownButtonRef.current) return;
      speedDownButtonRef.current.click();
    },
    hotKeyOptions,
  );

  useHotkeys(
    "F10",
    () => {
      if (isDialogOpen() || !speedUpButtonRef.current) return;
      speedUpButtonRef.current?.click();
    },
    hotKeyOptions,
  );

  return (
    <TooltipWrapper label={t("speedHint")} side="top" delayDuration={0} open={playSpeed < 1} sideOffset={-20} asChild>
      <div className="flex min-h-36 items-center justify-between gap-3 rounded-lg border border-border/70 bg-background/40 px-3 py-3 shadow-sm md:min-h-14 md:px-4 md:py-2">
        <div className="min-w-32">
          <p className="mb-0.5 font-mono text-2xl font-semibold tracking-[0.14em] text-muted-foreground md:text-[9px]">SPEED</p>
          <div className="select-none whitespace-nowrap font-mono text-5xl font-bold tabular-nums md:text-2xl">
            <span id="speed">{playSpeed.toFixed(2)}</span>
            <span className="ml-1 text-2xl font-semibold text-muted-foreground md:text-sm">{t("speed")}</span>
          </div>
        </div>
        <div className="ml-auto flex items-center gap-1">
          <SpeedChangeButton buttonRef={speedDownButtonRef} buttonLabel={{ text: "−", key: "F9" }} direction="down" />
          <SpeedChangeButton buttonRef={speedUpButtonRef} buttonLabel={{ text: "+", key: "F10" }} direction="up" />
        </div>
      </div>
    </TooltipWrapper>
  );
};

interface SpeedChangeButtonProps {
  buttonRef: React.RefObject<HTMLButtonElement | null>;
  buttonLabel: {
    text: string;
    key: string;
  };
  direction: "up" | "down";
}

const SpeedChangeButton = (props: SpeedChangeButtonProps) => {
  return (
    <Button
      variant="unstyled"
      ref={props.buttonRef}
      aria-label={props.direction === "up" ? "Increase playback speed" : "Decrease playback speed"}
      className="relative flex size-36 items-center justify-center rounded-md border border-border/70 bg-card font-bold text-primary-light transition-colors hover:border-primary/60 hover:bg-primary/10 hover:text-primary-light md:size-10"
      onClick={() => {
        stepYTPlaybackRate(props.direction);
      }}
    >
      <span className="text-5xl md:text-xl">{props.buttonLabel.text}</span>
      <small className="absolute -top-1.5 right-1.5 font-mono text-2xl text-muted-foreground md:text-[8px]">{props.buttonLabel.key}</small>
    </Button>
  );
};
