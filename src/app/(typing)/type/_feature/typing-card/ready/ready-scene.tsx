import { Play } from "lucide-react";
import { useTranslations } from "next-intl";
import { useHotkeys } from "react-hotkeys-hook";
import { useBuiltMapState } from "@/app/(typing)/type/_feature/atoms/built-map";
import { playYTPlayer, primeYTPlayerForMobilePlayback } from "@/app/(typing)/type/_feature/atoms/youtube-player";
import { iosActiveSound } from "@/app/(typing)/type/_feature/lib/sound-effect";
import { Button } from "@/ui/button";
import { H2 } from "@/ui/typography";
import { cn } from "@/utils/cn";
import { isDialogOpen } from "@/utils/is-dialog-option";
import { ReadyInputModeRadioCards } from "./input-mode-radio-cards";
import { ReadyPlaySpeed } from "./min-play-speed-counter";
import { ReadyPracticeButton } from "./practice-button";

interface ReadyProps {
  className: string;
}

export const ReadyScene = ({ className }: ReadyProps) => {
  const t = useTranslations("typing.ready");
  const map = useBuiltMapState();

  const startSession = () => {
    if (!map) return;
    iosActiveSound();
    primeYTPlayerForMobilePlayback();
    playYTPlayer();
  };

  useHotkeys(
    "Enter",
    () => {
      if (isDialogOpen() || !map) return;
      startSession();
    },
    { enableOnFormTags: ["radio"], preventDefault: true },
  );

  return (
    <div
      className={cn(
        "relative flex select-none flex-col justify-between overflow-hidden rounded-xl border border-primary/20 bg-gradient-to-br from-card via-card to-background p-4 shadow-md md:p-5",
        className,
      )}
    >
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/80 to-transparent" />
      <div className="mb-5 flex items-start justify-between gap-3">
        <div className="space-y-2">
          <p className="font-mono text-3xl font-semibold tracking-[0.2em] text-primary-light md:text-[10px]">FORGE / INPUT CONFIG</p>
          <H2 className="text-5xl md:text-2xl">{t("configTitle")}</H2>
        </div>
        <div className="flex shrink-0 items-center gap-2 rounded-full border border-success/25 bg-success/10 px-3 py-1.5 font-mono text-2xl font-semibold tracking-[0.12em] text-success md:text-[10px]">
          <span className="size-4 rounded-full bg-success" />
          READY
        </div>
      </div>

      <div className="space-y-3">
        <p className="text-3xl font-semibold tracking-[0.16em] text-muted-foreground md:text-[10px]">INPUT MODE</p>
        <ReadyInputModeRadioCards />
      </div>

      <div className="mt-5 space-y-2">
        <ReadyPlaySpeed />
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <Button
            size="4xl"
            variant="default"
            className="h-40 w-full gap-2 px-5 text-4xl font-bold shadow-md shadow-primary/15 md:h-12 md:text-sm"
            disabled={!map}
            onClick={startSession}
          >
            <Play className="size-8 fill-current md:size-4" aria-hidden="true" />
            {t("startSession")}
            <kbd className="ml-1 rounded border border-primary-foreground/30 px-1.5 py-0.5 font-mono text-2xl font-semibold tracking-wide opacity-80 md:text-[9px]">
              ENTER
            </kbd>
          </Button>
          <ReadyPracticeButton />
        </div>
        <p className="text-center font-mono text-2xl tracking-wide text-muted-foreground md:text-[9px]">{t("start")}</p>
      </div>
    </div>
  );
};
