import { useId, type ReactNode } from "react";

import { useI18n } from "@/lib/i18n";
import type { Dictionary } from "@/lib/i18n/en";
import { cn } from "@/lib/utils";

export type ErrorCode = keyof Dictionary["errors"];
export type FieldErrors<K extends string> = Partial<Record<K, ErrorCode>>;

/** Label, control, hint and error message wired together for screen readers. */
export function Field({
  label,
  error,
  hint,
  optional,
  className,
  children,
}: {
  label: string;
  error?: ErrorCode | undefined;
  hint?: string;
  optional?: boolean;
  className?: string;
  children: (props: { id: string; "aria-invalid": boolean; "aria-describedby": string | undefined }) => ReactNode;
}) {
  const { t } = useI18n();
  const id = useId();
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  return (
    <div className={cn("min-w-0", className)}>
      <label htmlFor={id} className="mb-2 flex items-baseline gap-2 text-xs font-medium uppercase tracking-[0.16em] text-foreground/90">
        {label}
        {optional && <span className="normal-case tracking-normal text-muted-foreground">({t.common.optional})</span>}
      </label>
      {children({ id, "aria-invalid": Boolean(error), "aria-describedby": describedBy })}
      {error ? (
        <p id={`${id}-error`} role="alert" className="mt-2 text-sm text-ember">
          {t.errors[error]}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-2 text-xs text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const PHONE = /^\+?[0-9 ().-]{8,20}$/;

export const check = {
  text(value: string, min: number, max: number, required = true): ErrorCode | undefined {
    const v = value.trim();
    if (v === "") return required ? "required" : undefined;
    if (v.length < min) return "tooShort";
    if (v.length > max) return "tooLong";
    return undefined;
  },
  email(value: string, required = true): ErrorCode | undefined {
    const v = value.trim();
    if (v === "") return required ? "required" : undefined;
    return EMAIL.test(v) && v.length <= 255 ? undefined : "email";
  },
  phone(value: string, required = true): ErrorCode | undefined {
    const v = value.trim();
    if (v === "") return required ? "required" : undefined;
    return PHONE.test(v) ? undefined : "phone";
  },
};

/** Drops the keys without an error so "no errors" is an empty object. */
export function compact<K extends string>(errors: Record<K, ErrorCode | undefined>): FieldErrors<K> {
  const out: FieldErrors<K> = {};
  for (const key of Object.keys(errors) as K[]) {
    const e = errors[key];
    if (e) out[key] = e;
  }
  return out;
}

export function FormError({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="border border-ember/50 bg-ember/10 px-4 py-3 text-sm text-foreground">
      {children}
    </p>
  );
}
