import { useEffect, useState } from "react";

export function useTheme() {
  const [theme, setTheme] = useState<"light" | "dark">(() => {
    if (typeof window === "undefined") return "light";
    const saved = localStorage.getItem("nocesdecana-theme");
    return (saved as "light" | "dark") || "light";
  });

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    localStorage.setItem("nocesdecana-theme", theme);
  }, [theme]);

  return { theme, toggle: () => setTheme(theme === "light" ? "dark" : "light") };
}
