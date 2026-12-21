import { createFileRoute, Link } from "@tanstack/react-router";

import { Container, PageTitle } from "@/components/site/parts";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/community")({
  head: () => ({
    meta: seo("Community", "Three ways to belong to Teatro Del Alma: ENSA members, student members and global members."),
  }),
  component: Community,
});

function Community() {
  const { t } = useI18n();
  const types = [t.join.types.ensa, t.join.types.student, t.join.types.global];
  return (
    <Container className="pb-24 lg:pb-32">
      <PageTitle title={t.home.communityTitle} lead={t.community.lead} />
      <section className="grid gap-10 border-t border-foreground/30 pt-12 lg:grid-cols-[1fr_2fr] lg:gap-24 lg:pt-16">
        <h2 className="eyebrow text-gold">{t.community.membershipTitle}</h2>
        <div>
          <ol className="divide-y divide-border border-b border-border">
            {types.map((m, i) => (
              <li key={m.title} className="grid grid-cols-[3rem_minmax(0,1fr)] items-baseline gap-y-2 py-7 first:pt-0 sm:grid-cols-[3rem_minmax(0,1fr)_minmax(0,1fr)] sm:gap-x-8">
                <span className="eyebrow text-gold">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="text-2xl uppercase lg:text-3xl">{m.title}</h3>
                <p className="col-start-2 text-sm leading-relaxed text-muted-foreground sm:col-start-3">{m.body}</p>
              </li>
            ))}
          </ol>
          <div className="mt-12 flex flex-wrap gap-4">
            <Button asChild size="lg">
              <Link to="/join">{t.community.apply}</Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link to="/submit">{t.community.submit}</Link>
            </Button>
          </div>
        </div>
      </section>
    </Container>
  );
}
