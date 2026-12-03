import { useEffect, useRef, type ClipboardEvent } from "react";
import { Bold, Italic, Eraser } from "lucide-react";
import { hasRichMarkup, sanitizePastedRichText, sanitizeRichText, serializeRichTextForSave } from "@/lib/richText";

interface RichTextEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  minHeight?: number;
}

const FONTS = [
  { label: "Police du thème", value: "" },
  { label: "Cormorant Garamond", value: "'Cormorant Garamond', Georgia, serif" },
  { label: "Playfair Display", value: "'Playfair Display', Georgia, serif" },
  { label: "Lora", value: "'Lora', Georgia, serif" },
  { label: "Cinzel", value: "'Cinzel', Georgia, serif" },
  { label: "Great Vibes (manuscrite)", value: "'Great Vibes', cursive" },
  { label: "Montserrat", value: "'Montserrat', sans-serif" },
];

const SIZES = [
  { label: "Taille normale", value: "" },
  { label: "Petit", value: "14px" },
  { label: "Moyen", value: "18px" },
  { label: "Grand", value: "22px" },
  { label: "Très grand", value: "26px" },
];

const SWATCHES = [
  { label: "Noir", value: "#1C1A17" },
  { label: "Or", value: "#A67C37" },
  { label: "Bordeaux", value: "#7A1F2B" },
  { label: "Marine", value: "#1E3A5F" },
  { label: "Sauge", value: "#4F6D5A" },
  { label: "Terracotta", value: "#B85D3B" },
];

function toEditorHtml(val: string): string {
  if (!val) return "";
  if (hasRichMarkup(val)) return sanitizeRichText(val);
  return val.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\n/g, "<br>");
}

