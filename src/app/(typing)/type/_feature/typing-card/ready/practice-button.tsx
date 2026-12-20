import { useQueryClient } from "@tanstack/react-query";
import { Dumbbell } from "lucide-react";
import { useTranslations } from "next-intl";
import { getBuiltMap, useBuiltMapState } from "@/app/(typing)/type/_feature/atoms/built-map";
import { playYTPlayer, primeYTPlayerForMobilePlayback } from "@/app/(typing)/type/_feature/atoms/youtube-player";
import { iosActiveSound } from "@/app/(typing)/type/_feature/lib/sound-effect";
import { recalculateStatusFromResults } from "@/app/(typing)/type/_feature/typing-card/playing/update-status/recalc-from-results";
import { getSession } from "@/auth/client";
import { orpc } from "@/orpc/provider";
import { Button } from "@/ui/button";
import { overlay } from "@/ui/overlay";
import { setInitialLineResults } from "../../atoms/line-results";
import { getMapId } from "../../provider";
import { getRankingMyResult } from "../../tabs/ranking/get-ranking-result";
import { getScene, setScene } from "../typing-card";

export const ReadyPracticeButton = () => {
  const t = useTranslations("typing.ready");
  const map = useBuiltMapState();
  const queryClient = useQueryClient();

  const handleClick = async () => {
    if (map) {
      iosActiveSound();
      primeYTPlayerForMobilePlayback();
      overlay.loading(t("loadingResult"));
      setScene("practice");
      const mapId = getMapId();
      const session = getSession();
      const resultId = mapId && session ? getRankingMyResult({ mapId, session })?.id : null;

      try {
        if (resultId) {
          const resultData = await queryClient.ensureQueryData(
            orpc.result.getJsonById.queryOptions({ input: { resultId } }),
          );
          setInitialLineResults(resultData);
        }
      } finally {
        overlay.hide();
        playYTPlayer();
        const map = getBuiltMap();
        const scene = getScene();
        if (map && scene === "practice") {
          recalculateStatusFromResults({ count: map.lines.length - 1, updateType: "lineUpdate" });
        }
      }
    }
  };

  return (
    <Button
      size="4xl"
      variant="outline"
      className="h-40 w-full gap-2 px-5 text-4xl font-semibold md:h-12 md:text-sm"
      disabled={!map}
      onClick={handleClick}
    >
      <Dumbbell className="size-8 md:size-4" aria-hidden="true" />
      {t("practiceStart")}
    </Button>
  );
};
