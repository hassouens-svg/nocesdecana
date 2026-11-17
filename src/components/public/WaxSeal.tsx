import sealImg from "@/assets/wax-seal-gold.webp";

/** Realistic gold wax seal (rings, heart and laurels) used on every invitation envelope. */
export function WaxSeal({ className = "", glow = true }: { className?: string; glow?: boolean }) {
  return (
    <img
      src={sealImg}
      alt="Sceau de cire doré aux alliances"
      draggable={false}
      className={`block select-none pointer-events-none ${className}`}
      style={{ filter: glow ? "drop-shadow(0 10px 18px rgba(0,0,0,.55)) drop-shadow(0 2px 4px rgba(0,0,0,.4))" : undefined }}
    />
  );
}
