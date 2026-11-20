import { useEffect, useState } from "react";
import { Mail, X, Loader2, Send } from "lucide-react";
import { toast } from "sonner";

const ENDPOINT = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/notify-admin`;

export function ContactSupport({ launcherHidden = false }: { launcherHidden?: boolean }) {
  const [open, setOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", subject: "", message: "" });

  // Ouverture depuis un lien (footer, etc.)
  useEffect(() => {
    const onOpen = () => setOpen(true);
    window.addEventListener("ndc:open-contact", onOpen);
    return () => window.removeEventListener("ndc:open-contact", onOpen);
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = form.name.trim();
    const email = form.email.trim();
    const subject = form.subject.trim();
    const message = form.message.trim();

    if (!name || !email || !message) return toast.error("Nom, email et message sont requis.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return toast.error("Adresse email invalide.");
    if (message.length > 4000) return toast.error("Message trop long (4000 caractères max).");

    setSending(true);
    try {
      const res = await fetch(ENDPOINT, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
        },
        body: JSON.stringify({
          kind: "support_message",
          name,
          email,
          subject,
          message,
          source: window.location.pathname,
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || json?.error) throw new Error(json?.error || "Envoi impossible pour le moment.");
      toast.success("Message envoyé — nous vous répondrons très vite !");
      setForm({ name: "", email: "", subject: "", message: "" });
      setOpen(false);
    } catch (err) {
      toast.error((err as Error)?.message || "Erreur lors de l'envoi.");
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      {/* Bouton flottant (au-dessus de l'assistant) */}
      {!open && !launcherHidden && (
        <button
          onClick={() => setOpen(true)}
          className="fixed bottom-[84px] right-5 z-[64] flex items-center gap-2 bg-soft-black text-ivory pl-3 pr-4 py-3 rounded-full shadow-2xl hover:bg-soft-black/90 transition-all hover:scale-105 border border-ivory/10"
          aria-label="Nous contacter"
        >
          <Mail className="w-5 h-5" />
          <span className="text-xs uppercase tracking-widest font-medium hidden sm:inline">Contact</span>
        </button>
      )}

      {/* Modale de contact */}
      {open && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-soft-black/60" onClick={() => setOpen(false)} />
          <div className="relative w-full max-w-md bg-card border border-border rounded-xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between px-5 py-4 border-b border-border bg-secondary/40">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-gradient-gold flex items-center justify-center shrink-0">
                  <Mail className="w-4 h-4 text-soft-black" />
                </div>
                <div>
                  <div className="display text-base leading-tight">Nous contacter</div>
                  <div className="text-[10px] uppercase tracking-widest text-foreground/50">Réponse rapide de l'équipe</div>
                </div>
              </div>
              <button
                onClick={() => setOpen(false)}
                className="p-2 hover:bg-secondary rounded transition-colors"
                aria-label="Fermer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={submit} className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] uppercase tracking-widest text-foreground/60 block mb-1.5">Votre nom *</label>
                  <input
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    maxLength={120}
                    required
                    className="w-full bg-secondary/40 border border-border focus:border-gold-dark py-2.5 px-3 text-sm focus:outline-none transition-colors rounded"
                    placeholder="Marie Dupont"
                  />
                </div>
                <div>
                  <label className="text-[10px] uppercase tracking-widest text-foreground/60 block mb-1.5">Votre email *</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    maxLength={255}
                    required
                    className="w-full bg-secondary/40 border border-border focus:border-gold-dark py-2.5 px-3 text-sm focus:outline-none transition-colors rounded"
                    placeholder="marie@exemple.com"
                  />
                </div>
              </div>
              <div>
                <label className="text-[10px] uppercase tracking-widest text-foreground/60 block mb-1.5">Sujet</label>
                <input
                  value={form.subject}
                  onChange={(e) => setForm({ ...form, subject: e.target.value })}
                  maxLength={200}
                  className="w-full bg-secondary/40 border border-border focus:border-gold-dark py-2.5 px-3 text-sm focus:outline-none transition-colors rounded"
                  placeholder="Question sur les tarifs, bug, suggestion…"
                />
              </div>
              <div>
                <label className="text-[10px] uppercase tracking-widest text-foreground/60 block mb-1.5">Votre message *</label>
                <textarea
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  maxLength={4000}
                  required
                  rows={5}
                  className="w-full bg-secondary/40 border border-border focus:border-gold-dark py-2.5 px-3 text-sm focus:outline-none transition-colors rounded resize-none"
                  placeholder="Écrivez votre message…"
                />
              </div>
              <button
                type="submit"
                disabled={sending}
                className="w-full py-3 bg-soft-black text-ivory text-xs tracking-widest uppercase hover:bg-gradient-gold hover:text-soft-black transition-all disabled:opacity-50 flex items-center justify-center gap-2 rounded"
              >
                {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                {sending ? "Envoi…" : "Envoyer le message"}
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
