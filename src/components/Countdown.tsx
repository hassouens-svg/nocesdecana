import { useEffect, useState } from "react";

interface CountdownProps {
  date: Date;
  variant?: "light" | "dark";
}

export const Countdown = ({ date, variant = "light" }: CountdownProps) => {
  const calc = () => {
    const diff = date.getTime() - Date.now();
    if (diff <= 0) return { d: 0, h: 0, m: 0, s: 0, isToday: true };
    return {
      d: Math.floor(diff / 86400000),
      h: Math.floor((diff / 3600000) % 24),
      m: Math.floor((diff / 60000) % 60),
      s: Math.floor((diff / 1000) % 60),
      isToday: false,
    };
  };
  const [t, setT] = useState(calc());
  useEffect(() => {
    const i = setInterval(() => setT(calc()), 1000);
    return () => clearInterval(i);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date]);

  const labelColor = variant === "dark" ? "text-ivory/70" : "text-foreground/70";
  const numColor = variant === "dark" ? "text-ivory" : "text-soft-black";
  const sepColor = variant === "dark" ? "text-gold-light" : "text-gold-dark";

  if (t.isToday) {
    return <div className={`italiana text-3xl md:text-5xl ${numColor}`}>C'est aujourd'hui ✦</div>;
  }

  const Item = ({ value, label }: { value: number; label: string }) => (
    <div className="flex flex-col items-center">
      <div className={`display text-2xl sm:text-3xl md:text-6xl ${numColor} tabular-nums`}>{String(value).padStart(2, "0")}</div>
      <div className={`text-[8px] sm:text-[9px] md:text-xs uppercase tracking-[0.12em] md:tracking-[0.25em] mt-1 md:mt-2 whitespace-nowrap ${labelColor}`}>{label}</div>
    </div>
  );
  return (
    <div className="flex items-center justify-center gap-1.5 sm:gap-3 md:gap-6">
      <Item value={t.d} label="Jours" />
      <span className={`text-xl sm:text-2xl md:text-5xl ${sepColor}`}>·</span>
      <Item value={t.h} label="Heures" />
      <span className={`text-xl sm:text-2xl md:text-5xl ${sepColor}`}>·</span>
      <Item value={t.m} label="Minutes" />
      <span className={`text-xl sm:text-2xl md:text-5xl ${sepColor}`}>·</span>
      <Item value={t.s} label="Secondes" />
    </div>
  );
};
