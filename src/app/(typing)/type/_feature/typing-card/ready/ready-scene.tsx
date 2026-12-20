import { useTranslations } from "next-intl";
import { useHotkeys } from "react-hotkeys-hook";
import { useBuiltMapState } from "@/app/(typing)/type/_feature/atoms/built-map";
import { H2 } from "@/ui/typography";
import { cn } from "@/utils/cn";
import { isDialogOpen } from "@/utils/is-dialog-option";
import { playYTPlayer } from "../../atoms/youtube-player";
import { ReadyInputModeRadioCards } from "./input-mode-radio-cards";
import { ReadyPlaySpeed } from "./min-play-speed-counter";
import { ReadyPracticeButton } from "./practice-button";

interface ReadyProps {
  className: string;
}

export const ReadyScene = ({ className }: ReadyProps) => {
  const t = useTranslations("typing.ready");
  const map = useBuiltMapState();

  useHotkeys(
    "Enter",
    () => {
      if (isDialogOpen() || !map) return;
      playYTPlayer();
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
          <p className="font-mono text-[10px] font-semibold tracking-[0.2em] text-primary-light">FORGE / INPUT CONFIG</p>
          <H2 className="text-3xl md:text-2xl">{t("start")}</H2>
        </div>
        <div className="flex shrink-0 items-center gap-2 rounded-full border border-success/25 bg-success/10 px-3 py-1.5 font-mono text-[10px] font-semibold tracking-[0.12em] text-success">
          <span className="size-1.5 rounded-full bg-success" />
          READY
        </div>
      </div>

      <div className="space-y-3">
        <p className="text-[10px] font-semibold tracking-[0.16em] text-muted-foreground">INPUT MODE</p>
        <ReadyInputModeRadioCards />
      </div>

      <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-[1fr_auto] sm:items-stretch">
        <ReadyPlaySpeed />
        <ReadyPracticeButton />
      </div>
    </div>
  );
};
