import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";

import { Container, PageHero } from "@/components/site/parts";
import { bureau, media } from "@/lib/assets";
import { settingsQuery } from "@/lib/data";
import { useI18n } from "@/lib/i18n";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: seo("About", "The story, philosophy and vision of Teatro Del Alma, a creative family and independent artistic brand."),
  }),
  component: About,
});

const sectionTitle = "eyebrow text-gold";

function About() {
  const { t } = useI18n();
  const { data: settings } = useQuery(settingsQuery);
  const hasContact = Boolean(settings?.contact_email || settings?.instagram_url);

  return (
    <>
      <PageHero image={media.riadCourtyard} eyebrow={t.about.eyebrow} title={t.about.title} />

      <Container>
        <section id="story" className="grid scroll-mt-24 gap-8 py-20 lg:grid-cols-[1fr_2fr] lg:gap-24 lg:py-28">
          <h2 className={sectionTitle}>{t.about.storyTitle}</h2>
          <p className="text-2xl font-light leading-relaxed text-foreground/90 lg:text-[1.9rem] lg:leading-[1.45]">{t.about.story}</p>
        </section>

        <section id="philosophy" className="grid scroll-mt-24 gap-8 border-t border-border py-20 lg:grid-cols-[1fr_2fr] lg:gap-24 lg:py-28">
          <h2 className={sectionTitle}>{t.about.philosophyTitle}</h2>
          <ol className="divide-y divide-border">
            {t.about.philosophy.map((line, i) => (
              <li key={line} className="grid grid-cols-[3rem_minmax(0,1fr)] items-baseline py-5 first:pt-0 last:pb-0">
                <span className="eyebrow text-muted-foreground">{String(i + 1).padStart(2, "0")}</span>
                <span className="font-display text-xl sm:text-2xl lg:text-3xl">{line}</span>
              </li>
            ))}
          </ol>
        </section>
      </Container>

      <section id="vision" className="scroll-mt-24 bg-card">
        <Container className="py-24 text-center lg:py-32">
          <h2 className={sectionTitle}>{t.about.visionTitle}</h2>
          <p className="mx-auto mt-8 max-w-4xl font-display text-2xl leading-snug sm:text-3xl lg:text-[2.6rem] lg:leading-[1.3]">{t.about.vision}</p>
        </Container>
      </section>

      <Container>
        <section className="grid gap-8 py-20 lg:grid-cols-[1fr_2fr] lg:gap-24 lg:py-28">
          <h2 className={sectionTitle}>{t.about.bureauTitle}</h2>
          <ul className="grid gap-x-12 sm:grid-cols-2">
            {bureau.map((m) => (
              <li key={m.name} className="flex items-baseline justify-between gap-6 border-b border-border py-4">
                <span className="font-display text-lg tracking-[0.06em]">{m.name}</span>
                <span className="text-right text-xs uppercase tracking-[0.16em] text-muted-foreground" lang="fr">{m.role}</span>
              </li>
            ))}
          </ul>
        </section>

        {hasContact && (
          <section id="contact" className="grid scroll-mt-24 gap-8 border-t border-border py-20 lg:grid-cols-[1fr_2fr] lg:gap-24">
            <h2 className={sectionTitle}>{t.footer.contact}</h2>
            <ul className="space-y-3 font-display text-xl sm:text-2xl">
              {settings?.contact_email && (
                <li>
                  <a href={`mailto:${settings.contact_email}`} className="link-draw break-all hover:text-gold">{settings.contact_email}</a>
                </li>
              )}
              {settings?.instagram_url && (
                <li>
                  <a href={settings.instagram_url} target="_blank" rel="noreferrer noopener" className="link-draw hover:text-gold">{t.footer.instagram}</a>
                </li>
              )}
            </ul>
          </section>
        )}
      </Container>
    </>
  );
}
