import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

import { en, type Dictionary } from "./en";
import { fr } from "./fr";

/** To add a language: write its dictionary file, then add it here. */
export const LOCALES = ["en", "fr"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";
export const LOCALE_LABELS: Record<Locale, string> = { en: "English", fr: "Français" };

const dictionaries: Record<Locale, Dictionary> = { en, fr };
const STORAGE_KEY = "tda-locale";

type I18n = { locale: Locale; setLocale: (l: Locale) => void; t: Dictionary };

const I18nContext = createContext<I18n>({ locale: DEFAULT_LOCALE, setLocale: () => {}, t: en });

function isLocale(v: unknown): v is Locale {
  return typeof v === "string" && (LOCALES as readonly string[]).includes(v);
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(DEFAULT_LOCALE);

  useEffect(() => {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (isLocale(stored)) setLocaleState(stored);
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const setLocale = useCallback((l: Locale) => {
    setLocaleState(l);
    window.localStorage.setItem(STORAGE_KEY, l);
  }, []);

  const value = useMemo(() => ({ locale, setLocale, t: dictionaries[locale] }), [locale, setLocale]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18n {
  return useContext(I18nContext);
}

/** Picks the translated field when the visitor reads French and a translation exists. */
export function pick(locale: Locale, base: string, french: string | null | undefined): string {
  return locale === "fr" && french && french.trim() !== "" ? french : base;
}

export function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, k: string) => String(values[k] ?? ""));
}

export function formatPrice(amount: number, currency: string): string {
  return `${amount} ${currency}`;
}

/**
 * Event times are stored as the time on the clock at the venue and shown exactly as entered,
 * so every visitor sees the same hour whatever their own time zone.
 */
export function formatDate(locale: Locale, value: string | null, withTime = false): string | null {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return new Intl.DateTimeFormat(locale === "fr" ? "fr-FR" : "en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
    timeZone: "UTC",
  }).format(d);
}
