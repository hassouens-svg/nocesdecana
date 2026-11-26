import { MotionConfig } from "motion/react";
import type { InvitationTemplateDef, WeddingData } from "./types";
import { resolveTheme, themeVars } from "./theme";
import { InvitationPreviewContext } from "./sections";

export function InvitationRenderer({ template, data, themeOverrides, preview, demo, introReady }: {
  template: InvitationTemplateDef; data: WeddingData; themeOverrides?: unknown; preview?: boolean; demo?: boolean; introReady?: boolean;
}) {
  const theme = resolveTheme(template.defaultTheme, themeOverrides);
  const T = template.component;
  return (
    <MotionConfig reducedMotion="user">
      <InvitationPreviewContext.Provider value={!!preview}>
      <div style={themeVars(theme)} className="notranslate" translate="no" lang="fr">
        <T data={data} theme={theme} preview={preview} demo={demo} introReady={introReady} />
      </div>
      </InvitationPreviewContext.Provider>
    </MotionConfig>
  );
}
