import { useState } from "react";
import { Download } from "lucide-react";
import { InstallAppModal } from "./InstallAppModal";

export function InstallAppButton({ className = "" }: { className?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className={`inline-flex items-center gap-2 px-8 py-4 border border-soft-black/30 text-soft-black text-sm tracking-widest uppercase hover:bg-gradient-gold hover:border-gold-dark transition-all ${className}`}
      >
        <Download className="w-4 h-4" />
        Installer l'application
      </button>
      <InstallAppModal open={open} onClose={() => setOpen(false)} />
    </>
  );
}
