import * as React from "react";

import { cn } from "@/lib/utils";

function decimalsFromStep(step: number): number {
  if (!Number.isFinite(step) || step >= 1) return 0;
  const s = step.toString();
  const dot = s.indexOf(".");
  return dot >= 0 ? s.length - dot - 1 : 0;
}

function formatNumberValue(n: number, integer: boolean, decimals: number): string {
  if (!Number.isFinite(n)) return integer ? "0" : (0).toFixed(decimals);
  return integer ? String(Math.round(n)) : n.toFixed(decimals);
}

function clampNumber(n: number, min?: number, max?: number, integer?: boolean): number {
  let x = n;
  if (min !== undefined) x = Math.max(min, x);
  if (max !== undefined) x = Math.min(max, x);
  if (integer) x = Math.round(x);
  return x;
}

const INTEGER_DRAFT = /^-?\d*$/;
const DECIMAL_DRAFT = /^-?\d*[.,]?\d*$/;

const inputClassName =
  "flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-base shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 md:text-sm";

export type NumberInputProps = Omit<
  React.ComponentProps<"input">,
  "value" | "onChange" | "type" | "min" | "max" | "step" | "inputMode"
> & {
  value: number;
  onChange: (n: number) => void;
  min?: number;
  max?: number;
  step?: number;
  integer?: boolean;
};

/** Text-based numeric field: free typing while focused, clamped commit on blur / Enter. */
export const NumberInput = React.forwardRef<HTMLInputElement, NumberInputProps>(
  ({ value, onChange, min, max, step = 1, integer = false, className, onBlur, onFocus, onKeyDown, ...rest }, ref) => {
    const decimals = integer ? 0 : decimalsFromStep(step);
    const [draft, setDraft] = React.useState(() => formatNumberValue(value, integer, decimals));
    const [focused, setFocused] = React.useState(false);

    React.useEffect(() => {
      if (!focused) setDraft(formatNumberValue(value, integer, decimals));
    }, [value, focused, integer, decimals]);

    const commit = () => {
      const trimmed = draft.trim();
      if (trimmed === "" || trimmed === "-" || trimmed === "." || trimmed === ",") {
        setDraft(formatNumberValue(value, integer, decimals));
        return;
      }
      const parsed = parseFloat(trimmed.replace(",", "."));
      if (!Number.isFinite(parsed)) {
        setDraft(formatNumberValue(value, integer, decimals));
        return;
      }
      const next = clampNumber(parsed, min, max, integer);
      onChange(next);
      setDraft(formatNumberValue(next, integer, decimals));
    };

    return (
      <input
        {...rest}
        ref={ref}
        type="text"
        inputMode={integer ? "numeric" : "decimal"}
        autoComplete="off"
        className={cn(inputClassName, className)}
        value={draft}
        onFocus={(e) => {
          setFocused(true);
          setDraft(formatNumberValue(value, integer, decimals));
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          commit();
          onBlur?.(e);
        }}
        onChange={(e) => {
          const t = e.target.value;
          if (!(integer ? INTEGER_DRAFT : DECIMAL_DRAFT).test(t)) return;
          setDraft(t);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            (e.target as HTMLInputElement).blur();
          }
          onKeyDown?.(e);
        }}
      />
    );
  },
);
NumberInput.displayName = "NumberInput";
