import type { sound as PixiSound } from "@pixi/sound";
import { useEffect } from "react";
import { getIsMobileDevice } from "@/store/user-agent";
import { getVolume } from "@/store/volume";
import type { TypingOptions } from "../tabs/setting/popover";
import { getTypingOptions } from "../tabs/setting/popover";

const manifest = [
  { alias: "type", src: "/wav/type.wav" },
  { alias: "typeCompleted", src: "/wav/type-completed.wav" },
  { alias: "miss", src: "/wav/miss.wav" },
] as const;

let sound: typeof PixiSound | null = null;
let soundModulePromise: Promise<typeof PixiSound> | null = null;

type SoundAlias = (typeof manifest)[number]["alias"];
type SoundOptions = Pick<TypingOptions, "typeSound" | "missSound" | "completedTypeSound">;

const getSoundModule = () => {
  if (sound) return Promise.resolve(sound);
  if (!soundModulePromise) {
    soundModulePromise = import("@pixi/sound")
      .then((module) => {
        module.sound.disableAutoPause = true;
        sound = module.sound;
        return module.sound;
      })
      .catch((error: unknown) => {
        soundModulePromise = null;
        throw error;
      });
  }
  return soundModulePromise;
};

const loadSoundAliases = async (aliases: readonly SoundAlias[]) => {
  const loaded = await getSoundModule();

  for (const alias of aliases) {
    if (loaded.exists(alias)) continue;
    const entry = manifest.find((item) => item.alias === alias);
    if (entry) loaded.add(alias, { url: entry.src, preload: true });
  }

  return loaded;
};

export const triggerTypeSound = () => {
  if (getTypingOptions().typeSound) playSound("type");
};

export const triggerTypeCompletedSound = () => {
  const options = getTypingOptions();
  if (options.completedTypeSound) {
    playSound("typeCompleted");
  } else if (options.typeSound) {
    playSound("type");
  }
};

export const triggerMissSound = () => {
  if (getTypingOptions().missSound) playSound("miss");
};

export const iosActiveSound = () => {
  if (!sound) return;
  for (const { alias } of manifest) {
    if (sound.exists(alias)) {
      void sound.play(alias, { volume: 0 });
    }
  }
};

export const useLoadSoundEffects = (options: SoundOptions) => {
  const { typeSound, missSound, completedTypeSound } = options;

  useEffect(() => {
    const aliases: SoundAlias[] = [];
    if (typeSound) aliases.push("type");
    if (completedTypeSound) aliases.push("typeCompleted");
    if (missSound) aliases.push("miss");
    if (aliases.length > 0) {
      void loadSoundAliases(aliases).catch(() => {
        // 音声が使えない環境でもタイピング自体は継続できる。
      });
    }
  }, [typeSound, missSound, completedTypeSound]);
};

export const playSound = (alias: SoundAlias) => {
  const volume = getSoundVolume();
  if (sound?.exists(alias)) {
    void sound.play(alias, { volume });
    return;
  }

  void loadSoundAliases([alias])
    .then((loaded) => loaded.play(alias, { volume }))
    .catch(() => {
      // 音声が使えない環境でもタイピング自体は継続できる。
    });
};

const getSoundVolume = () => {
  const isMobile = getIsMobileDevice();
  return (isMobile ? 100 : getVolume()) / 100;
};
