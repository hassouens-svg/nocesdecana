import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string;

export default function Unsubscribe() {
  const [params] = useSearchParams();
  const token = params.get("token");
  const [state, setState] = useState<"loading" | "valid" | "invalid" | "already" | "success" | "error">("loading");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!token) {
      setState("invalid");
      return;
    }
    (async () => {
      try {
        const res = await fetch(
          `${SUPABASE_URL}/functions/v1/handle-email-unsubscribe?token=${encodeURIComponent(token)}`,
          { headers: { apikey: SUPABASE_ANON_KEY } }
        );
        const data = await res.json();
        if (data.valid) setState("valid");
        else if (data.reason === "already_unsubscribed") setState("already");
        else setState("invalid");
      } catch {
        setState("error");
      }
    })();
  }, [token]);

  const confirm = async () => {
    if (!token) return;
    setSubmitting(true);
    const { data, error } = await supabase.functions.invoke("handle-email-unsubscribe", { body: { token } });
    setSubmitting(false);
    if (error) setState("error");
    else if (data?.success) setState("success");
    else if (data?.reason === "already_unsubscribed") setState("already");
    else setState("error");
  };

  return (
    <main className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="max-w-md w-full p-8 text-center space-y-4">
        <h1 className="text-2xl font-serif">Désabonnement</h1>
        {state === "loading" && <p className="text-muted-foreground">Vérification…</p>}
        {state === "valid" && (
          <>
            <p className="text-muted-foreground">
              Confirmez le désabonnement pour ne plus recevoir nos emails.
            </p>
            <Button onClick={confirm} disabled={submitting}>
              {submitting ? "Traitement…" : "Confirmer le désabonnement"}
            </Button>
          </>
        )}
        {state === "success" && <p className="text-muted-foreground">Vous êtes désabonné. À bientôt.</p>}
        {state === "already" && <p className="text-muted-foreground">Vous êtes déjà désabonné.</p>}
        {state === "invalid" && <p className="text-destructive">Lien invalide ou expiré.</p>}
        {state === "error" && <p className="text-destructive">Une erreur est survenue. Réessayez plus tard.</p>}
      </Card>
    </main>
  );
}
