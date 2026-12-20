"use client";
import { useSession } from "@/auth/client";
import { VolumeRange } from "@/shared/volume-range";
import { usePreviewYTPlayer } from "@/store/preview-yt-player";
import { CardWithContent } from "@/ui/card";
import { cn } from "@/utils/cn";
import { ContactReplies } from "../contact-replies";
import { ImportantNotices } from "../important-notices";
import { DifficultyFilter } from "./difficulty-filter";
import { KeywordInput } from "./keyword";
import { MapCountBadge } from "./list-count";
import { SortControls } from "./sort";
import { MapListTagFilter } from "./tag-filter";
import { MapListLayoutModeSelector } from "./view-mode";

export const MapListControls = () => {
  const YTPlayer = usePreviewYTPlayer();
  const { data: session } = useSession();
  const isLogin = !!session?.user?.id;

  return (
    <section className="relative isolate flex w-full flex-col gap-3 overflow-hidden rounded-xl border border-border/70 bg-card/65 p-3 shadow-sm before:pointer-events-none before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-primary/55 before:to-transparent sm:gap-4 sm:p-4">
      <KeywordInput />
      <ImportantNotices />
      <ContactReplies />
      <div className="flex flex-col gap-3 border-t border-border/60 pt-3 sm:flex-row sm:pt-4">
        {isLogin && <MapListTagFilter />}
        <DifficultyFilter className={cn(!isLogin && "lg:max-w-1/2")} />
      </div>
      <CardWithContent className={{ card: "rounded-lg border border-border/60 bg-background/40 p-0 shadow-none", cardContent: "flex flex-wrap items-center justify-between gap-2 p-2" }}>
        <SortControls />
        <div className="flex items-center gap-3">
          <VolumeRange YTPlayer={YTPlayer} size="sm" sliderClassName="w-[140px]" />
          {isLogin && <MapListLayoutModeSelector className="hidden lg:flex" />}
          <MapCountBadge />
        </div>
      </CardWithContent>
    </section>
  );
};
