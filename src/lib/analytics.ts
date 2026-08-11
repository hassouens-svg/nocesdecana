import { supabase } from "@/integrations/supabase/client";

const SESSION_KEY = "ndc_sid";

let currentVisitId: string | null = null;
let startedAt = 0;
let sent = false;
let listenersBound = false;

function sessionId(): string {
  try {
    let s = sessionStorage.getItem(SESSION_KEY);
    if (!s) {
      s = crypto.randomUUID();
      sessionStorage.setItem(SESSION_KEY, s);
    }
    return s;
  } catch {
    return "anonymous";
  }
}

async function flushDuration() {
  if (!currentVisitId || sent) return;
  const dur = (Date.now() - startedAt) / 1000;
  if (dur < 0.5) return;
  sent = true;
  const id = currentVisitId;
  try {
    const url = `${import.meta.env.VITE_SUPABASE_URL}/rest/v1/rpc/site_visit_ping`;
    await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
        Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
      },
      body: JSON.stringify({ _id: id, _duration: Math.round(dur) }),
      keepalive: true,
    });
  } catch {
    /* silencieux */
  }
}

function bindListeners() {
  if (listenersBound) return;
  listenersBound = true;
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") {
      flushDuration();
    } else {
      // L'utilisateur revient sur l'onglet : on reprend le chronomètre
      startedAt = Date.now();
      sent = false;
    }
  });
  window.addEventListener("pagehide", () => flushDuration());
}

export async function trackPageView(path: string) {
  // On ne trace jamais l'espace admin
  if (path.startsWith("/admin")) return;
  bindListeners();
  await flushDuration();
  currentVisitId = null;
  sent = false;
  startedAt = Date.now();
  // ID généré côté client : la politique de lecture est réservée aux admins,
  // un RETURNING côté visiteur serait bloqué par la sécurité (RLS).
  const id = crypto.randomUUID();
  try {
    const { error } = await supabase.from("site_visits").insert({
      id,
      session_id: sessionId(),
      path,
      referrer: document.referrer || null,
      user_agent: navigator.userAgent,
    });
    currentVisitId = error ? null : id;
  } catch {
    currentVisitId = null;
  }
}
