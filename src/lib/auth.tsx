import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { User } from "@supabase/supabase-js";

import { supabase } from "@/integrations/supabase/client";
import { allowedAreas, canAccess, type AdminArea, type AppRole } from "./permissions";

type Auth = {
  user: User | null;
  /** True until the stored session and the person's roles are known. */
  loading: boolean;
  roles: AppRole[];
  isStaff: boolean;
  can: (area: AdminArea) => boolean;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<Auth | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [sessionReady, setSessionReady] = useState(false);
  const queryClient = useQueryClient();

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setSessionReady(true);
    });
    void supabase.auth.getSession().then(({ data: s }) => {
      setUser(s.session?.user ?? null);
      setSessionReady(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const userId = user?.id ?? null;
  const rolesQuery = useQuery({
    queryKey: ["my-roles", userId],
    enabled: userId !== null,
    queryFn: async (): Promise<AppRole[]> => {
      if (!userId) return [];
      const { data, error } = await supabase.from("user_roles").select("role").eq("user_id", userId);
      if (error) throw error;
      return data.map((r) => r.role);
    },
  });

  const value = useMemo<Auth>(() => {
    const roles = userId ? (rolesQuery.data ?? []) : [];
    return {
      user,
      loading: !sessionReady || (userId !== null && rolesQuery.isPending),
      roles,
      isStaff: allowedAreas(roles).length > 0,
      can: (area) => canAccess(roles, area),
      signOut: async () => {
        await supabase.auth.signOut();
        queryClient.removeQueries({ queryKey: ["admin"] });
        queryClient.removeQueries({ queryKey: ["my-roles"] });
      },
    };
  }, [user, userId, sessionReady, rolesQuery.data, rolesQuery.isPending, queryClient]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): Auth {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
