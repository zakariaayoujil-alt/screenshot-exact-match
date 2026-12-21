import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";

import { media } from "@/lib/assets";
import { useAuth } from "@/lib/auth";
import { settingsQuery } from "@/lib/data";
import { useI18n } from "@/lib/i18n";

const linkClass = "inline-flex min-h-9 items-center text-sm text-muted-foreground transition-colors hover:text-foreground";

export function SiteFooter() {
  const { t } = useI18n();
  const { user, isStaff } = useAuth();
  const { data: settings } = useQuery(settingsQuery);

  return (
    <footer
      className="relative border-t border-border bg-cover bg-center"
      style={{ backgroundImage: `url(${media.darkTexture})` }}
    >
      <div className="bg-background/70">
        <div className="mx-auto grid max-w-[1400px] gap-12 px-5 py-16 pb-28 md:grid-cols-[1.4fr_1fr_1fr_1fr] lg:px-10">
          <div>
            <div className="flex items-center gap-4">
              <img src={media.masksLogo} alt="" width={56} height={56} loading="lazy" className="size-14" />
              <p className="font-display text-lg tracking-[0.2em] uppercase">{t.brand.name}</p>
            </div>
            <p className="mt-5 font-display text-sm tracking-[0.12em] text-gold">{t.brand.slogan}</p>
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-muted-foreground">{t.home.lead}</p>
          </div>
          <nav aria-label={t.footer.explore}>
            <p className="eyebrow text-foreground">{t.footer.explore}</p>
            <ul className="mt-4">
              <li><Link to="/discover" className={linkClass}>{t.nav.discover}</Link></li>
              <li><Link to="/theatre" className={linkClass}>{t.nav.theatre}</Link></li>
              <li><Link to="/music" className={linkClass}>{t.nav.music}</Link></li>
              <li><Link to="/events" className={linkClass}>{t.nav.events}</Link></li>
              <li><Link to="/about" className={linkClass}>{t.nav.about}</Link></li>
            </ul>
          </nav>
          <nav aria-label={t.footer.community}>
            <p className="eyebrow text-foreground">{t.footer.community}</p>
            <ul className="mt-4">
              <li><Link to="/join" className={linkClass}>{t.home.communityJoin}</Link></li>
              <li><Link to="/submit" className={linkClass}>{t.home.communitySubmit}</Link></li>
              {settings?.instagram_url && (
                <li>
                  <a href={settings.instagram_url} target="_blank" rel="noreferrer noopener" className={linkClass}>
                    {t.footer.instagram}
                  </a>
                </li>
              )}
              {settings?.contact_email && (
                <li>
                  <a href={`mailto:${settings.contact_email}`} className={linkClass}>
                    {settings.contact_email}
                  </a>
                </li>
              )}
            </ul>
          </nav>
          <nav aria-label={t.footer.shop}>
            <p className="eyebrow text-foreground">{t.footer.shop}</p>
            <ul className="mt-4">
              <li><Link to="/shop" className={linkClass}>{t.home.collectionAll}</Link></li>
              <li><Link to="/cart" className={linkClass}>{t.nav.cart}</Link></li>
            </ul>
          </nav>
        </div>
        <div className="border-t border-border">
          <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-3 px-5 py-5 pb-24 text-xs text-muted-foreground sm:pb-5 lg:px-10">
            <p>
              © {new Date().getFullYear()} {t.brand.name}. {t.footer.rights}
            </p>
            {user && isStaff ? (
              <Link to="/admin" className="min-h-9 content-center hover:text-foreground">{t.nav.dashboard}</Link>
            ) : (
              <Link to="/auth" className="min-h-9 content-center hover:text-foreground">{t.nav.signIn}</Link>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
}
