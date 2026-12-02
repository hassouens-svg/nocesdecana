import type { CSSProperties } from "react";
import { hasRichMarkup, sanitizeRichText } from "@/lib/richText";

interface RichTextProps {
  value?: string | null;
  className?: string;
  style?: CSSProperties;
}

export default function RichText({ value, className = "", style }: RichTextProps) {
  if (!value) return null;
  const baseClass = `whitespace-pre-wrap break-words [&_p]:mb-3 [&_p:last-child]:mb-0 [&_div]:min-h-[1.2em] ${className}`;
  if (!hasRichMarkup(value)) {
    return <div className={baseClass} style={style}>{value}</div>;
  }
  return <div className={baseClass} style={style} dangerouslySetInnerHTML={{ __html: sanitizeRichText(value) }} />;
}