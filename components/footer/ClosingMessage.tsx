"use client";

interface ClosingMessageProps {
  /** Scroll progress across the closing dawn scene (0 -> 1) */
  progress: number;
  isMobile: boolean;
  reducedMotion: boolean;
}

/**
 * Three-line masked closing statement:
 *   58% -> 63%: "A Voice"
 *   63% -> 68%: "Proclaiming"
 *   72% -> 78%: "Christ." (longest pause before Christ.)
 */
export function ClosingMessage({
  progress,
  isMobile,
  reducedMotion,
}: ClosingMessageProps) {
  const showLine1 = reducedMotion || progress >= 0.58;
  const showLine2 = reducedMotion || progress >= 0.63;
  const showLine3 = reducedMotion || progress >= 0.72;

  const lines = [
    { text: "A Voice", show: showLine1 },
    { text: "Proclaiming", show: showLine2 },
    { text: "Christ.", show: showLine3 },
  ];

  return (
    <h2
      className={`font-headline font-normal text-[#681F35] m-0 leading-none tracking-normal ${
        isMobile ? "text-[52px] text-center" : "text-left"
      }`}
      style={
        isMobile
          ? undefined
          : { fontSize: "clamp(52px, min(7.2vw, 12.5svh), 104px)" }
      }
    >
      {lines.map((line) => (
        <span key={line.text} className="block overflow-hidden pb-[0.06em]">
          <span
            className="block"
            style={{
              transform: line.show
                ? "translate3d(0, 0%, 0)"
                : "translate3d(0, 108%, 0)",
              opacity: line.show ? 1 : 0,
              transition: reducedMotion
                ? "none"
                : "transform 0.55s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.4s ease",
            }}
          >
            {line.text}
          </span>
        </span>
      ))}
    </h2>
  );
}
