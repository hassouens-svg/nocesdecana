import React from "react";
import { AbsoluteFill, Audio, Series, staticFile } from "remotion";
import { C } from "./theme";
import { VCategories, VCta, VGeo, VHook, VMapFrance, VProfile, VSteps } from "./scenes/VendorScenes";

/* Durées calées exactement sur les 7 segments de voix off (25 fps) */
export const VENDOR_SCENES = [156, 235, 245, 181, 189, 195, 321];
export const VENDORS_DURATION = VENDOR_SCENES.reduce((a, b) => a + b, 0);

export const VendorsVideo: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: C.ivory, overflow: "hidden" }}>
    <Audio src={staticFile("audio-prestataires-v3.mp3")} />
    <Series>
      <Series.Sequence durationInFrames={VENDOR_SCENES[0]}>
        <VHook />
      </Series.Sequence>
      <Series.Sequence durationInFrames={VENDOR_SCENES[1]}>
        <VMapFrance />
      </Series.Sequence>
      <Series.Sequence durationInFrames={VENDOR_SCENES[2]}>
        <VCategories />
      </Series.Sequence>
      <Series.Sequence durationInFrames={VENDOR_SCENES[3]}>
        <VGeo />
      </Series.Sequence>
      <Series.Sequence durationInFrames={VENDOR_SCENES[4]}>
        <VProfile />
      </Series.Sequence>
      <Series.Sequence durationInFrames={VENDOR_SCENES[5]}>
        <VSteps />
      </Series.Sequence>
      <Series.Sequence durationInFrames={VENDOR_SCENES[6]}>
        <VCta />
      </Series.Sequence>
    </Series>
  </AbsoluteFill>
);
