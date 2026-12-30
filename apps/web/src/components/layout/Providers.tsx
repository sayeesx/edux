"use client";

import React, { useEffect, useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  apiFetch,
  clearClientSessionTokens,
  getStoredAccessToken,
  readCookie,
} from "@/lib/api";
import { type AuthenticatedUser, useAppStore } from "@/store/useAppStore";

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            retry: 1,
            refetchOnWindowFocus: false,
          },
        },
      })
  );

  const {
    setUser,
    setLanguage,
    hydrateClientSettings,
    language,
    highContrast,
    largeTextMode,
  } = useAppStore();

  useEffect(() => {
    hydrateClientSettings();
    if (typeof window !== "undefined") {
      const saved = window.localStorage.getItem("edux_language");
      if (saved === "en" || saved === "ml") {
        setLanguage(saved);
      }
    }
    if (typeof window !== "undefined" && "serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/sw.js")
        .then((reg) => reg.update().catch(() => undefined))
        .catch(() => undefined);
    }

    // Only query /auth/me when a session token or CSRF cookie indicator is present (zero 401 console noise)
    const hasSessionIndicator = Boolean(getStoredAccessToken() || readCookie("edux_csrf"));
    if (!hasSessionIndicator) return;

    apiFetch<{ user: AuthenticatedUser }>("/api/v1/auth/me")
      .then((res) => setUser(res.user))
      .catch(() => {
        clearClientSessionTokens();
      });
  }, [setUser, setLanguage, hydrateClientSettings]);

  useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.lang = language === "ml" ? "ml" : "en";
    document.documentElement.classList.toggle("edux-high-contrast", highContrast);
    document.documentElement.classList.toggle("edux-large-text", largeTextMode);
    document.body.classList.toggle("edux-high-contrast", highContrast);
    document.body.classList.toggle("edux-large-text", largeTextMode);
  }, [language, highContrast, largeTextMode]);

  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
