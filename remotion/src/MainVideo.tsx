import React from "react";
import { AbsoluteFill, Audio, Series, staticFile } from "remotion";
import { C } from "./theme";
import { Hook, Chaos, LogoReveal, Product, FeatureBeat, Platform, Couples, CTA } from "./scenes/Story";
import { MapScene } from "./scenes/MapScene";
import {
  ScreenBudget, ScreenGallery, ScreenGuests, ScreenInvitation, ScreenSeating, ScreenTimeline,
} from "./components/Mocks";

export const MainVideo: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: C.ivory, overflow: "hidden" }}>
    <Audio src={staticFile("voice.mp3")} />
    <Series>
      <Series.Sequence durationInFrames={155}><Hook /></Series.Sequence>
      <Series.Sequence durationInFrames={245}><Chaos /></Series.Sequence>
      <Series.Sequence durationInFrames={100}><LogoReveal /></Series.Sequence>
      <Series.Sequence durationInFrames={150}><Product /></Series.Sequence>

      <Series.Sequence durationInFrames={50}>
        <FeatureBeat screen={<ScreenInvitation />} icon="✉" eyebrow="Invitation digitale"
          pre="Une invitation" strong="digne d'un magazine" />
      </Series.Sequence>
      <Series.Sequence durationInFrames={50}>
        <FeatureBeat flip screen={<ScreenGuests />} icon="♥" eyebrow="Invités & RSVP"
          pre="Vos réponses" strong="en temps réel" />
      </Series.Sequence>
      <Series.Sequence durationInFrames={50}>
        <FeatureBeat screen={<ScreenSeating />} icon="◆" eyebrow="Plan de table"
          pre="Un plan de table" strong="en 2D & 3D" />
      </Series.Sequence>
      <Series.Sequence durationInFrames={50}>
        <FeatureBeat flip screen={<ScreenBudget />} icon="€" eyebrow="Budget & épargne"
          pre="Un budget" strong="maîtrisé au centime" />
      </Series.Sequence>

      <Series.Sequence durationInFrames={112}><MapScene /></Series.Sequence>

      <Series.Sequence durationInFrames={50}>
        <FeatureBeat screen={<ScreenGallery />} icon="❋" eyebrow="Galerie & souvenirs"
          pre="Les souvenirs" strong="de tous vos invités" />
      </Series.Sequence>
      <Series.Sequence durationInFrames={51}>
        <FeatureBeat flip screen={<ScreenTimeline />} icon="☾" eyebrow="Déroulé du jour J"
          pre="Le jour J," strong="minute par minute" />
      </Series.Sequence>

      <Series.Sequence durationInFrames={87}><Platform /></Series.Sequence>
      <Series.Sequence durationInFrames={88}><Couples /></Series.Sequence>
      <Series.Sequence durationInFrames={168}><CTA /></Series.Sequence>
    </Series>
  </AbsoluteFill>
);
