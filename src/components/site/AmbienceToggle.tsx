import { useCallback, useEffect, useRef, useState } from "react";

import { media } from "@/lib/assets";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const VOLUME = 0.35;
const FADE_IN_MS = 2400;
const FADE_OUT_MS = 700;
const STORAGE_KEY = "tda-ambience";
/** Sent by a film on the page when it starts (detail true) and stops (detail false). */
export const FILM_EVENT = "tda:film";

/**
 * The oud ambience. It sits in the header, which never unmounts, so the track keeps playing
 * between pages. It starts by itself where the browser allows sound, otherwise on the visitor's
 * first click or key press. A visitor who switches it off is not played to again.
 */
export function AmbienceToggle({ className }: { className?: string }) {
  const { t } = useI18n();
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const fadeRef = useRef<number | null>(null);
  const autoRef = useRef(true);
  /** True while the homepage film plays: the ambience stays silent under it. */
  const heldRef = useRef(false);
  const [playing, setPlaying] = useState(false);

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

  const start = useCallback(async (): Promise<boolean> => {
    const audio = audioRef.current;
    if (!audio || heldRef.current) return false;
    try {
      if (audio.paused) audio.volume = 0;
      await audio.play();
      if (heldRef.current) {
        audio.pause();
        return false;
      }
      setPlaying(true);
      fadeTo(VOLUME, FADE_IN_MS);
      return true;
    } catch {
      return false;
    }
  }, [fadeTo]);

  useEffect(() => {
    const path = window.location.pathname;
    const staffPage = path.startsWith("/admin") || path.startsWith("/auth") || path.startsWith("/reset-password");
    if (staffPage || window.localStorage.getItem(STORAGE_KEY) === "off") {
      autoRef.current = false;
      return;
    }
    const onInteract = (e: Event) => {
      if (!autoRef.current) return;
      if (e.target instanceof Node && buttonRef.current?.contains(e.target)) return;
      void start().then((ok) => {
        if (ok) stop();
      });
    };
    const stop = () => {
      autoRef.current = false;
      window.removeEventListener("click", onInteract);
      window.removeEventListener("keydown", onInteract);
    };
    window.addEventListener("click", onInteract);
    window.addEventListener("keydown", onInteract);
    void start().then((ok) => {
      if (ok) stop();
    });
    return () => {
      window.removeEventListener("click", onInteract);
      window.removeEventListener("keydown", onInteract);
      stopFade();
    };
  }, [start, stopFade]);

  useEffect(() => {
    let resume = false;
    const onFilm = (e: Event) => {
      const audio = audioRef.current;
      if (!audio || !(e instanceof CustomEvent)) return;
      const on = e.detail === true;
      heldRef.current = on;
      if (on) {
        if (!audio.paused) {
          resume = true;
          setPlaying(false);
          fadeTo(0, FADE_OUT_MS, () => audio.pause());
        }
      } else if (resume) {
        resume = false;
        void start();
      }
    };
    window.addEventListener(FILM_EVENT, onFilm);
    return () => window.removeEventListener(FILM_EVENT, onFilm);
  }, [fadeTo, start]);

  const toggle = () => {
    const audio = audioRef.current;
    if (!audio) return;
    autoRef.current = false;
    if (playing) {
      setPlaying(false);
      window.localStorage.setItem(STORAGE_KEY, "off");
      fadeTo(0, FADE_OUT_MS, () => audio.pause());
      return;
    }
    window.localStorage.removeItem(STORAGE_KEY);
    void start();
  };

  return (
    <>
      <audio ref={audioRef} src={media.ambience} loop preload="none" />
      <button
        ref={buttonRef}
        type="button"
        onClick={toggle}
        aria-label={playing ? t.player.pause : t.player.play}
        aria-pressed={playing}
        title={playing ? t.player.pause : t.player.play}
        className={cn(
          "inline-flex size-11 items-center justify-center transition-colors hover:text-gold",
          playing ? "text-gold" : "text-muted-foreground",
          className,
        )}
      >
        <span aria-hidden="true" className={cn("flex h-3.5 items-end gap-[3px]", playing && "eq-on")}>
          <span className="eq-bar" />
          <span className="eq-bar" />
          <span className="eq-bar" />
          <span className="eq-bar" />
        </span>
      </button>
    </>
  );
}
