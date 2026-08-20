import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./useAuth";
import { useNavigate } from "react-router-dom";

const wait = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms));

export const ACTIVE_WEDDING_KEY = "ndc_active_wedding";

export function setActiveWedding(id: string) {
  try { localStorage.setItem(ACTIVE_WEDDING_KEY, id); } catch { /* ignore */ }
}

export function useWedding() {
  const { user, loading: authLoading } = useAuth();
  const nav = useNavigate();
  const [wedding, setWedding] = useState<any>(null);
  const [weddings, setWeddings] = useState<any[]>([]);
  const [isPlanner, setIsPlanner] = useState(false);
  const [loading, setLoading] = useState(true);
  const requestId = useRef(0);
  const weddingRef = useRef<any>(null);

  const pick = (rows: any[]) => {
    let stored: string | null = null;
    try { stored = localStorage.getItem(ACTIVE_WEDDING_KEY); } catch { /* ignore */ }
    return rows.find((r) => r.id === stored) || rows[0];
  };

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      weddingRef.current = null;
      setWedding(null);
      setLoading(false);
      nav("/connexion", { replace: true });
      return;
    }
    let cancelled = false;
    const fetchWedding = async (attempt = 0) => {
      const currentRequest = ++requestId.current;
      if (!weddingRef.current) setLoading(true);
      const { data, error } = await supabase
        .from("weddings")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: true });
      if (cancelled) return;

      if (error) {
        if (attempt < 2) {
          await wait(350 * (attempt + 1));
          if (!cancelled) fetchWedding(attempt + 1);
          return;
        }
        setLoading(false);
        return;
      }

      if (!data || data.length === 0) {
        if (attempt < 2) {
          await wait(350 * (attempt + 1));
          if (!cancelled) fetchWedding(attempt + 1);
          return;
        }
        const { data: planner } = await supabase
          .from("planner_profiles")
          .select("user_id")
          .eq("user_id", user.id)
          .maybeSingle();
        if (cancelled) return;
        weddingRef.current = null;
        setWedding(null);
        setWeddings([]);
        setLoading(false);
        nav(planner ? "/organisateur" : "/onboarding", { replace: true });
        return;
      }

      if (currentRequest !== requestId.current) return;
      const active = pick(data);
      weddingRef.current = active;
      setWeddings(data);
      setWedding(active);
      setIsPlanner(data.length > 1 || Boolean(active?.planner_id));
      setLoading(false);
    };
    fetchWedding();
    // Refetch on tab focus so KPIs stay in sync when returning to the app
    const onFocus = () => { fetchWedding(); };
    window.addEventListener("focus", onFocus);
    return () => { cancelled = true; window.removeEventListener("focus", onFocus); };
  }, [user, authLoading, nav]);

  const refresh = async () => {
    if (!user) return;
    const { data, error } = await supabase
      .from("weddings")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: true });
    if (error || !data || data.length === 0) return;
    const active = pick(data);
    weddingRef.current = active;
    setWeddings(data);
    setWedding(active);
  };

  return { wedding, weddings, isPlanner, loading: loading || authLoading, user, refresh };
}
