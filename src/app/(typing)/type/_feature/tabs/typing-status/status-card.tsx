import { CardWithContent } from "@/ui/card";
import { cn } from "@/utils/cn";
import { StatusCell } from "./status-cell";

export type LabelType = "score" | "type" | "kpm" | "rank" | "point" | "miss" | "lost" | "line";

const STATUS_LABELS: LabelType[] = ["score", "type", "kpm", "rank", "point", "miss", "lost", "line"];

export const StatusCard = ({ className }: { className: string }) => {
  return (
    <CardWithContent
      id="tab-status-card"
      className={{
        card: cn("tab-card", className),
        cardContent: "my-auto grid grid-cols-4 gap-2 overflow-hidden px-3 py-3 font-mono sm:gap-3 sm:px-5",
      }}
    >
      {STATUS_LABELS.map((label) => (
        <StatusCell key={label} label={label} />
      ))}
    </CardWithContent>
  );
};
