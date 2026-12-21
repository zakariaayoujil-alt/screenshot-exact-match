import { useEffect, useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { LayoutDashboard, LogOut, Menu, ShoppingBag, X } from "lucide-react";

import { media } from "@/lib/assets";
import { useAuth } from "@/lib/auth";
import { useCart } from "@/lib/cart";
import { LOCALES, useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const NAV = [
  { to: "/", key: "home" },
  { to: "/discover", key: "discover" },
  { to: "/theatre", key: "theatre" },
  { to: "/music", key: "music" },
  { to: "/events", key: "events" },
  { to: "/about", key: "about" },
  { to: "/shop", key: "shop" },
] as const;

function LanguageSwitch({ className }: { className?: string }) {
  const { locale, setLocale, t } = useI18n();
  return (
    <div role="group" aria-label={t.nav.language} className={cn("flex items-center text-xs", className)}>
      {LOCALES.map((l, i) => (
        <span key={l} className="flex items-center">
          {i > 0 && <span aria-hidden="true" className="px-1.5 text-muted-foreground">/</span>}
          <button
            type="button"
            onClick={() => setLocale(l)}
            aria-pressed={locale === l}
            lang={l}
            className={cn(
              "min-h-9 px-1 font-medium uppercase tracking-[0.18em] transition-colors",
              locale === l ? "text-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {l}
          </button>
        </span>
      ))}
    </div>
  );
}

export function SiteHeader() {
  const { t } = useI18n();
  const { count } = useCart();
  const { user, isStaff, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/92 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1400px] items-center gap-6 px-5 lg:h-20 lg:px-10">
        <Link to="/" className="flex shrink-0 items-center gap-3" aria-label={t.brand.name}>
          <img src={media.masksLogo} alt="" width={44} height={44} className="size-9 lg:size-11" />
          <span className="font-display text-[0.8rem] leading-[1.15] tracking-[0.2em] uppercase lg:text-[0.95rem]">
            Theatro
            <br />
            Del Alma
          </span>
        </Link>

        <nav aria-label={t.nav.main} className="hidden flex-1 justify-center lg:flex">
          <ul className="flex items-center gap-7 xl:gap-9">
            {NAV.map((item) => (
              <li key={item.to}>
                <Link
                  to={item.to}
                  activeOptions={{ exact: item.to === "/" }}
                  className="relative py-2 text-[0.72rem] font-medium uppercase tracking-[0.2em] text-muted-foreground transition-colors hover:text-foreground data-[status=active]:text-foreground data-[status=active]:after:absolute data-[status=active]:after:inset-x-0 data-[status=active]:after:-bottom-0.5 data-[status=active]:after:h-px data-[status=active]:after:bg-primary"
                >
                  {t.nav[item.key]}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="ml-auto flex items-center gap-2 lg:ml-0 lg:gap-4">
          <LanguageSwitch className="hidden sm:flex" />
          <Link
            to="/join"
            className="hidden h-9 items-center border border-gold/60 px-4 text-[0.7rem] font-medium uppercase tracking-[0.2em] text-gold transition-colors hover:bg-gold hover:text-background xl:inline-flex"
          >
            {t.nav.join}
          </Link>
          {user && isStaff && (
            <Link
              to="/admin"
              aria-label={t.nav.dashboard}
              title={t.nav.dashboard}
              className="hidden size-11 items-center justify-center text-muted-foreground transition-colors hover:text-foreground lg:inline-flex"
            >
              <LayoutDashboard className="size-5" />
            </Link>
          )}
          {user && (
            <button
              type="button"
              onClick={() => void signOut()}
              aria-label={t.nav.signOut}
              title={t.nav.signOut}
              className="hidden size-11 items-center justify-center text-muted-foreground transition-colors hover:text-foreground lg:inline-flex"
            >
              <LogOut className="size-5" />
            </button>
          )}
          <Link
            to="/cart"
            aria-label={count > 0 ? `${t.nav.cart} (${count})` : t.nav.cart}
            className="relative inline-flex size-11 items-center justify-center text-foreground transition-colors hover:text-gold"
          >
            <ShoppingBag className="size-5" />
            {count > 0 && (
              <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[0.625rem] font-semibold text-primary-foreground">
                {count}
              </span>
            )}
          </Link>
          <button
            type="button"
            className="inline-flex size-11 items-center justify-center lg:hidden"
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? t.nav.closeMenu : t.nav.openMenu}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X className="size-6" /> : <Menu className="size-6" />}
          </button>
        </div>
      </div>

      {open && (
        <div
          id="mobile-nav"
          className="fixed inset-x-0 bottom-0 top-16 z-40 overflow-y-auto bg-background px-6 pb-28 pt-6 lg:hidden"
        >
          <nav aria-label={t.nav.main}>
            <ul>
              {NAV.map((item) => (
                <li key={item.to} className="border-b border-border">
                  <Link
                    to={item.to}
                    activeOptions={{ exact: item.to === "/" }}
                    className="flex min-h-14 items-center font-display text-2xl tracking-[0.08em] text-foreground data-[status=active]:text-gold"
                  >
                    {t.nav[item.key]}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="mt-8 grid grid-cols-2 gap-3">
            <Link
              to="/join"
              className="flex h-12 items-center justify-center bg-primary text-xs font-medium uppercase tracking-[0.18em] text-primary-foreground"
            >
              {t.nav.join}
            </Link>
            <Link
              to="/submit"
              className="flex h-12 items-center justify-center border border-foreground/40 text-xs font-medium uppercase tracking-[0.18em]"
            >
              {t.nav.submit}
            </Link>
          </div>
          <div className="mt-8 flex items-center justify-between">
            <LanguageSwitch />
            {user ? (
              <div className="flex items-center gap-5 text-xs uppercase tracking-[0.18em]">
                {isStaff && (
                  <Link to="/admin" className="min-h-11 content-center text-gold">
                    {t.nav.dashboard}
                  </Link>
                )}
                <button type="button" onClick={() => void signOut()} className="min-h-11 uppercase tracking-[0.18em] text-muted-foreground">
                  {t.nav.signOut}
                </button>
              </div>
            ) : null}
          </div>
        </div>
      )}
    </header>
  );
}
