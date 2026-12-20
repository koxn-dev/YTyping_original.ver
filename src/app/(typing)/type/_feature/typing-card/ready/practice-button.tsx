import { useQueryClient } from "@tanstack/react-query";
import { Play } from "lucide-react";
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
    <Button variant="default" className="h-auto min-h-14 w-full gap-2 px-6 py-3 text-base font-bold shadow-md shadow-primary/15 transition-transform hover:-translate-y-0.5 sm:w-auto sm:min-w-44" onClick={handleClick}>
      <Play className="size-4 fill-current" aria-hidden="true" />
      {t("practiceStart")}
    </Button>
  );
};
