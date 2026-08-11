import {
  Signal, Wifi, Battery, Bell, Search, Check, Users, Wallet, ListChecks,
  Home, Camera, Clock, MapPin, ChevronRight
} from "lucide-react";

export type PhoneScreen = "dashboard" | "guests" | "budget" | "tasks" | "seating";

/* ---------- Shared bits ---------- */

const StatusBar = () => (
  <div className="flex items-center justify-between px-4 pt-2 pb-1">
    <span className="text-[8px] font-semibold text-soft-black">9:41</span>
    <div className="flex items-center gap-1 text-soft-black">
      <Signal className="w-2.5 h-2.5" strokeWidth={2.5} />
      <Wifi className="w-2.5 h-2.5" strokeWidth={2.5} />
      <Battery className="w-3 h-3" strokeWidth={2} />
    </div>
  </div>
);

const BottomNav = ({ active = "home" }: { active?: string }) => {
  const items = [
    { id: "home", icon: Home },
    { id: "guests", icon: Users },
    { id: "budget", icon: Wallet },
    { id: "gallery", icon: Camera },
  ];
  return (
    <div className="flex items-center justify-around border-t border-border bg-white px-2 py-1.5">
      {items.map((it) => (
        <div
          key={it.id}
          className={`flex h-6 w-6 items-center justify-center rounded-full ${
            active === it.id ? "bg-gradient-gold" : ""
          }`}
        >
          <it.icon className={`h-3 w-3 ${active === it.id ? "text-soft-black" : "text-foreground/40"}`} strokeWidth={2} />
        </div>
      ))}
    </div>
  );
};

const ScreenHeader = ({ title, sub }: { title: string; sub?: string }) => (
  <div className="flex items-center justify-between px-3 pt-1">
    <div>
      {sub && <p className="text-[7px] text-foreground/50">{sub}</p>}
      <p className="text-[11px] font-semibold text-soft-black notranslate" translate="no">{title}</p>
    </div>
    <div className="flex h-5 w-5 items-center justify-center rounded-full bg-gradient-gold">
      <Bell className="h-2.5 h-2.5 text-soft-black" strokeWidth={2.5} />
    </div>
  </div>
);

/* ---------- Screens (miniatures fidèles de la plateforme) ---------- */

const DashboardScreen = () => (
  <div className="flex h-full flex-col">
    <ScreenHeader title="Fanny & Josy" sub="Bonjour 👋" />
    <div className="flex-1 space-y-2 overflow-hidden px-3 pt-2">
      {/* Compte à rebours */}
      <div className="rounded-xl bg-gradient-gold p-2.5 text-soft-black">
        <div className="flex items-center justify-between">
          <p className="text-[6px] uppercase tracking-[0.2em] opacity-70">Vers le grand jour</p>
          <Clock className="h-2.5 w-2.5 opacity-70" />
        </div>
        <p className="mt-0.5 text-xl font-bold leading-none">J-120</p>
        <p className="text-[7px] opacity-70">20 septembre 2026</p>
        <div className="mt-1.5 h-1 rounded-full bg-soft-black/15">
          <div className="h-full w-[60%] rounded-full bg-soft-black/70" />
        </div>
      </div>
      {/* KPIs */}
      <div className="grid grid-cols-2 gap-1.5">
        {[
          { icon: Users, label: "Invités", value: "86" },
          { icon: Check, label: "Confirmés", value: "64" },
          { icon: Wallet, label: "Budget", value: "12 000 €" },
          { icon: ListChecks, label: "Tâches", value: "18/24" },
        ].map((k) => (
          <div key={k.label} className="rounded-lg border border-border bg-white p-2">
            <k.icon className="mb-1 h-3 w-3 text-gold-dark" strokeWidth={2} />
            <p className="text-[10px] font-bold leading-none text-soft-black">{k.value}</p>
            <p className="mt-0.5 text-[6px] uppercase tracking-wider text-foreground/50">{k.label}</p>
          </div>
        ))}
      </div>
      {/* Activité */}
      <div className="space-y-1.5 rounded-lg border border-border bg-white p-2">
        <p className="text-[7px] font-semibold uppercase tracking-wider text-soft-black">Activité récente</p>
        {[
          { txt: "Sarah a confirmé sa présence", ok: true },
          { txt: "Tâche « Traiteur » terminée", ok: true },
          { txt: "Nouveau souvenir partagé", ok: false },
        ].map((a) => (
          <div key={a.txt} className="flex items-center gap-1.5">
            <span className={`flex h-3 w-3 shrink-0 items-center justify-center rounded-full ${a.ok ? "bg-emerald-100" : "bg-gold/20"}`}>
              {a.ok ? <Check className="h-2 w-2 text-emerald-600" /> : <Camera className="h-1.5 w-1.5 text-gold-dark" />}
            </span>
            <p className="truncate text-[7px] text-foreground/70">{a.txt}</p>
          </div>
        ))}
      </div>
    </div>
    <BottomNav active="home" />
  </div>
);

