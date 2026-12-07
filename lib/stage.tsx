"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";

export type StageNumber = 1 | 2 | 3;

export interface MeState {
  id: string;
  name: string | null;
  email: string;
  role: string;
  stage: StageNumber;
  teamId: string | null;
  projectId: string | null;
  isTeamLead: boolean;
}

interface StageContextValue {
  stage: StageNumber;
  teamId: string | null;
  projectId: string | null;
  isTeamLead: boolean;
  role: string | null;
  user: MeState | null;
  data: MeState | null;
  /** true once the user state has loaded; stays true during background refreshes */
  ready: boolean;
  loading: boolean;
  error: string | null;
  refresh: () => void;
}

const StageContext = createContext<StageContextValue | null>(null);

export function StageProvider({
  children,
  initialData = null,
}: {
  children: React.ReactNode;
  initialData?: MeState | null;
}) {
  const router = useRouter();
  const { status: sessionStatus } = useSession();
  const [data, setData] = useState<MeState | null>(initialData);
  const [loading, setLoading] = useState(!initialData);
  const [error, setError] = useState<string | null>(null);
  const [nonce, setNonce] = useState(0);

  const refresh = useCallback(() => setNonce((n) => n + 1), []);

  useEffect(() => {
    if (nonce === 0 && initialData) return;
    if (sessionStatus === "loading") return;

    if (sessionStatus === "unauthenticated") {
      setLoading(false);
      router.replace("/login"); // no session cookie, so the proxy will not bounce this
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    setError(null);

    fetch("/api/me/state", {
      cache: "no-store",
      credentials: "include",
      signal: controller.signal,
    })
      .then(async (res) => {
        if (res.status === 401) {
          // A cookie exists but the account is not valid: clear it first, or the proxy loops.
          window.location.assign("/api/session/clear");
          return null;
        }
        if (!res.ok) {
          throw new Error(`Failed to load user state (${res.status})`);
        }
        return (await res.json()) as MeState;
      })
      .then((json) => {
        if (json) setData(json);
      })
      .catch((err) => {
        if ((err as { name?: string })?.name === "AbortError") return;
        setError(err instanceof Error ? err.message : "Failed to load state");
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [sessionStatus, router, nonce, initialData]);

  const value = useMemo<StageContextValue>(
    () => ({
      stage: data?.stage ?? 1,
      teamId: data?.teamId ?? null,
      projectId: data?.projectId ?? null,
      isTeamLead: data?.isTeamLead ?? false,
      role: data?.role ?? null,
      user: data,
      data,
      ready: data !== null,
      loading,
      error,
      refresh,
    }),
    [data, loading, error, refresh]
  );

  return <StageContext.Provider value={value}>{children}</StageContext.Provider>;
}

export function useStage(): StageContextValue {
  const ctx = useContext(StageContext);
  if (!ctx) {
    throw new Error("useStage must be used within a StageProvider");
  }
  return ctx;
}

export function useMeState() {
  const { data, loading, error, refresh } = useStage();
  return { data, loading, error, refresh };
}