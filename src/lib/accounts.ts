import { z } from "zod";

import { ALL_ROLES } from "./permissions";

/** Shortest password a staff account may have. */
export const MIN_PASSWORD = 8;

const email = z.string().trim().toLowerCase().email().max(255);
const password = z.string().min(MIN_PASSWORD).max(72);
const fullName = z.string().trim().max(120);

export const newAccountInput = z.object({
  email,
  password,
  fullName,
  roles: z.array(z.enum(ALL_ROLES)).max(ALL_ROLES.length),
});

export const accountChangeInput = z.object({
  id: z.string().uuid(),
  email,
  fullName,
  /** Left out when the password stays as it is. */
  password: password.optional(),
});

export const accountIdInput = z.object({ id: z.string().uuid() });

export type AccountResult = { ok: true } | { ok: false; reason: "emailTaken" | "self" | "failed" };

/** A president may delete any account except the one they are signed in with. */
export function canDeleteAccount(callerId: string, targetId: string): boolean {
  return callerId !== targetId;
}

export const ACCOUNT_ERRORS: Record<Exclude<AccountResult, { ok: true }>["reason"], string> = {
  emailTaken: "Another account already uses this email.",
  self: "You can't delete the account you are signed in with.",
  failed: "The change wasn't saved. Please try again.",
};
