"use client";

interface DetailCaptionProps {
  text: string;
  active: boolean;
  isMobile: boolean;
  align?: "left" | "right";
}

/**
 * Editorial caption revealed from a mask, entering and leaving upward.
 * Only one caption displays at a time, positioned clear of each letter's detail.
 */
export function DetailCaption({
  text,
  active,
  isMobile,
  align = "right",
}: DetailCaptionProps) {
  return (
    <div
      aria-hidden={!active}
      className={`pointer-events-none absolute z-20 ${
        isMobile
          ? "bottom-[64px] inset-x-[20px] text-left"
          : align === "right"
            ? "right-[64px] top-1/2 -translate-y-1/2 max-w-[440px] text-right"
            : "left-[64px] top-1/2 -translate-y-1/2 max-w-[440px] text-left"
      }`}
    >
      <div className="overflow-hidden">
        <p
          className={`font-headline font-normal text-[#681F35] m-0 tracking-normal ${
            isMobile
              ? "text-[40px] leading-[1.08]"
              : "text-[60px] min-[1400px]:text-[72px] leading-[1.02]"
          }`}
          style={{
            transform: active ? "translate3d(0, 0%, 0)" : "translate3d(0, -108%, 0)",
            opacity: active ? 1 : 0,
            transition:
              "transform 0.45s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.32s ease",
          }}
        >
          {text}
        </p>
      </div>
    </div>
  );
}
