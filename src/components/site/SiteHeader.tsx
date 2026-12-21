import { useEffect, useState } from "react";
import { Link, linkOptions, useRouterState } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ChevronDown, LayoutDashboard, LogOut, Menu, ShoppingBag, X } from "lucide-react";

import { AmbienceToggle } from "@/components/site/AmbienceToggle";
import { media } from "@/lib/assets";
import { useAuth } from "@/lib/auth";
import { useCart } from "@/lib/cart";
import { settingsQuery } from "@/lib/data";
import { LOCALES, useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

type GroupKey = "discover" | "teatro" | "shop" | "community" | "about";

/** Which top-level entry a page belongs to, so the visitor always sees where they are. */
const SECTION_PATHS: Record<GroupKey, readonly string[]> = {
  discover: ["/discover"],
  teatro: ["/theatre", "/music", "/events"],
  shop: ["/shop", "/cart", "/checkout", "/order-confirmed"],
  community: ["/community", "/join", "/submit"],
  about: ["/about"],
};

function useGroups(hasContact: boolean) {
  const { t } = useI18n();
  return [
    {
      key: "discover" as const,
      label: t.nav.discover,
      items: linkOptions([
        { to: "/discover", label: t.nav.publications },
        { to: "/discover", search: { category: "photography" }, label: t.discover.categories.photography },
        { to: "/discover", search: { category: "poetry" }, label: t.discover.categories.poetry },
        { to: "/discover", search: { category: "interviews" }, label: t.discover.categories.interviews },
        { to: "/discover", search: { category: "stories" }, label: t.discover.categories.stories },
      ]),
    },
    {
      key: "teatro" as const,
      label: t.nav.teatro,
      items: linkOptions([
        { to: "/theatre", label: t.nav.theatre },
        { to: "/music", label: t.nav.music },
        { to: "/events", label: t.nav.events },
      ]),
    },
    {
      key: "shop" as const,
      label: t.nav.shop,
      items: linkOptions([
        { to: "/shop", label: t.nav.allProducts },
        { to: "/shop", search: { category: "hoodies" }, label: t.shop.categories.hoodies },
        { to: "/shop", search: { category: "tshirts" }, label: t.shop.categories.tshirts },
        { to: "/shop", search: { category: "caps" }, label: t.shop.categories.caps },
        { to: "/shop", search: { category: "accessories" }, label: t.shop.categories.accessories },
      ]),
    },
    {
      key: "community" as const,
      label: t.nav.community,
      items: linkOptions([
        { to: "/community", label: t.nav.membership },
        { to: "/join", label: t.nav.joinUs },
        { to: "/submit", label: t.nav.submitCreation },
      ]),
    },
    {
      key: "about" as const,
      label: t.nav.about,
      items: linkOptions([
        { to: "/about", hash: "story", label: t.nav.story },
        { to: "/about", hash: "philosophy", label: t.nav.philosophy },
        { to: "/about", hash: "vision", label: t.nav.vision },
        ...(hasContact ? [{ to: "/about" as const, hash: "contact", label: t.nav.contact }] : []),
      ]),
    },
  ];
}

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

const topItem =
  "relative inline-flex h-11 items-center gap-1.5 text-[0.7rem] font-medium uppercase tracking-[0.24em] transition-colors hover:text-foreground after:absolute after:inset-x-0 after:bottom-1.5 after:h-px after:origin-left after:bg-primary after:transition-transform after:duration-300";

export function SiteHeader() {
  const { t } = useI18n();
  const { count } = useCart();
  const { user, isStaff, signOut } = useAuth();
  const { data: settings } = useQuery(settingsQuery);
  const groups = useGroups(Boolean(settings?.contact_email || settings?.instagram_url));
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState<GroupKey | null>(null);
  const [section, setSection] = useState<GroupKey | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const href = useRouterState({ select: (s) => s.location.href });

  const current = (Object.keys(SECTION_PATHS) as GroupKey[]).find((k) =>
    SECTION_PATHS[k].some((p) => pathname === p || pathname.startsWith(`${p}/`)),
  );

  useEffect(() => {
    setOpen(false);
    setMenu(null);
  }, [href]);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!menu) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenu(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menu]);

  // Over the opening image of the home page the bar is clear; everywhere else it is solid.
  const clear = pathname === "/" && !scrolled && !open && !menu;

  return (
    <header
      className={cn(
        "sticky top-0 z-40 border-b transition-colors duration-500",
        clear ? "border-transparent bg-transparent" : "border-border bg-background/95 backdrop-blur-md",
      )}
    >
      <div className="mx-auto flex h-16 max-w-[1200px] items-center gap-6 px-5 lg:h-20 lg:px-10">
        <Link to="/" className="flex shrink-0 items-center gap-3" aria-label={t.brand.name}>
          <img src={media.masksLogo} alt="" width={44} height={44} className="size-9 lg:size-10" />
          <span className="font-display text-[0.8rem] leading-[1.15] tracking-[0.2em] uppercase lg:text-[0.9rem]">
            Teatro
            <br />
            Del Alma
          </span>
        </Link>

        <nav aria-label={t.nav.main} className="hidden flex-1 justify-center lg:flex">
          <ul className="flex items-center gap-8 xl:gap-11">
            <li>
              <Link
                to="/"
                activeOptions={{ exact: true }}
                className={cn(topItem, "text-muted-foreground after:scale-x-0 data-[status=active]:text-foreground data-[status=active]:after:scale-x-100")}
              >
                {t.nav.home}
              </Link>
            </li>
            {groups.map((g) => {
              const isOpen = menu === g.key;
              return (
                <li
                  key={g.key}
                  className="relative"
                  onMouseEnter={() => setMenu(g.key)}
                  onMouseLeave={() => setMenu(null)}
                  onBlur={(e) => {
                    if (!e.currentTarget.contains(e.relatedTarget)) setMenu(null);
                  }}
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={`menu-${g.key}`}
                    aria-current={current === g.key ? "true" : undefined}
                    onClick={() => setMenu(g.key)}
                    className={cn(
                      topItem,
                      current === g.key || isOpen ? "text-foreground" : "text-muted-foreground",
                      current === g.key ? "after:scale-x-100" : "after:scale-x-0",
                    )}
                  >
                    {g.label}
                    <ChevronDown aria-hidden="true" className={cn("size-3 transition-transform duration-300", isOpen && "rotate-180")} />
                  </button>
                  {isOpen && (
                    <div id={`menu-${g.key}`} className="absolute left-1/2 top-full -translate-x-1/2 pt-3">
                      <ul className="menu-in min-w-56 border border-border border-t-gold/70 bg-card py-3 shadow-stage">
                        {g.items.map(({ label, ...link }) => (
                          <li key={label}>
                            <Link
                              {...link}
                              onClick={() => setMenu(null)}
                              className="group/item flex min-h-10 items-center gap-3 px-6 text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:text-foreground"
                            >
                              <span aria-hidden="true" className="h-px w-0 bg-gold transition-all duration-300 group-hover/item:w-4 group-focus-visible/item:w-4" />
                              {label}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="ml-auto flex items-center gap-1 lg:ml-0 lg:gap-3">
          <AmbienceToggle />
          <LanguageSwitch className="hidden sm:flex" />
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
        <div id="mobile-nav" className="menu-in absolute inset-x-0 top-full z-40 h-[calc(100dvh-4rem)] overflow-y-auto bg-background px-6 pb-16 pt-4 lg:hidden">
          <nav aria-label={t.nav.main}>
            <ul>
              <li className="border-b border-border">
                <Link
                  to="/"
                  activeOptions={{ exact: true }}
                  onClick={() => setOpen(false)}
                  className="flex min-h-14 items-center font-display text-2xl tracking-[0.08em] data-[status=active]:text-gold"
                >
                  {t.nav.home}
                </Link>
              </li>
              {groups.map((g) => {
                const isOpen = section === g.key;
                return (
                  <li key={g.key} className="border-b border-border">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={`mobile-${g.key}`}
                      onClick={() => setSection(isOpen ? null : g.key)}
                      className={cn(
                        "flex min-h-14 w-full items-center justify-between font-display text-2xl tracking-[0.08em]",
                        current === g.key && "text-gold",
                      )}
                    >
                      {g.label}
                      <ChevronDown aria-hidden="true" className={cn("size-4 text-muted-foreground transition-transform duration-300", isOpen && "rotate-180")} />
                    </button>
                    {isOpen && (
                      <ul id={`mobile-${g.key}`} className="menu-in pb-4">
                        {g.items.map(({ label, ...link }) => (
                          <li key={label}>
                            <Link
                              {...link}
                              onClick={() => setOpen(false)}
                              className="flex min-h-11 items-center pl-4 text-sm uppercase tracking-[0.18em] text-muted-foreground"
                            >
                              {label}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                );
              })}
            </ul>
          </nav>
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
