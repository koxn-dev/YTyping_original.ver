"use client";
import { Hand, Keyboard, Languages } from "lucide-react";
import type { InputMode } from "lyrics-typing-engine";
import { useTranslations } from "next-intl";
import { setReadyInputMode, useReadyInputMode } from "@/store/ready-input-mode";
import { RadioCard, RadioGroup } from "@/ui/radio-group/radio-group";
import { cn } from "@/utils/cn";

const MODE_ICONS = {
  roma: Keyboard,
  kana: Languages,
  flick: Hand,
} as const;

export const ReadyInputModeRadioCards = () => {
  const t = useTranslations("typing.ready");
  const options: { value: InputMode; label: string }[] = [
    { value: "roma", label: t("modeRoma") },
    { value: "kana", label: t("modeKana") },
    { value: "flick", label: t("modeFlick") },
  ];

  const readyInputMode = useReadyInputMode();

  return (
    <RadioGroup
      value={readyInputMode}
      onValueChange={(value) => setReadyInputMode(value)}
      className="grid w-full grid-cols-3 gap-2"
    >
      {options.map((option) => {
        const isSelected = readyInputMode === option.value;
        const Icon = MODE_ICONS[option.value];

        return (
          <RadioCard
            key={option.value}
            value={option.value}
            disabled={false}
            className={cn(
              "flex min-h-24 cursor-pointer select-none flex-col items-center justify-center gap-2 rounded-lg border px-2 py-4 text-base font-bold shadow-sm transition-[background-color,border-color,color,box-shadow] duration-150 md:min-h-20 md:text-lg",
              isSelected
                ? "border-primary bg-primary/10 text-foreground shadow-[inset_0_0_0_1px_var(--color-primary),0_8px_20px_-16px_var(--color-primary)]"
                : "border-border/70 bg-background/40 text-muted-foreground hover:border-primary/50 hover:bg-primary/5 hover:text-foreground",
            )}
          >
            <Icon className={cn("size-5", isSelected ? "text-primary-light" : "opacity-70")} aria-hidden="true" />
            <span>{option.label}</span>
            <span className="font-mono text-[9px] font-medium tracking-[0.18em] opacity-60">{option.value.toUpperCase()}</span>
          </RadioCard>
        );
      })}
    </RadioGroup>
  );
};
