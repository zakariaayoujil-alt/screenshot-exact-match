import { createFileRoute, Link } from "@tanstack/react-router";

import { Container, PageHero } from "@/components/site/parts";
import { Button } from "@/components/ui/button";
import { bureau, media } from "@/lib/assets";
import { useI18n } from "@/lib/i18n";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: seo("About", "The story, philosophy, mission and international ambition of Theatro Del Alma, a creative family and independent artistic brand."),
  }),
  component: About,
});

function About() {
  const { t } = useI18n();
  return (
    <>
      <PageHero image={media.riadCourtyard} eyebrow={t.about.eyebrow} title={t.about.title} />

      <Container className="grid gap-10 py-20 lg:grid-cols-[1fr_2fr] lg:gap-24 lg:py-28">
        <h2 className="text-3xl uppercase lg:text-4xl">{t.about.storyTitle}</h2>
        <p className="text-xl font-light leading-relaxed text-foreground/90 sm:text-2xl lg:text-[1.7rem] lg:leading-[1.5]">{t.about.story}</p>
      </Container>

      <section className="border-y border-border bg-card">
        <Container className="grid lg:grid-cols-2">
          <div className="border-border py-16 lg:border-r lg:py-24 lg:pr-20">
            <p className="eyebrow text-gold">01</p>
            <h2 className="mt-4 text-3xl uppercase">{t.about.missionTitle}</h2>
            <p className="mt-6 text-lg leading-relaxed text-foreground/85">{t.about.mission}</p>
          </div>
          <div className="border-t border-border py-16 lg:border-t-0 lg:py-24 lg:pl-20">
            <p className="eyebrow text-gold">02</p>
            <h2 className="mt-4 text-3xl uppercase">{t.about.visionTitle}</h2>
            <p className="mt-6 text-lg leading-relaxed text-foreground/85">{t.about.vision}</p>
          </div>
        </Container>
      </section>

      <Container className="grid gap-12 py-20 lg:grid-cols-[2fr_3fr] lg:gap-24 lg:py-28">
        <div>
          <h2 className="text-3xl uppercase lg:text-4xl">{t.about.philosophyTitle}</h2>
          <img src={media.teamPoster} alt="" loading="lazy" className="mt-10 hidden aspect-[3/4] w-3/4 object-cover shadow-stage lg:block" />
        </div>
        <ol className="divide-y divide-border border-y border-border">
          {t.about.philosophy.map((line, i) => (
            <li key={line} className="grid grid-cols-[3rem_1fr] items-baseline py-6">
              <span className="eyebrow text-gold">{String(i + 1).padStart(2, "0")}</span>
              <span className="font-display text-xl sm:text-2xl">{line}</span>
            </li>
          ))}
        </ol>
      </Container>

      <section className="border-t border-border py-20 lg:py-28">
        <Container>
          <h2 className="max-w-2xl text-3xl uppercase lg:text-4xl">{t.about.worldsTitle}</h2>
          <ul className="mt-12 grid gap-px bg-border sm:grid-cols-2 lg:grid-cols-4">
            {t.about.worlds.map((w, i) => (
              <li key={w.title} className="bg-background p-7 lg:p-9">
                <span className="eyebrow text-gold">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="mt-5 text-xl uppercase">{w.title}</h3>
                <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{w.body}</p>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <section className="bg-cover bg-center" style={{ backgroundImage: `url(${media.darkTexture})` }}>
        <Container className="py-20 lg:py-28">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-2xl">
              <h2 className="text-3xl uppercase lg:text-4xl">{t.about.bureauTitle}</h2>
              <p className="mt-4 text-base text-muted-foreground">{t.about.bureauIntro}</p>
            </div>
          </div>
          <ul className="mt-12 grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 lg:grid-cols-5 lg:gap-x-6">
            {bureau.map((m) => (
              <li key={m.name}>
                <img src={m.image} alt="" loading="lazy" className="aspect-[3/4] w-full object-cover" />
                <p className="mt-4 font-display text-lg tracking-[0.06em]">{m.name}</p>
                <p className="mt-1 text-xs uppercase tracking-[0.16em] text-gold" lang="fr">{m.role}</p>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <Container className="grid items-center gap-8 py-20 md:grid-cols-[2fr_1fr] lg:py-28">
        <div>
          <h2 className="text-3xl uppercase lg:text-4xl">{t.about.communityTitle}</h2>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-foreground/85">{t.about.community}</p>
        </div>
        <div className="md:justify-self-end">
          <Button asChild size="lg"><Link to="/join">{t.about.join}</Link></Button>
        </div>
      </Container>
    </>
  );
}
