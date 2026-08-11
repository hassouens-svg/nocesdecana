import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { ShieldCheck, Loader2 } from "lucide-react";
import { toast } from "sonner";

export default function AdminLogin() {
  const nav = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // already-logged-in admin: redirect to dashboard
    (async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        const { data } = await supabase.from("admins").select("id").eq("user_id", session.user.id).maybeSingle();
        if (data) nav("/admin/dashboard");
      }
    })();
  }, [nav]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) { toast.error(error.message); setLoading(false); return; }
    const { data: adm } = await supabase.from("admins").select("id").eq("user_id", data.user.id).maybeSingle();
    if (!adm) {
      await supabase.auth.signOut();
      toast.error("Accès refusé : ce compte n'est pas administrateur.");
      setLoading(false); return;
    }
    nav("/admin/dashboard");
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-100 p-6">
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-md shadow-sm p-8">
        <div className="flex items-center gap-2 mb-1">
          <ShieldCheck className="w-5 h-5 text-slate-700" />
          <Link to="/" className="text-slate-900 font-semibold">Noces de Cana</Link>
        </div>
        <div className="text-xs uppercase tracking-widest text-slate-400 mb-6">Espace Administrateur</div>

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="text-xs uppercase tracking-widest text-slate-500">Email</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required
              className="mt-1 w-full border border-slate-300 rounded px-3 py-2 text-sm focus:outline-none focus:border-slate-900" />
          </div>
          <div>
            <label className="text-xs uppercase tracking-widest text-slate-500">Mot de passe</label>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required
              className="mt-1 w-full border border-slate-300 rounded px-3 py-2 text-sm focus:outline-none focus:border-slate-900" />
          </div>
          <button type="submit" disabled={loading}
            className="w-full bg-slate-900 text-white py-2.5 rounded text-sm uppercase tracking-widest hover:bg-slate-800 disabled:opacity-50 flex items-center justify-center gap-2">
            {loading && <Loader2 className="w-4 h-4 animate-spin" />} Se connecter
          </button>
        </form>
      </div>
    </div>
  );
}
