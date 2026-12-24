"use client";

import React from "react";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: Array<string | undefined | null | false>): string {
  return twMerge(clsx(inputs));
}

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "danger" | "ghost" | "amber";
  size?: "sm" | "md" | "lg";
}

export function Button({
  className,
  variant = "primary",
  size = "md",
  type = "button",
  ...props
}: ButtonProps) {
  const variants: Record<NonNullable<ButtonProps["variant"]>, string> = {
    primary:
      "bg-zinc-950 text-white hover:bg-zinc-800 active:scale-[0.99] shadow-[0_1px_2px_rgba(0,0,0,0.08)]",
    secondary:
      "bg-emerald-700 text-white hover:bg-emerald-800 active:scale-[0.99] shadow-[0_1px_2px_rgba(0,0,0,0.08)]",
    outline:
      "bg-white text-zinc-900 border border-zinc-200 hover:bg-zinc-50 hover:border-zinc-300",
    danger:
      "bg-red-600 text-white hover:bg-red-700 active:scale-[0.99]",
    ghost: "bg-transparent text-zinc-600 hover:text-zinc-950 hover:bg-zinc-100",
    amber:
      "bg-amber-600 text-white hover:bg-amber-700 active:scale-[0.99]",
  };
  const sizes: Record<NonNullable<ButtonProps["size"]>, string> = {
    sm: "min-h-[34px] px-3 py-1.5 text-xs font-medium",
    md: "min-h-[40px] px-4 py-2 text-sm font-medium",
    lg: "min-h-[44px] px-5 py-2.5 text-sm font-medium",
  };
  return (
    <button
      type={type}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-lg tracking-[-0.01em] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 focus-visible:ring-offset-2 disabled:opacity-45 disabled:pointer-events-none",
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    />
  );
}

export function Card({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-xl border border-zinc-200/90 bg-white p-5 shadow-[0_1px_2px_rgba(9,9,11,0.03)]",
        className
      )}
      {...props}
    />
  );
}

export function Badge({
  className,
  tone = "teal",
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & {
  tone?: "teal" | "amber" | "slate" | "emerald" | "red" | "blue";
}) {
  const tones = {
    teal: "bg-teal-50 text-teal-800 border-teal-200/80",
    amber: "bg-amber-50 text-amber-900 border-amber-200/80",
    slate: "bg-zinc-100 text-zinc-700 border-zinc-200/90",
    emerald: "bg-emerald-50 text-emerald-800 border-emerald-200/80",
    red: "bg-red-50 text-red-800 border-red-200/80",
    blue: "bg-sky-50 text-sky-800 border-sky-200/80",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium tracking-[-0.01em]",
        tones[tone],
        className
      )}
      {...props}
    />
  );
}

export function ProgressBar({
  value,
  label,
}: {
  value: number;
  label?: string;
}) {
  const clamped = Math.min(100, Math.max(0, Math.round(value)));
  return (
    <div className="w-full">
      {label && (
        <div className="mb-1.5 flex items-center justify-between text-xs font-medium text-zinc-500">
          <span>{label}</span>
          <span className="font-mono font-medium tabular-nums text-zinc-900">{clamped}%</span>
        </div>
      )}
      <div
        role="progressbar"
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={100}
        className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-100"
      >
        <div
          className="h-full rounded-full bg-zinc-950 transition-all duration-300 ease-out"
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}
