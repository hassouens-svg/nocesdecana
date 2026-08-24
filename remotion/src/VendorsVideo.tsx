import React from "react";
import { AbsoluteFill, Audio, Series, staticFile } from "remotion";
import { C } from "./theme";
import { VCategories, VCta, VGeo, VHook, VMapFrance, VProfile, VSteps } from "./scenes/VendorScenes";
import { VSavings } from "./scenes/SavingsScene";

/* Durées calées sur les 8 segments de voix off v5 (voix claire, sans temps morts) — 25 fps */
export const VENDOR_SCENES = [163, 158, 213, 159, 166, 190, 348, 334];
export const VENDORS_DURATION = VENDOR_SCENES.reduce((a, b) => a + b, 0);

export const VendorsVideo: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: C.ivory, overflow: "hidden" }}>
    <Audio src={staticFile("audio-prestataires-v5.mp3")} />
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
        <VSavings />
      </Series.Sequence>
      <Series.Sequence durationInFrames={VENDOR_SCENES[7]}>
        <VCta />
      </Series.Sequence>
    </Series>
  </AbsoluteFill>
);

