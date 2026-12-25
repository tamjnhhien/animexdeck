"use client";

import { Moon, Sun } from "lucide-react";
import { ThemeProvider as NextThemes, useTheme } from "next-themes";
import type { ReactNode } from "react";
import { Toaster } from "sonner";

export function ThemeProvider({ children }: { children: ReactNode }) {
  return (
    <NextThemes attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange storageKey="animexdeck-theme">
      {children}
      <AppToaster />
    </NextThemes>
  );
}

function AppToaster() {
  const { resolvedTheme } = useTheme();
  return (
    <Toaster
      theme={resolvedTheme === "dark" ? "dark" : "light"}
      position="bottom-right"
      mobileOffset={{ bottom: "calc(4.75rem + env(safe-area-inset-bottom))" }}
      toastOptions={{
        style: { background: "var(--surface)", color: "var(--ink)", borderColor: "var(--line)", fontFamily: "inherit" },
        actionButtonStyle: { background: "transparent", color: "var(--accent)", fontWeight: 600, height: 32 },
      }}
    />
  );
}

export function useToggleTheme() {
  const { resolvedTheme, setTheme } = useTheme();
  return () => setTheme(resolvedTheme === "dark" ? "light" : "dark");
}

export function ThemeButton() {
  const toggle = useToggleTheme();
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label="Đổi giao diện sáng hoặc tối"
      title="Đổi giao diện (Shift D)"
      className="flex size-11 items-center justify-center rounded-md text-muted hover:bg-hover hover:text-ink md:size-9"
    >
      <Moon className="size-5 md:size-4 dark:hidden" />
      <Sun className="hidden size-5 md:size-4 dark:block" />
    </button>
  );
}
