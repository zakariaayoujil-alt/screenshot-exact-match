import { useCallback, useEffect, useRef, useState } from "react";
import { Pause, Play, Volume2 } from "lucide-react";

import { Slider } from "@/components/ui/slider";
import { media } from "@/lib/assets";
import { useI18n } from "@/lib/i18n";

const FADE_IN_MS = 1400;
const FADE_OUT_MS = 700;

/**
 * Lives in the root layout, so the music keeps playing while the visitor moves between pages.
 * It never starts by itself: the file is not even requested until Play is pressed.
 */
export function AmbiencePlayer() {
  const { t } = useI18n();
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const fadeRef = useRef<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const [volume, setVolume] = useState(0.5);
  const [showVolume, setShowVolume] = useState(false);

  const stopFade = useCallback(() => {
    if (fadeRef.current !== null) {
      window.cancelAnimationFrame(fadeRef.current);
      fadeRef.current = null;
    }
  }, []);

  const fadeTo = useCallback(
    (target: number, duration: number, done?: () => void) => {
      const audio = audioRef.current;
      if (!audio) return;
      stopFade();
      const from = audio.volume;
      const start = performance.now();
      const step = (now: number) => {
        const p = Math.min(1, (now - start) / duration);
        audio.volume = Math.min(1, Math.max(0, from + (target - from) * p));
        if (p < 1) {
          fadeRef.current = window.requestAnimationFrame(step);
        } else {
          fadeRef.current = null;
          done?.();
        }
      };
      fadeRef.current = window.requestAnimationFrame(step);
    },
    [stopFade],
  );

  useEffect(() => stopFade, [stopFade]);

  const toggle = async () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (playing) {
      setPlaying(false);
      fadeTo(0, FADE_OUT_MS, () => audio.pause());
      return;
    }
    try {
      audio.volume = 0;
      await audio.play();
      setPlaying(true);
      fadeTo(volume, FADE_IN_MS);
    } catch {
      setPlaying(false);
    }
  };

  const onVolume = (values: number[]) => {
    const v = values[0] ?? 0;
    setVolume(v);
    const audio = audioRef.current;
    if (audio && playing) {
      stopFade();
      audio.volume = v;
    }
  };

  return (
    <div
      className="fixed bottom-4 left-4 z-30 flex h-12 items-center gap-1 border border-border bg-card/95 px-1 sm:pr-3 shadow-stage backdrop-blur-sm"
      onMouseEnter={() => setShowVolume(true)}
      onMouseLeave={() => setShowVolume(false)}
    >
      <audio ref={audioRef} src={media.ambience} loop preload="none" />
      <button
        type="button"
        onClick={() => void toggle()}
        aria-label={playing ? t.player.pause : t.player.play}
        aria-pressed={playing}
        className="flex size-10 items-center justify-center text-gold transition-colors hover:text-foreground"
      >
        {playing ? <Pause className="size-4" /> : <Play className="size-4" />}
      </button>
      <span className="eyebrow text-[0.625rem] text-muted-foreground max-sm:sr-only">{t.player.label}</span>
      <button
        type="button"
        onClick={() => setShowVolume((v) => !v)}
        aria-label={t.player.volume}
        aria-expanded={showVolume}
        className="ml-1 flex size-10 items-center justify-center text-muted-foreground transition-colors hover:text-foreground"
      >
        <Volume2 className="size-4" />
      </button>
      {showVolume && (
        <Slider
          aria-label={t.player.volume}
          className="w-24"
          min={0}
          max={1}
          step={0.05}
          value={[volume]}
          onValueChange={onVolume}
        />
      )}
    </div>
  );
}
