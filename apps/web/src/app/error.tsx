"use client";

import React from "react";
import Link from "next/link";
import { RotateCcw, Home } from "@/components/ui/EduxIcons";
import { Button, Card } from "@/components/ui/Primitives";

export default function AppErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto max-w-lg py-12">
      <Card className="space-y-4 border-2 border-amber-300 bg-white p-6">
        <h2 className="text-xl font-extrabold text-slate-900">
          Something interrupted this view
        </h2>
        <p className="text-sm text-slate-700">
          Your learning progress is safely saved. Click retry below to reload the classroom smoothly.
        </p>
        {error?.message && (
          <p className="rounded-lg bg-slate-100 px-3 py-2 font-mono text-xs text-slate-600">
            {error.message.slice(0, 180)}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => reset()}>
            <RotateCcw className="h-4 w-4" />
            Retry View
          </Button>
          <Link href="/">
            <Button variant="outline">
              <Home className="h-4 w-4" />
              Return Home
            </Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
