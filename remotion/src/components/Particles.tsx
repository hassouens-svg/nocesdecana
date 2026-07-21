import { useCurrentFrame, useVideoConfig, interpolate } from "remotion";
import { C } from "../theme";

export const Particles: React.FC<{ count?: number; seed?: number }> = ({ count = 20, seed = 1 }) => {
  const frame = useCurrentFrame();
  const { width, height, durationInFrames } = useVideoConfig();
  const items = Array.from({ length: count }).map((_, i) => {
    const r = (n: number) => {
      const x = Math.sin(seed * 999 + i * 37 + n * 13) * 10000;
      return x - Math.floor(x);
    };
    const startX = r(1) * width;
    const startY = r(2) * height;
    const drift = interpolate(frame, [0, durationInFrames], [0, 200 + r(3) * 300]);
    const twinkle = 0.4 + 0.6 * Math.abs(Math.sin((frame + r(4) * 100) / (20 + r(5) * 30)));
    const size = 3 + r(6) * 7;
    return { x: startX + Math.sin((frame + i * 20) / 60) * 40, y: (startY - drift + height) % height, size, opacity: twinkle };
  });
  return (
    <>
      {items.map((p, i) => (
        <div key={i} style={{
          position: "absolute", left: p.x, top: p.y, width: p.size, height: p.size,
          borderRadius: "50%", background: C.gold, opacity: p.opacity,
          boxShadow: `0 0 ${p.size * 2}px ${C.gold}`,
        }} />
      ))}
    </>
  );
};
