"use client";
import { Check, Hand, Keyboard, Languages } from "lucide-react";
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
              "relative flex min-h-36 cursor-pointer select-none flex-col items-center justify-center gap-2 rounded-lg border px-2 py-4 text-4xl font-bold transition-[background-color,border-color,color,box-shadow,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 active:scale-[0.98] md:min-h-20 md:text-lg",
              isSelected
                ? "border-primary bg-primary/10 text-foreground shadow-[inset_0_0_0_1px_var(--color-primary),0_8px_20px_-16px_var(--color-primary)]"
                : "border-border/70 bg-background/40 text-muted-foreground hover:border-primary/50 hover:bg-primary/5 hover:text-foreground",
            )}
          >
            {isSelected && (
              <span className="absolute top-2 right-2 inline-flex size-7 items-center justify-center rounded-full bg-primary text-primary-foreground">
                <Check className="size-5 md:size-2.5" strokeWidth={3} aria-hidden="true" />
              </span>
            )}
            <Icon className={cn("size-10 md:size-5", isSelected ? "text-primary-light" : "opacity-70")} aria-hidden="true" />
            <span>{option.label}</span>
            <span className="font-mono text-2xl font-medium tracking-[0.18em] opacity-60 md:text-[9px]">{option.value.toUpperCase()}</span>
          </RadioCard>
        );
      })}
    </RadioGroup>
  );
};