const GUESTS_MINI = [
  { n: "Sarah & Thomas", s: "Confirmé", c: "bg-emerald-100 text-emerald-700" },
  { n: "Famille Dupont", s: "En attente", c: "bg-amber-100 text-amber-700" },
  { n: "Marc Lefebvre", s: "Confirmé", c: "bg-emerald-100 text-emerald-700" },
  { n: "Laura Martin", s: "Peut-être", c: "bg-sky-100 text-sky-700" },
  { n: "Famille Kamga", s: "Confirmé", c: "bg-emerald-100 text-emerald-700" },
];

const GuestsScreen = () => (
  <div className="flex h-full flex-col">
    <ScreenHeader title="Invités" sub="86 personnes" />
    <div className="flex-1 space-y-2 overflow-hidden px-3 pt-2">
      <div className="flex items-center gap-1.5 rounded-full border border-border bg-white px-2.5 py-1.5">
        <Search className="h-2.5 w-2.5 text-foreground/40" />
        <span className="text-[7px] text-foreground/40">Rechercher un invité…</span>
      </div>
      <div className="flex gap-1">
        {[
          { l: "Tous", n: "86", on: true },
          { l: "Confirmés", n: "64", on: false },
          { l: "En attente", n: "15", on: false },
        ].map((f) => (
          <span
            key={f.l}
            className={`rounded-full px-2 py-0.5 text-[6px] font-medium ${
              f.on ? "bg-gradient-gold text-soft-black" : "border border-border bg-white text-foreground/60"
            }`}
          >
            {f.l} · {f.n}
          </span>
        ))}
      </div>
      <div className="space-y-1.5">
        {GUESTS_MINI.map((g) => (
          <div key={g.n} className="flex items-center gap-2 rounded-lg border border-border bg-white p-1.5">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gradient-gold text-[6px] font-bold text-soft-black">
              {g.n.split(" ").map((w) => w[0]).slice(0, 2).join("")}
            </span>
            <p className="flex-1 truncate text-[7px] font-medium text-soft-black notranslate" translate="no">{g.n}</p>
            <span className={`rounded-full px-1.5 py-0.5 text-[5px] font-semibold ${g.c}`}>{g.s}</span>
          </div>
        ))}
      </div>
    </div>
    <BottomNav active="guests" />
  </div>
);

