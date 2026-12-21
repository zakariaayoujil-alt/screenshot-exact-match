import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";

import { media } from "@/lib/assets";
import { useAuth } from "@/lib/auth";
import { settingsQuery } from "@/lib/data";
import { useI18n } from "@/lib/i18n";

const linkClass =
  "link-draw inline-flex min-h-9 items-center text-[0.7rem] font-medium uppercase tracking-[0.22em] text-muted-foreground hover:text-foreground";

export function SiteFooter() {
  const { t } = useI18n();
  const { user, isStaff } = useAuth();
  const { data: settings } = useQuery(settingsQuery);

  return (
    <footer className="border-t border-border bg-cover bg-center" style={{ backgroundImage: `url(${media.darkTexture})` }}>
      <div className="mx-auto max-w-[1200px] px-5 lg:px-10">
        <div className="flex flex-col items-center gap-8 py-12 lg:flex-row lg:justify-between">
          <Link to="/" className="flex items-center gap-4" aria-label={t.brand.name}>
            <img src={media.masksLogo} alt="" width={48} height={48} loading="lazy" className="size-12" />
            <span>
              <span className="block font-display text-base tracking-[0.2em] uppercase">{t.brand.name}</span>
              <span className="mt-1 block font-display text-xs tracking-[0.12em] text-gold">{t.brand.slogan}</span>
            </span>
          </Link>
          <nav aria-label={t.footer.explore}>
            <ul className="flex flex-wrap justify-center gap-x-8 gap-y-1">
              <li><Link to="/discover" className={linkClass}>{t.nav.discover}</Link></li>
              <li><Link to="/theatre" className={linkClass}>{t.nav.theatre}</Link></li>
              <li><Link to="/music" className={linkClass}>{t.nav.music}</Link></li>
              <li><Link to="/events" className={linkClass}>{t.nav.events}</Link></li>
              <li><Link to="/community" className={linkClass}>{t.nav.community}</Link></li>
              <li><Link to="/about" className={linkClass}>{t.nav.about}</Link></li>
            </ul>
          </nav>
          {(settings?.instagram_url || settings?.contact_email) && (
            <ul className="flex flex-wrap justify-center gap-x-8 gap-y-1">
              {settings.instagram_url && (
                <li>
                  <a href={settings.instagram_url} target="_blank" rel="noreferrer noopener" className={linkClass}>
                    {t.footer.instagram}
                  </a>
                </li>
              )}
              {settings.contact_email && (
                <li>
                  <a href={`mailto:${settings.contact_email}`} className={linkClass}>
                    {t.footer.contact}
                  </a>
                </li>
              )}
            </ul>
          )}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border py-5 text-xs text-muted-foreground">
          <p>
            © {new Date().getFullYear()} {t.brand.name}
          </p>
          {user && isStaff ? (
            <Link to="/admin" className="min-h-9 content-center hover:text-foreground">{t.nav.dashboard}</Link>
          ) : (
            <Link to="/auth" className="min-h-9 content-center hover:text-foreground">{t.nav.signIn}</Link>
          )}
        </div>
      </div>
    </footer>
  );
}
