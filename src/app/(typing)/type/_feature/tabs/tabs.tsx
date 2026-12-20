"use client";
import { useAtomValue } from "jotai/react";
import { atom } from "jotai/vanilla";
import { useTranslations } from "next-intl";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/ui/tabs";
import { store } from "../atoms/store";
import { MapActionIconButtons } from "./action-buttons";
import { RankingTableCard } from "./ranking/ranking-card";
import { StatusCard } from "./typing-status/status-card";

const TAB_NAMES = ["status", "ranking"] as const;
const tabNameAtom = atom<(typeof TAB_NAMES)[number]>("ranking");
export const setTabName = (value: (typeof TAB_NAMES)[number]) => store.set(tabNameAtom, value);
export const resetTabName = () => store.set(tabNameAtom, "ranking");

interface TabsAreaProps {
  className?: string;
}

export const TabsArea = ({ className }: TabsAreaProps) => {
  const tabName = useAtomValue(tabNameAtom);

  return (
    <Tabs
      value={tabName}
      onValueChange={(value) => setTabName(value as (typeof TAB_NAMES)[number])}
      className={className}
      id="tabs-area"
    >
      <TabLists />
      <TabsContent keepMounted value="status" className="tab-card mt-2">
        <StatusCard className="h-80 md:h-56" />
      </TabsContent>

      <TabsContent value="ranking" className="tab-card mt-2">
        <RankingTableCard className="h-80 md:h-56" />
      </TabsContent>
    </Tabs>
  );
};

const TabLists = () => {
  const t = useTranslations("typing.tabs");
  return (
    <TabsList variant="underline" className="h-32 w-full select-none border-b border-border/60 bg-transparent px-2 md:h-10">
      {TAB_NAMES.map((name) => (
        <TabsTrigger
          variant="underline"
          className="flex h-full max-w-48 flex-1 items-center justify-center px-3 text-5xl font-semibold transition-colors md:text-sm"
          key={name}
          value={name}
          onFocus={(e) => e.target.blur()}
        >
          {t(name)}
        </TabsTrigger>
      ))}

      <MapActionIconButtons className="ml-auto h-auto md:h-9" />
    </TabsList>
  );
};
