"use client";

import posthog from "posthog-js";
import * as React from "react";

export function PostHogProvider({ children }: { children: React.ReactNode }) {
  React.useEffect(() => {
    const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
    if (!key) return;

    posthog.init(key, {
      api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://us.i.posthog.com",
      capture_pageview: true,
      persistence: "localStorage+cookie"
    });
  }, []);

  return <>{children}</>;
}