const BudgetScreen = () => (
  <div className="flex h-full flex-col">
    <ScreenHeader title="Budget" sub="Finances" />
    <div className="flex-1 space-y-2 overflow-hidden px-3 pt-2">
      <div className="rounded-xl border border-border bg-white p-2.5 text-center">
        <p className="text-[6px] uppercase tracking-[0.2em] text-foreground/50">Budget total</p>
        <p className="text-lg font-bold text-soft-black">12 000 €</p>
        <div className="mx-auto my-2 h-20 w-20 rounded-full p-2" style={{ background: "conic-gradient(hsl(35 38% 42%) 0 40%, hsl(38 45% 58%) 40% 70%, hsl(40 50% 78%) 70% 85%, hsl(38 28% 88%) 85% 100%)" }}>
          <div className="flex h-full w-full flex-col items-center justify-center rounded-full bg-white">
            <span className="text-[9px] font-bold text-soft-black">62%</span>
            <span className="text-[5px] uppercase tracking-wider text-foreground/50">dépensé</span>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-left">
          {[
            { l: "Lieu", v: "40%", c: "hsl(35 38% 42%)" },
            { l: "Traiteur", v: "30%", c: "hsl(38 45% 58%)" },
            { l: "Décoration", v: "15%", c: "hsl(40 50% 78%)" },
            { l: "Autres", v: "15%", c: "hsl(38 28% 88%)" },
          ].map((x) => (
            <div key={x.l} className="flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full" style={{ background: x.c }} />
              <span className="flex-1 text-[6px] text-foreground/60">{x.l}</span>
              <span className="text-[6px] font-semibold text-soft-black">{x.v}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="rounded-lg border border-border bg-white p-2">
        <div className="flex items-center justify-between">
          <p className="text-[7px] font-semibold text-soft-black">Plan d'épargne</p>
          <span className="text-[6px] text-gold-dark">450 €/mois</span>
        </div>
        <div className="mt-1 h-1 rounded-full bg-secondary">
          <div className="h-full w-[75%] rounded-full bg-gradient-gold" />
        </div>
        <p className="mt-1 text-[6px] text-foreground/50">2 700 € épargnés sur 3 600 €</p>
      </div>
    </div>
    <BottomNav active="budget" />
  </div>
);

const TasksScreen = () => (
  <div className="flex h-full flex-col">
    <ScreenHeader title="Checklist" sub="Pôle organisation" />
    <div className="flex-1 space-y-2 overflow-hidden px-3 pt-2">
      <div className="rounded-lg border border-border bg-white p-2">
        <div className="flex items-center justify-between">
          <p className="text-[7px] font-semibold text-soft-black">Progression globale</p>
          <span className="text-[7px] font-bold text-gold-dark">65%</span>
        </div>
        <div className="mt-1 h-1 rounded-full bg-secondary">
          <div className="h-full w-[65%] rounded-full bg-gradient-gold" />
        </div>
      </div>
      <div className="space-y-1.5">
        {[
          { t: "Réserver le lieu de réception", done: true },
          { t: "Choisir le traiteur", done: true },
          { t: "Envoyer les faire-part", done: true },
          { t: "Essayage des tenues", done: false },
          { t: "Valider le plan de table", done: false },
          { t: "Finaliser le menu", done: false },
        ].map((x) => (
          <div key={x.t} className="flex items-center gap-2 rounded-lg border border-border bg-white p-1.5">
            <span className={`flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full ${x.done ? "bg-gradient-gold" : "border border-border"}`}>
              {x.done && <Check className="h-2 w-2 text-soft-black" strokeWidth={3} />}
            </span>
            <p className={`text-[7px] ${x.done ? "text-foreground/40 line-through" : "text-soft-black"}`}>{x.t}</p>
          </div>
        ))}
      </div>
    </div>
    <BottomNav active="home" />
  </div>
);

const SeatingScreen = () => (
  <div className="flex h-full flex-col">
    <ScreenHeader title="Plan de table" sub="12 tables · 86 invités" />
    <div className="flex-1 space-y-2 overflow-hidden px-3 pt-2">
      <div className="flex gap-1">
        {[
          { l: "Adultes", c: "hsl(35 38% 42%)" },
          { l: "Famille", c: "hsl(38 45% 58%)" },
          { l: "Amis", c: "hsl(40 50% 78%)" },
        ].map((x) => (
          <span key={x.l} className="flex items-center gap-1 rounded-full border border-border bg-white px-1.5 py-0.5 text-[5px] text-foreground/60">
            <span className="h-1.5 w-1.5 rounded-full" style={{ background: x.c }} />
            {x.l}
          </span>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-1.5">
        {[
          { n: "Table 1", c: "hsl(35 38% 42%)", p: "8/8" },
          { n: "Table 2", c: "hsl(35 38% 42%)", p: "7/8" },
          { n: "Table 3", c: "hsl(38 45% 58%)", p: "8/8" },
          { n: "Table 4", c: "hsl(40 50% 78%)", p: "6/8" },
          { n: "Table 5", c: "hsl(38 45% 58%)", p: "8/8" },
          { n: "Table 6", c: "hsl(40 50% 78%)", p: "5/8" },
        ].map((t) => (
          <div key={t.n} className="rounded-lg border border-border bg-white p-1.5">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1 text-[7px] font-semibold text-soft-black">
                <MapPin className="h-2 w-2" style={{ color: t.c }} />
                {t.n}
              </span>
              <span className="text-[6px] text-foreground/50">{t.p}</span>
            </div>
            <div className="mt-1 flex gap-0.5">
              {Array.from({ length: 8 }).map((_, i) => (
                <span
                  key={i}
                  className="h-1 flex-1 rounded-full"
                  style={{ background: i < parseInt(t.p) ? t.c : "hsl(38 28% 92%)" }}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="flex items-center justify-between rounded-lg bg-gradient-gold p-2 text-soft-black">
        <span className="text-[7px] font-semibold">Exporter en PDF</span>
        <ChevronRight className="h-3 w-3" />
      </div>
    </div>
    <BottomNav active="home" />
  </div>
);

const SCREENS: Record<PhoneScreen, () => JSX.Element> = {
  dashboard: DashboardScreen,
  guests: GuestsScreen,
  budget: BudgetScreen,
  tasks: TasksScreen,
  seating: SeatingScreen,
};

/* ---------- Frame ---------- */

export const PhoneMockup = ({ screen, className = "" }: { screen: PhoneScreen; className?: string }) => {
  const Screen = SCREENS[screen];
  return (
    <div className={`relative rounded-[2.4rem] bg-soft-black p-[5px] shadow-elegant ${className}`}>
      <div className="relative flex aspect-[9/19] flex-col overflow-hidden rounded-[2rem] bg-ivory">
        {/* Encoche */}
        <div className="absolute left-1/2 top-1.5 z-20 h-3.5 w-16 -translate-x-1/2 rounded-full bg-soft-black" />
        <StatusBar />
        <div className="min-h-0 flex-1">
          <Screen />
        </div>
      </div>
    </div>
  );
};
