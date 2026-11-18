import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./useAuth";
import { useNavigate } from "react-router-dom";

const wait = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms));

export const ACTIVE_WEDDING_KEY = "ndc_active_wedding";

export function setActiveWedding(id: string) {
  try { localStorage.setItem(ACTIVE_WEDDING_KEY, id); } catch { /* ignore */ }
}

/** Weddings the user owns, then the ones they were invited to organise (organisation access). */
async function loadWeddings(userId: string) {
  const own = await supabase.from("weddings").select("*").eq("user_id", userId).order("created_at", { ascending: true });
  if (own.error) return { data: null, ownCount: 0, error: own.error, collabs: [] as any[] };
  const { data: collabs } = await (supabase as any).from("wedding_collaborators").select("*").eq("user_id", userId);
  const ownIds = new Set((own.data || []).map((w: any) => w.id));
  const extraIds = (collabs || []).map((c: any) => c.wedding_id).filter((id: string) => !ownIds.has(id));
  let extra: any[] = [];
  if (extraIds.length) {
    const { data } = await supabase.from("weddings").select("*").in("id", extraIds).order("created_at", { ascending: true });
    extra = data || [];
  }
  return { data: [...(own.data || []), ...extra], ownCount: (own.data || []).length, error: null, collabs: (collabs || []) as any[] };
}

export function useWedding() {
  const { user, loading: authLoading } = useAuth();
  const nav = useNavigate();
  const [wedding, setWedding] = useState<any>(null);
  const [weddings, setWeddings] = useState<any[]>([]);
  const [isPlanner, setIsPlanner] = useState(false);
  const [collabs, setCollabs] = useState<any[]>([]);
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
      const { data, error, collabs: myCollabs, ownCount } = await loadWeddings(user.id);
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
      setCollabs(myCollabs);
      setWedding(active);
      setIsPlanner((ownCount || 0) > 1 || Boolean(active?.planner_id && active.user_id === user.id));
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
    const { data, error, collabs: myCollabs } = await loadWeddings(user.id);
    if (error || !data || data.length === 0) return;
    setCollabs(myCollabs);
    const active = pick(data);
    weddingRef.current = active;
    setWeddings(data);
    setWedding(active);
  };

  // Set when the signed-in person organises this wedding through an access created by the couple.
  const collaborator = wedding && user && wedding.user_id !== user.id
    ? collabs.find((c) => c.wedding_id === wedding.id) || null
    : null;
  const isOwner = Boolean(wedding && user && wedding.user_id === user.id);

  return { wedding, weddings, isPlanner, isOwner, collaborator, loading: loading || authLoading, user, refresh };
}
