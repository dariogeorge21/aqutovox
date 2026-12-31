"use client";

import { useEffect, useRef } from "react";

interface GoldLineProps {
  /** Normalized scroll progress across Purpose (0 -> 1) */
  progress: number;
  isDesktop: boolean;
  reducedMotion: boolean;
  /** Cursor lean offset for the gold pointer cursor in Technology (desktop only) */
  cursorLean: { x: number; y: number };
}

/**
 * Total world SVG coordinate space maps 1:1 to 580vw × 900px:
 *   Opening:    0    -> 1000
 *   Faith:      1000 -> 2100
 *   Creativity: 2100 -> 3400
 *   Technology: 3400 -> 4800
 *   Closing:    4800 -> 5800
 */
const MAIN_PATH_D = [
  // Flat line under opening headline
  "M 64 510 L 1440 510",
  // Upright Latin cross outline inside Faith (1550 center) — complete, upright, still
  "L 1640 510 L 1640 310 L 1520 310 L 1520 230 L 1640 230 L 1640 100 L 1720 100 L 1720 230 L 1840 230 L 1840 310 L 1720 310 L 1720 680 L 1640 680 L 1640 510",
  // Long gentle wave across Faith -> Creativity
  "L 1960 510 C 2120 510 2200 440 2340 465 C 2480 490 2500 500 2560 440",
  // Halo circle behind St. Carlo's portrait (center ~2690, 340, r=102)
  "A 102 102 0 1 1 2820 440 A 102 102 0 1 1 2560 440",
  // Continue smoothly out into Technology
  "C 2920 510 3180 510 3560 510",
  // Square stair steps ascending into pixels
  "L 3780 510 L 3780 454 L 3836 454 L 3836 398 L 3892 398 L 3892 342 L 3948 342",
].join(" ");

const TECH_SQUARES = [
  { x: 3988, y: 330, size: 22 },
  { x: 4040, y: 374, size: 18 },
  { x: 4092, y: 342, size: 16 },
  { x: 4144, y: 392, size: 14 },
  { x: 4192, y: 358, size: 12 },
  { x: 4236, y: 404, size: 11 },
  { x: 4278, y: 370, size: 10 },
  { x: 4318, y: 412, size: 9 },
  { x: 4356, y: 382, size: 8 },
  { x: 4392, y: 418, size: 7 },
  { x: 4424, y: 394, size: 6 },
  { x: 4454, y: 426, size: 6 },
  { x: 4480, y: 406, size: 5 },
  { x: 4504, y: 432, size: 5 },
];

export function GoldLine({
  progress,
  isDesktop,
  reducedMotion,
  cursorLean,
}: GoldLineProps) {
  const pathRef = useRef<SVGPathElement>(null);
  const lengthRef = useRef(0);

  useEffect(() => {
    const p = pathRef.current;
    if (!p) return;
    try {
      const len = p.getTotalLength();
      lengthRef.current = len;
      p.style.strokeDasharray = `${len}`;
    } catch {
      lengthRef.current = 6000;
    }
  }, []);

  // Draw progress runs slightly faster through simple sections, slowing gently for cross & halo
  const drawT = reducedMotion
    ? 1
    : Math.max(0, Math.min(1, progress / 0.8));
  const dashOffset =
    lengthRef.current > 0 ? lengthRef.current * (1 - drawT) : 0;

  // Squares appear sequentially in Technology (0.62 -> 0.82)
  const techSquaresT = reducedMotion
    ? 1
    : Math.max(0, Math.min(1, (progress - 0.6) / 0.2));

  // Cursor click pulse once near 0.78
  const pulse =
    !reducedMotion && progress > 0.75 && progress < 0.81
      ? Math.sin(((progress - 0.75) / 0.06) * Math.PI)
      : 0;
  const cursorScale = 1 - pulse * 0.06;

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 5800 900"
      preserveAspectRatio="none"
      className="pointer-events-none absolute inset-0 w-full h-full z-20"
    >
      {/* Continuous primary gold line */}
      <path
        ref={pathRef}
        d={MAIN_PATH_D}
        fill="none"
        stroke="#C8963E"
        strokeWidth={isDesktop ? 3 : 2}
        vectorEffect="non-scaling-stroke"
        style={{
          strokeDashoffset: dashOffset,
        }}
      />

      {/* ~14 gold squares separating past the stair steps toward the cursor */}
      {TECH_SQUARES.map((sq, i) => {
        const threshold = i / TECH_SQUARES.length;
        const vis = reducedMotion
          ? 1
          : Math.max(0, Math.min(1, (techSquaresT - threshold * 0.7) / 0.3));
        return (
          <rect
            key={i}
            x={sq.x}
            y={sq.y}
            width={sq.size}
            height={sq.size}
            fill="#C8963E"
            opacity={vis}
          />
        );
      })}

      {/* Gold pointer cursor traced from the logo cursor shape */}
      <g
        transform={`translate(${(4540 + cursorLean.x).toFixed(1)}, ${(332 + cursorLean.y).toFixed(1)}) rotate(-22) scale(${cursorScale.toFixed(3)})`}
        opacity={reducedMotion ? 1 : Math.max(0, Math.min(1, (progress - 0.68) / 0.1))}
      >
        <polygon
          points="0,0 0,96 24,74 44,114 60,106 40,66 72,66"
          fill="#C8963E"
        />
      </g>
    </svg>
  );
}
