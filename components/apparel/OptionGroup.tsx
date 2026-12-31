"use client";

import { useEffect, useRef, useState } from "react";

export interface OptionItem<T extends string> {
  value: T;
  label: string;
  swatchColor?: string;
  disabled?: boolean;
}

interface OptionGroupProps<T extends string> {
  name: string;
  legend: string;
  options: OptionItem<T>[];
  value: T | null;
  onChange: (value: T, event: React.MouseEvent<HTMLLabelElement> | React.ChangeEvent<HTMLInputElement>) => void;
  variant: "colour" | "size";
  isDark: boolean;
  nudge?: boolean;
  groupRef?: React.RefObject<HTMLFieldSetElement | null>;
}

/**
 * Accessible radio group with arrow-key support, disabled/strikethrough state,
 * and a gliding selection block for sizes (0.35s light spring).
 */
export function OptionGroup<T extends string>({
  name,
  legend,
  options,
  value,
  onChange,
  variant,
  isDark,
  nudge = false,
  groupRef,
}: OptionGroupProps<T>) {
  const containerRef = useRef<HTMLDivElement>(null);
  const labelRefs = useRef<(HTMLLabelElement | null)[]>([]);
  const [indicator, setIndicator] = useState<{
    left: number;
    width: number;
    opacity: number;
  }>({ left: 0, width: 0, opacity: 0 });

  useEffect(() => {
    if (variant !== "size") return;
    const idx = options.findIndex((o) => o.value === value && !o.disabled);
    const labelEl = idx >= 0 ? labelRefs.current[idx] : null;
    const contEl = containerRef.current;
    if (!labelEl || !contEl) {
      setIndicator((prev) => ({ ...prev, opacity: 0 }));
      return;
    }
    const lr = labelEl.getBoundingClientRect();
    const cr = contEl.getBoundingClientRect();
    setIndicator({
      left: lr.left - cr.left,
      width: lr.width,
      opacity: 1,
    });
  }, [value, options, variant]);

  const borderMuted = isDark ? "border-[#F7F2E9]/30" : "border-[#681F35]/30";
  const borderActive = isDark ? "border-[#F7F2E9]" : "border-[#681F35]";
  const textPrimary = isDark ? "text-[#F7F2E9]" : "text-[#681F35]";
  const textMuted = isDark ? "text-[#F7F2E9]/75" : "text-[#5F5851]";
  const focusRing = isDark
    ? "has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-[#C8963E] has-[:focus-visible]:outline-offset-2"
    : "has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-[#681F35] has-[:focus-visible]:outline-offset-2";

  return (
    <fieldset
      ref={groupRef}
      tabIndex={-1}
      className={`border-0 p-0 m-0 w-full focus:outline-none ${
        nudge ? "animate-[sizeNudge_0.28s_cubic-bezier(0.16,1,0.3,1)]" : ""
      }`}
    >
      <legend className={`font-body text-[14px] leading-[20px] mb-2 p-0 ${textMuted}`}>
        {legend}
      </legend>

      {variant === "colour" ? (
        <div className="flex items-center gap-3">
          {options.map((opt) => {
            const selected = value === opt.value;
            return (
              <label
                key={opt.value}
                onClick={(e) => {
                  if (opt.disabled) return;
                  onChange(opt.value, e);
                }}
                className={`relative h-[48px] px-4 border ${
                  selected ? borderActive : borderMuted
                } ${textPrimary} font-body text-[15px] inline-flex items-center gap-2 cursor-pointer transition-colors duration-150 select-none ${focusRing} ${
                  opt.disabled ? "opacity-45 line-through cursor-not-allowed" : ""
                }`}
              >
                <input
                  type="radio"
                  name={name}
                  value={opt.value}
                  checked={selected}
                  disabled={opt.disabled}
                  onChange={(e) => onChange(opt.value, e)}
                  className="sr-only"
                />
                {opt.swatchColor && (
                  <span
                    aria-hidden="true"
                    className={`w-[16px] h-[16px] border shrink-0 ${
                      isDark ? "border-[#F7F2E9]/45" : "border-[#681F35]/40"
                    }`}
                    style={{ backgroundColor: opt.swatchColor }}
                  />
                )}
                <span>{opt.label}</span>
              </label>
            );
          })}
        </div>
      ) : (
        <div
          ref={containerRef}
          className="relative grid grid-cols-5 gap-2 w-full"
        >
          {/* Gliding active selection block (0.35s light spring) */}
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute top-0 bottom-0 z-0 ${
              isDark ? "bg-[#F7F2E9]" : "bg-[#681F35]"
            }`}
            style={{
              left: 0,
              width: `${indicator.width}px`,
              transform: `translate3d(${indicator.left}px, 0, 0)`,
              opacity: indicator.opacity,
              transition:
                "transform 0.35s cubic-bezier(0.34, 1.32, 0.64, 1), width 0.35s cubic-bezier(0.34, 1.32, 0.64, 1), opacity 0.18s ease",
            }}
          />

          {options.map((opt, idx) => {
            const selected = value === opt.value;
            const activeText = isDark ? "text-[#681F35]" : "text-[#F7F2E9]";
            return (
              <label
                key={opt.value}
                ref={(el) => {
                  labelRefs.current[idx] = el;
                }}
                onClick={(e) => {
                  if (opt.disabled) return;
                  onChange(opt.value, e);
                }}
                className={`relative z-10 h-[52px] min-h-[48px] border ${
                  selected ? borderActive : borderMuted
                } ${
                  selected ? activeText : textPrimary
                } font-body text-[15px] flex items-center justify-center cursor-pointer transition-colors duration-200 select-none ${focusRing} ${
                  opt.disabled ? "opacity-40 line-through cursor-not-allowed" : ""
                }`}
              >
                <input
                  type="radio"
                  name={name}
                  value={opt.value}
                  checked={selected}
                  disabled={opt.disabled}
                  onChange={(e) => onChange(opt.value, e)}
                  className="sr-only"
                />
                <span>{opt.label}</span>
              </label>
            );
          })}
        </div>
      )}
    </fieldset>
  );
}
