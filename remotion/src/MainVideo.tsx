import { AbsoluteFill, Series, useCurrentFrame } from "remotion";
import { Scene1Hook } from "./scenes/Scene1Hook";
import { Scene2Problem } from "./scenes/Scene2Problem";
import { Scene3Solution } from "./scenes/Scene3Solution";
import { Scene4Benefits } from "./scenes/Scene4Benefits";
import { Scene5CTA } from "./scenes/Scene5CTA";
import { C } from "./theme";
import { Particles } from "./components/Particles";

export const MainVideo: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ backgroundColor: C.ivory, overflow: "hidden" }}>
      <Series>
        <Series.Sequence durationInFrames={150}><Scene1Hook /></Series.Sequence>
        <Series.Sequence durationInFrames={270}><Scene2Problem /></Series.Sequence>
        <Series.Sequence durationInFrames={240}><Scene3Solution /></Series.Sequence>
        <Series.Sequence durationInFrames={480}><Scene4Benefits /></Series.Sequence>
        <Series.Sequence durationInFrames={210}><Scene5CTA /></Series.Sequence>
      </Series>
      {/* Global gold particles */}
      <AbsoluteFill style={{ pointerEvents: "none", opacity: 0.5 }}>
        <Particles count={22} seed={7} />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
