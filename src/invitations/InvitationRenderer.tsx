import { MotionConfig } from "motion/react";
import type { InvitationTemplateDef, WeddingData } from "./types";
import { resolveTheme, themeVars } from "./theme";

export function InvitationRenderer({ template, data, themeOverrides, preview }: {
  template: InvitationTemplateDef; data: WeddingData; themeOverrides?: unknown; preview?: boolean;
}) {
  const theme = resolveTheme(template.defaultTheme, themeOverrides);
  const T = template.component;
  return (
    <MotionConfig reducedMotion="user">
      <div style={themeVars(theme)} className="notranslate" translate="no" lang="fr">
        <T data={data} theme={theme} preview={preview} />
      </div>
    </MotionConfig>
  );
}
