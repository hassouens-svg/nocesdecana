import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./useAuth";
import { useNavigate } from "react-router-dom";

const wait = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms));

export function useWedding() {
  const { user, loading: authLoading } = useAuth();
  const nav = useNavigate();
  const [wedding, setWedding] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const requestId = useRef(0);
  const weddingRef = useRef<any>(null);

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
      const { data, error } = await supabase.from("weddings").select("*").eq("user_id", user.id).maybeSingle();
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

      if (!data) {
        if (attempt < 2) {
          await wait(350 * (attempt + 1));
          if (!cancelled) fetchWedding(attempt + 1);
          return;
        }
        weddingRef.current = null;
        setWedding(null);
        setLoading(false);
        nav("/onboarding", { replace: true });
        return;
      }

      if (currentRequest !== requestId.current) return;
      weddingRef.current = data;
      setWedding(data);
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
    const { data, error } = await supabase.from("weddings").select("*").eq("user_id", user.id).maybeSingle();
    if (error) return;
    if (data) {
      weddingRef.current = data;
      setWedding(data);
    }
  };

  return { wedding, loading: loading || authLoading, user, refresh };
}
