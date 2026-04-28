import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./useAuth";
import { useNavigate } from "react-router-dom";

export function useWedding() {
  const { user, loading: authLoading } = useAuth();
  const nav = useNavigate();
  const [wedding, setWedding] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (authLoading) return;
    if (!user) { nav("/connexion"); return; }
    supabase.from("weddings").select("*").eq("user_id", user.id).maybeSingle().then(({ data }) => {
      if (!data) { nav("/onboarding"); return; }
      setWedding(data);
      setLoading(false);
    });
  }, [user, authLoading, nav]);

  const refresh = async () => {
    if (!user) return;
    const { data } = await supabase.from("weddings").select("*").eq("user_id", user.id).maybeSingle();
    if (data) setWedding(data);
  };

  return { wedding, loading: loading || authLoading, user, refresh };
}
