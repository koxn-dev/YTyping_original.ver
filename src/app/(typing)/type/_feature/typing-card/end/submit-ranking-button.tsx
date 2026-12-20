"use client";
import { Trophy } from "lucide-react";
import { useTranslations } from "next-intl";

import { type BuiltMap, getBuiltMap } from "@/app/(typing)/type/_feature/atoms/built-map";
import {
  getAttemptLineResults,
  getLineResults,
} from "@/app/(typing)/type/_feature/atoms/line-results";
import { getORPCErrorCode } from "@/orpc/error";
import { Button } from "@/ui/button";
import { confirmDialog } from "@/ui/confirm-dialog";
import { toast } from "@/ui/toast";
import type { TypingLineResult } from "@/validator/result/result";
import { getTypingSubstatus, type TypingSubstatus } from "../../atoms/substatus";
import { getMapId } from "../../provider";
import { getTypingOptions, type TypingOptions } from "../../tabs/setting/popover";
import { setTabName } from "../../tabs/tabs";
import { getTypingStatus, type TypingStatus } from "../../tabs/typing-status/status-cell";
import { useRegisterRankingMutation } from "./register-ranking";

interface RegisterRankingButtonProps {
  isScoreUpdated: boolean;
  disabled: boolean;
  onSuccess: () => void;
}

export const RegisterRankingButton = ({ isScoreUpdated, disabled, onSuccess }: RegisterRankingButtonProps) => {
  const t = useTranslations("typing.end");
  const registerRanking = useRegisterRankingMutation({
    onSuccess: async () => {
      onSuccess();
      setTabName("ranking");
      toast.success(t("registered"));
    },
    onError: (error) => {
      const errorCode = getORPCErrorCode(error);
      if (errorCode === "FORBIDDEN" || errorCode === "CONFLICT") {
        toast.error(t("registerFailed"), { description: error.message });
        return;
      }
      toast.error(t("registerFailed"));
    },
  });

  const handleClick = async () => {
    const mapId = getMapId();
    const builtMap = getBuiltMap();
    if (!mapId || !builtMap) return;

    const isConfirmed = isScoreUpdated
      ? true
      : await confirmDialog.warning({
          title: t("notUpdated"),
          description: t("notUpdatedDescription"),
          confirmLabel: t("registerLabel"),
        });

    if (isConfirmed) {
      const typingSubStatus = getTypingSubstatus();
      const lineResults = getLineResults();
      const runLineResults = getAttemptLineResults();
      const typingStatus = getTypingStatus();
      const typingOptions = getTypingOptions();

      registerRanking.mutate({
        mapId,
        mapUpdatedAt: builtMap.updatedAt,
        status: buildResultData(typingSubStatus, runLineResults, typingStatus, builtMap, typingOptions),
        lineResults,
        runLineResults,
      });
    }
  };

  return (
    <Button
      size="4xl"
      variant="default"
      className="h-40 w-full gap-2 px-5 text-4xl font-bold shadow-md shadow-primary/15 md:h-12 md:w-auto md:min-w-48 md:text-sm"
      disabled={disabled}
      loading={registerRanking.isPending}
      onClick={handleClick}
    >
      <Trophy className="size-8 md:size-4" aria-hidden="true" />
      {disabled ? t("registerDone") : t("register")}
    </Button>
  );
};

const buildResultData = (
  typingSubStatus: TypingSubstatus,
  runLineResults: TypingLineResult[],
  typingStatus: TypingStatus,
  builtMap: BuiltMap,
  typingOptions: TypingOptions,
) => {
  const {
    totalTypeTime,
    kanaToRomaConvertCount,
    clearRate,
    romaType,
    kanaType,
    flickType,
    englishType,
    spaceType,
    symbolType,
    numType,
    maxCombo,
  } = typingSubStatus;
  const totalLatency = getTotalLatency(runLineResults);
  const minPlaySpeed = Math.min(...runLineResults.flatMap(({ status }) => (status?.typingTime ? [status.speed] : [])));
  const rkpmTime = totalTypeTime - totalLatency;

  return {
    score: typingStatus.score,
    rkpm: Math.floor((typingStatus.type / rkpmTime) * 60),
    kpm: typingStatus.kpm,
    miss: typingStatus.miss,
    lost: typingStatus.lost,
    romaType,
    kanaType,
    flickType,
    englishType,
    spaceType,
    symbolType,
    numType,
    maxCombo,
    minPlaySpeed,
    kanaToRomaKpm: Math.floor((kanaToRomaConvertCount / totalTypeTime) * 60),
    kanaToRomaRkpm: Math.floor((kanaToRomaConvertCount / rkpmTime) * 60),
    clearRate: Number(Math.max(0, clearRate).toFixed(1)),
    isCaseSensitive: !!builtMap?.hasAlphabet && (builtMap.isCaseSensitive || typingOptions.isCaseSensitive),
  };
};

const getTotalLatency = (lineResults: TypingLineResult[]) =>
  lineResults.reduce((acc, { types }) => acc + (types[0]?.time ?? 0), 0);
