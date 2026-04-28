import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";

export function useAdmin() {
  const nav = useNavigate();
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [email, setEmail] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { nav("/admin/connexion"); return; }
      const { data } = await supabase.from("admins").select("id,email").eq("user_id", session.user.id).maybeSingle();
      if (!active) return;
      if (!data) { nav("/admin/connexion"); return; }
      setIsAdmin(true);
      setEmail(data.email);
      setLoading(false);
    })();
    return () => { active = false; };
  }, [nav]);

  return { loading, isAdmin, email };
}
