"use client";

import React from "react";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body className="flex min-h-screen items-center justify-center bg-[#FAF9F5] p-6 text-slate-900">
        <div className="max-w-md space-y-4 rounded-2xl border-2 border-slate-300 bg-white p-6 shadow-sm">
          <h1 className="text-xl font-extrabold">EduX Recovery</h1>
          <p className="text-sm text-slate-700">
            A temporary display error occurred. Click below to reload your workspace.
          </p>
          <button
            type="button"
            onClick={() => reset()}
            className="rounded-lg bg-[#0F766E] px-4 py-2.5 text-sm font-bold text-white"
          >
            Reload Workspace
          </button>
        </div>
      </body>
    </html>
  );
}
