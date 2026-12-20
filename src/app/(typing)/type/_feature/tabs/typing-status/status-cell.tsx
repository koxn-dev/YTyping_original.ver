"use client";
import { atom, type ExtractAtomValue, type SetStateAction, useAtomValue } from "jotai";
import { atomWithReset, RESET } from "jotai/vanilla/utils";
import { focusAtom } from "jotai-optics";
import { uncontrolled } from "jotai-uncontrolled";
import { cn } from "@/utils/cn";
import { getBuiltMap } from "../../atoms/built-map";
import { store } from "../../atoms/store";
import { getRankingData } from "../ranking/get-ranking-result";
import type { LabelType } from "./status-card";

const typingStatusAtom = atomWithReset({
  score: 0,
  type: 0,
  kpm: 0,
  rank: 0,
  point: 0,
  miss: 0,
  lost: 0,
  line: 0,
  timeBonus: 0,
});
export type TypingStatus = ExtractAtomValue<typeof typingStatusAtom>;

const typingStatusViewAtoms = {
  score: focusAtom(typingStatusAtom, (optic) => optic.prop("score")),
  point: focusAtom(typingStatusAtom, (optic) => optic.prop("point")),
  timeBonus: atom((get) => {
    const timeBonus = get(focusAtom(typingStatusAtom, (optic) => optic.prop("timeBonus")));
    return timeBonus === 0 ? "" : `+${String(timeBonus)}`;
  }),
  type: focusAtom(typingStatusAtom, (optic) => optic.prop("type")),
  kpm: focusAtom(typingStatusAtom, (optic) => optic.prop("kpm")),
  miss: focusAtom(typingStatusAtom, (optic) => optic.prop("miss")),
  lost: focusAtom(typingStatusAtom, (optic) => optic.prop("lost")),
  rank: focusAtom(typingStatusAtom, (optic) => optic.prop("rank")),
  line: focusAtom(typingStatusAtom, (optic) => optic.prop("line")),
};
export const useTypingStatusState = () => useAtomValue(typingStatusAtom);
export const getTypingStatus = () => store.get(typingStatusAtom);

export const setTypingStatus = (update: SetStateAction<TypingStatus>) => store.set(typingStatusAtom, update);

export const resetTypingStatus = () => {
  store.set(typingStatusAtom, RESET);
  const map = getBuiltMap();
  setTypingStatus((prev) => ({ ...prev, line: map?.typingLineIndexes.length ?? 0 }));

  const ranking = getRankingData();
  setTypingStatus((prev) => ({ ...prev, rank: ranking.length + 1 }));
};

interface StatusCellProps {
  label: LabelType;
}

export const StatusCell = ({ label }: StatusCellProps) => {
  const atom = typingStatusViewAtoms[label];

  return (
    <div
      id={label}
      className={cn(
        "group min-w-0 rounded-lg border border-border/60 bg-background/45 px-2 py-4 transition-colors md:px-3 md:py-3",
        (label === "score" || label === "kpm") && "border-primary/25 bg-primary/[0.045]",
      )}
    >
      <div
        className={cn(
          "status-label mb-1 truncate font-mono text-3xl font-semibold tracking-[0.14em] text-muted-foreground md:text-[10px]",
          label === "kpm" && "text-primary-light",
        )}
      >
        {label}
      </div>
      <div className="value min-w-0 truncate text-5xl font-bold tabular-nums text-foreground md:text-3xl">
        {label === "point" ? (
          <>
            <uncontrolled.span atomStore={store}>{typingStatusViewAtoms.point}</uncontrolled.span>
            <uncontrolled.small className="ml-1 text-2xl font-semibold text-success md:text-xs" atomStore={store}>
              {typingStatusViewAtoms.timeBonus}
            </uncontrolled.small>
          </>
        ) : (
          <uncontrolled.span atomStore={store}>{atom}</uncontrolled.span>
        )}
      </div>
      <div
        id="status_underline"
        className="mt-2 h-0.5 w-full shrink-0 bg-gradient-to-r from-primary/65 via-border/50 to-transparent"
        aria-hidden={true}
      />
    </div>
  );
};
