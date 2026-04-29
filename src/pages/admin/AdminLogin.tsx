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
  const [bootstrapNeeded, setBootstrapNeeded] = useState(false);
  const [bootstrapLoading, setBootstrapLoading] = useState(false);

  useEffect(() => {
    // already-logged-in admin: redirect to dashboard
    (async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        const { data } = await supabase.from("admins").select("id").eq("user_id", session.user.id).maybeSingle();
        if (data) nav("/admin/dashboard");
      }
      // detect if no admin yet
      const { count } = await supabase.from("admins").select("*", { count: "exact", head: true });
      setBootstrapNeeded((count || 0) === 0);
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

  async function handleBootstrap() {
    if (!email || !password || password.length < 8) { toast.error("Email et mot de passe (8+ caractères) requis"); return; }
    setBootstrapLoading(true);
    const url = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/admin-bootstrap`;
    const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password }) });
    const json = await res.json();
    if (!res.ok) { toast.error(json.error || "Erreur"); setBootstrapLoading(false); return; }
    toast.success("Compte admin créé. Connectez-vous.");
    setBootstrapNeeded(false);
    setBootstrapLoading(false);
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

        {bootstrapNeeded && (
          <div className="mt-6 p-4 bg-amber-50 border border-amber-200 rounded text-sm">
            <div className="font-semibold text-amber-900 mb-1">Première installation</div>
            <p className="text-amber-800 text-xs mb-3">
              Aucun administrateur n'existe. Saisissez un email et un mot de passe ci-dessus, puis cliquez ci-dessous pour créer le compte super admin initial.
            </p>
            <button type="button" onClick={handleBootstrap} disabled={bootstrapLoading}
              className="text-xs underline text-amber-900 hover:text-amber-700">
              {bootstrapLoading ? "Création…" : "Créer le compte super admin"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
