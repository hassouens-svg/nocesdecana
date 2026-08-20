import React from "react";
import { AbsoluteFill, Audio, Series, staticFile } from "remotion";
import { C } from "./theme";
import { VCategories, VCta, VGeo, VHook, VMapFrance, VProfile, VSteps } from "./scenes/VendorScenes";

export const VendorsVideo: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: C.ivory, overflow: "hidden" }}>
    <Audio src={staticFile("voice-prestataires.mp3")} />
    <Series>
      <Series.Sequence durationInFrames={151}><VHook /></Series.Sequence>
      <Series.Sequence durationInFrames={258}><VMapFrance /></Series.Sequence>
      <Series.Sequence durationInFrames={193}><VCategories /></Series.Sequence>
      <Series.Sequence durationInFrames={171}><VGeo /></Series.Sequence>
      <Series.Sequence durationInFrames={100}><VProfile /></Series.Sequence>
      <Series.Sequence durationInFrames={98}><VSteps /></Series.Sequence>
      <Series.Sequence durationInFrames={204}><VCta /></Series.Sequence>
    </Series>
  </AbsoluteFill>
);
