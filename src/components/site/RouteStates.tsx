import { Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";

import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";

export function RouteError({ error, reset }: ErrorComponentProps) {
  const { t } = useI18n();
  const router = useRouter();
  console.error(error);
  return (
    <div className="mx-auto flex min-h-[60svh] max-w-md flex-col items-center justify-center px-5 text-center">
      <h1 className="text-3xl uppercase">{t.common.errorTitle}</h1>
      <p className="mt-4 text-sm text-muted-foreground">{t.common.errorBody}</p>
      <Button
        className="mt-8"
        onClick={() => {
          void router.invalidate();
          reset();
        }}
      >
        {t.common.retry}
      </Button>
    </div>
  );
}

export function RouteNotFound() {
  const { t } = useI18n();
  return (
    <div className="mx-auto flex min-h-[60svh] max-w-md flex-col items-center justify-center px-5 text-center">
      <p className="eyebrow text-gold">404</p>
      <h1 className="mt-4 text-3xl uppercase">{t.common.notFoundTitle}</h1>
      <p className="mt-4 text-sm text-muted-foreground">{t.common.notFoundBody}</p>
      <Button asChild className="mt-8">
        <Link to="/">{t.common.goHome}</Link>
      </Button>
    </div>
  );
}
