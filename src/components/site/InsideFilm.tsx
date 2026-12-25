import { useEffect, useRef, useState } from "react";
import { Play } from "lucide-react";

import { FILM_EVENT } from "@/components/site/AmbienceToggle";
import { Container } from "@/components/site/parts";
import { Button } from "@/components/ui/button";
import { INSIDE_VIDEO_LENGTH, media } from "@/lib/assets";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const announce = (on: boolean) => {
  window.dispatchEvent(new CustomEvent(FILM_EVENT, { detail: on }));
};

/** "Behind the curtain": the club's own film, which loads only once the visitor asks to play it. */
export function InsideFilm() {
  const { t } = useI18n();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [started, setStarted] = useState(false);

  useEffect(() => () => announce(false), []);

  const play = () => {
    const video = videoRef.current;
    if (!video) return;
    setStarted(true);
    video.scrollIntoView({ block: "nearest", behavior: "smooth" });
    void video.play().catch(() => setStarted(false));
  };

  return (
    <section id="inside" className="scroll-mt-16 lg:scroll-mt-20 border-t border-border bg-linear-to-r from-primary/25 via-background to-background">
      <Container className="grid items-center gap-12 py-20 lg:grid-cols-[2fr_3fr] lg:gap-16 lg:py-28">
        <div>
          <p className="eyebrow flex items-center gap-3 text-gold">
            {t.home.insideEyebrow}
            <span aria-hidden="true" className="h-px w-10 bg-gold/70" />
          </p>
          <h2 className="mt-6 text-3xl leading-tight sm:text-4xl lg:text-5xl">
            {t.home.insideTitle}
            <br />
            Teatro Del Alma
          </h2>
          <span aria-hidden="true" className="mt-7 block h-0.5 w-14 bg-primary" />
          <p className="mt-7 max-w-sm text-lg font-light leading-relaxed text-foreground/85">{t.home.insideBody}</p>
          <Button variant="outline" size="lg" className="mt-9 border-gold/70" onClick={play}>
            <Play aria-hidden="true" className="fill-current" />
            {t.home.insideCta}
          </Button>
        </div>

        <div className="relative aspect-[4/5] border border-gold/50 bg-black shadow-stage sm:aspect-[16/10]">
          <video
            ref={videoRef}
            src={media.insideVideo}
            poster={media.insidePoster}
            preload="none"
            playsInline
            controls={started}
            aria-label={`${t.home.insideTitle} Teatro Del Alma`}
            onPlay={() => announce(true)}
            onPause={() => announce(false)}
            onEnded={() => {
              announce(false);
              setStarted(false);
              videoRef.current?.load();
            }}
            className={cn("absolute inset-0 size-full", started ? "object-contain" : "object-cover brightness-75")}
          />
          {!started && (
            <>
              <button
                type="button"
                onClick={play}
                aria-label={t.home.insidePlay}
                className="group absolute inset-0 flex items-center justify-center"
              >
                <span className="flex size-20 items-center justify-center rounded-full border-2 border-foreground/90 bg-black/50 text-foreground transition-colors group-hover:border-gold group-hover:text-gold sm:size-24">
                  <Play aria-hidden="true" className="ml-1 size-8 fill-current" />
                </span>
              </button>
              <span className="pointer-events-none absolute bottom-4 right-4 bg-black/80 px-2.5 py-1 text-sm tabular-nums">{INSIDE_VIDEO_LENGTH}</span>
            </>
          )}
        </div>
      </Container>
    </section>
  );
}
