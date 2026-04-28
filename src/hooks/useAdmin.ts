import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";

export function useAdmin() {
  const nav = useNavigate();
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [email, setEmail] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;

    async function check(session: any) {
      if (!session) {
        if (!active) return;
        setIsAdmin(false);
        setReady(true);
        setLoading(false);
        nav("/admin/connexion");
        return;
      }
      const { data } = await supabase
        .from("admins")
        .select("id,email")
        .eq("user_id", session.user.id)
        .maybeSingle();
      if (!active) return;
      if (!data) {
        setIsAdmin(false);
        setReady(true);
        setLoading(false);
        nav("/admin/connexion");
        return;
      }
      setIsAdmin(true);
      setEmail(data.email);
      setReady(true);
      setLoading(false);
    }

    // Subscribe FIRST so we don't miss INITIAL_SESSION
    const { data: sub } = supabase.auth.onAuthStateChange((_evt, session) => {
      check(session);
    });

    // Then explicitly fetch the session (restores from storage)
    supabase.auth.getSession().then(({ data: { session } }) => check(session));

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, [nav]);

  return { loading, isAdmin, email, ready };
}