export default function RichTextEditor({ value, onChange, placeholder = "Écrivez votre texte ici…", minHeight = 150 }: RichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const lastHtml = useRef<string>("");
  const savedRange = useRef<Range | null>(null);

  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    if (value === lastHtml.current) return;
    const html = toEditorHtml(value);
    if (el.innerHTML !== html) {
      el.innerHTML = html;
      lastHtml.current = value;
    }
  }, [value]);

  const emit = () => {
    const el = editorRef.current;
    if (!el) return;
    const raw = el.innerHTML;
    const clean = raw === "<br>" ? "" : serializeRichTextForSave(raw);
    lastHtml.current = clean;
    onChange(clean);
  };

  const saveSelection = () => {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return;
    const range = sel.getRangeAt(0);
    if (editorRef.current?.contains(range.commonAncestorContainer)) {
      savedRange.current = range.cloneRange();
    }
  };

  const restoreSelection = () => {
    const el = editorRef.current;
    if (!el) return;
    el.focus();
    const sel = window.getSelection();
    if (sel && savedRange.current) {
      sel.removeAllRanges();
      sel.addRange(savedRange.current);
    }
  };

  const runCmd = (cmd: string, arg?: string) => {
    restoreSelection();
    document.execCommand("styleWithCSS", false, "true");
    document.execCommand(cmd, false, arg);
    saveSelection();
    emit();
  };

  const handlePaste = (event: ClipboardEvent<HTMLDivElement>) => {
    event.preventDefault();
    const clipboard = event.clipboardData;
    const html = clipboard.getData("text/html");
    const source = html && hasRichMarkup(html) ? html : clipboard.getData("text/plain");
    const clean = sanitizePastedRichText(source);
    if (!clean) return;
    document.execCommand("insertHTML", false, clean);
    saveSelection();
    emit();
  };

  const clearFormatting = () => {
    restoreSelection();
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return;
    const range = sel.getRangeAt(0);
    if (range.collapsed) return;
    const holder = document.createElement("div");
    holder.appendChild(range.extractContents());
    const plain = sanitizePastedRichText(holder.innerHTML);
    document.execCommand("insertHTML", false, plain);
    saveSelection();
    emit();
  };

  const applyInlineStyle = (prop: "fontFamily" | "fontSize" | "color", val: string) => {
    restoreSelection();
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return;
    const range = sel.getRangeAt(0);
    if (range.collapsed) {
      if (prop === "color" && val) {
        document.execCommand("styleWithCSS", false, "true");
        document.execCommand("foreColor", false, val);
        emit();
      }
      return;
    }
    const span = document.createElement("span");
    if (val) span.style[prop] = val;
    try {
      span.appendChild(range.extractContents());
      const cssProp = { fontFamily: "font-family", fontSize: "font-size", color: "color" }[prop];
      span.querySelectorAll<HTMLElement>("[style]").forEach((child) => {
        child.style.removeProperty(cssProp);
        if (!child.getAttribute("style")?.trim()) child.removeAttribute("style");
      });
      range.insertNode(span);
      sel.removeAllRanges();
      const next = document.createRange();
      next.selectNodeContents(span);
      sel.addRange(next);
      savedRange.current = next.cloneRange();
    } catch {
      if (prop === "color" && val) document.execCommand("foreColor", false, val);
    }
    emit();
  };

  return (
    <div className="border border-border bg-card">
      <div className="flex flex-wrap items-center gap-1.5 p-2 border-b border-border bg-muted/40">
        <select
          aria-label="Police"
          defaultValue=""
          onMouseDown={saveSelection}
          onChange={(e) => { applyInlineStyle("fontFamily", e.target.value); e.target.value = ""; }}
          className="h-8 px-2 text-xs bg-background border border-border text-foreground max-w-[155px]"
        >
          {FONTS.map((f) => <option key={f.label} value={f.value}>{f.label}</option>)}
        </select>

        <select
          aria-label="Taille du texte"
          defaultValue=""
          onMouseDown={saveSelection}
          onChange={(e) => { applyInlineStyle("fontSize", e.target.value); e.target.value = ""; }}
          className="h-8 px-2 text-xs bg-background border border-border text-foreground"
        >
          {SIZES.map((s) => <option key={s.label} value={s.value}>{s.label}</option>)}
        </select>

        <button
          type="button"
          title="Gras"
          aria-label="Gras"
          onMouseDown={(e) => { e.preventDefault(); saveSelection(); runCmd("bold"); }}
          className="h-8 w-8 flex items-center justify-center border border-border bg-background hover:bg-muted text-foreground"
        >
          <Bold className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          title="Italique"
          aria-label="Italique"
          onMouseDown={(e) => { e.preventDefault(); saveSelection(); runCmd("italic"); }}
          className="h-8 w-8 flex items-center justify-center border border-border bg-background hover:bg-muted text-foreground"
        >
          <Italic className="w-3.5 h-3.5" />
        </button>

        <div className="flex items-center gap-1 pl-1 border-l border-border">
          {SWATCHES.map((sw) => (
            <button
              key={sw.value}
              type="button"
              title={`Couleur : ${sw.label}`}
              aria-label={`Couleur ${sw.label}`}
              onMouseDown={(e) => { e.preventDefault(); saveSelection(); applyInlineStyle("color", sw.value); }}
              className="w-5 h-5 rounded-full border border-border shrink-0"
              style={{ backgroundColor: sw.value }}
            />
          ))}
          <label
            title="Autre couleur"
            onMouseDown={saveSelection}
            className="h-8 px-1.5 flex items-center border border-border bg-background cursor-pointer"
          >
            <input
              type="color"
              aria-label="Choisir une couleur"
              defaultValue="#A67C37"
              onChange={(e) => applyInlineStyle("color", e.target.value)}
              className="w-5 h-5 border-0 p-0 bg-transparent cursor-pointer"
            />
          </label>
        </div>

        <button
          type="button"
          title="Effacer la mise en forme et revenir au style du site"
          aria-label="Effacer la mise en forme"
          onMouseDown={(e) => { e.preventDefault(); saveSelection(); clearFormatting(); }}
          className="h-8 w-8 ml-auto flex items-center justify-center border border-border bg-background hover:bg-muted text-foreground/70"
        >
          <Eraser className="w-3.5 h-3.5" />
        </button>
      </div>

      <div
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        data-placeholder={placeholder}
        onPaste={handlePaste}
        onInput={emit}
        onKeyUp={saveSelection}
        onMouseUp={saveSelection}
        onBlur={emit}
        className="p-3 text-sm leading-relaxed outline-none whitespace-pre-wrap break-words empty:before:content-[attr(data-placeholder)] empty:before:text-foreground/40"
        style={{ minHeight }}
      />
    </div>
  );
}