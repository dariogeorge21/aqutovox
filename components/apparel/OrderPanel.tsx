"use client";

import { useRef, useState } from "react";
import {
  buildWhatsAppOrderUrl,
  showDescription,
  type ApparelProduct,
  type ShirtColour,
  type ShirtSize,
} from "@/lib/order";
import { OptionGroup } from "@/components/apparel/OptionGroup";

interface OrderPanelProps {
  product: ApparelProduct;
  colour: ShirtColour;
  onColourChange: (colour: ShirtColour, origin?: { x: number; y: number }) => void;
  size: ShirtSize | null;
  onSizeChange: (size: ShirtSize) => void;
  isDark: boolean;
  isMobile?: boolean;
  id?: string;
}

export function OrderPanel({
  product,
  colour,
  onColourChange,
  size,
  onSizeChange,
  isDark,
  isMobile = false,
  id,
}: OrderPanelProps) {
  const sizeGroupRef = useRef<HTMLFieldSetElement>(null);
  const [missingSize, setMissingSize] = useState(false);
  const [nudge, setNudge] = useState(false);
  const [opening, setOpening] = useState(false);

  const unavailableForColour = product.unavailableSizes?.[colour] ?? [];

  const handleSizeSelect = (next: ShirtSize) => {
    setMissingSize(false);
    setNudge(false);
    onSizeChange(next);
  };

  const handleColourSelect = (
    next: ShirtColour,
    e: React.MouseEvent<HTMLLabelElement> | React.ChangeEvent<HTMLInputElement>
  ) => {
    let origin: { x: number; y: number } | undefined;
    if ("clientX" in e && (e.clientX !== 0 || e.clientY !== 0)) {
      origin = { x: e.clientX, y: e.clientY };
    }
    onColourChange(next, origin);
  };

  const handleOrderClick = () => {
    if (!size) {
      setMissingSize(true);
      setNudge(false);
      requestAnimationFrame(() => setNudge(true));
      sizeGroupRef.current?.focus();
      return;
    }

    const url = buildWhatsAppOrderUrl(product.name, colour, size);
    // Open synchronously in the same click gesture so browsers do not block it
    window.open(url, "_blank", "noopener,noreferrer");
    setOpening(true);
    setTimeout(() => {
      setOpening(false);
    }, 2000);
  };

  const headingColor = isDark ? "text-[#F7F2E9]" : "text-[#681F35]";
  const mutedColor = isDark ? "text-[#F7F2E9]/75" : "text-[#5F5851]";
  const btnBg = isDark
    ? "bg-[#F7F2E9] text-[#681F35] hover:bg-[#FAE7D5]"
    : "bg-[#681F35] text-[#F7F2E9] hover:bg-[#501729]";

  return (
    <div
      id={id}
      className={`flex flex-col items-start w-full ${
        isMobile ? "max-w-none" : "max-w-[440px]"
      }`}
    >
      <p className={`font-body text-[15px] leading-[22px] m-0 mb-2 ${mutedColor}`}>
        {product.category}
      </p>

      <h3
        className={`font-headline font-normal leading-none m-0 ${headingColor} ${
          isMobile ? "text-[52px] mb-2" : "text-[72px] mb-4"
        }`}
      >
        {product.name}
      </h3>

      <p
        className={`font-body leading-tight m-0 ${headingColor} ${
          isMobile ? "text-[24px] mb-6" : "text-[28px] mb-9"
        }`}
      >
        {product.currencySymbol}
        {product.price}
      </p>

      {showDescription && product.description && (
        <p className={`font-body text-[16px] leading-[1.55] m-0 mb-6 ${mutedColor}`}>
          {product.description}
        </p>
      )}

      {/* Colour selector */}
      <div className={`w-full ${isMobile ? "mb-6" : "mb-7"}`}>
        <OptionGroup<ShirtColour>
          name={isMobile ? "colour-mobile" : "colour-desktop"}
          legend="Colour"
          variant="colour"
          isDark={isDark}
          value={colour}
          onChange={handleColourSelect}
          options={product.colours.map((c) => ({
            value: c,
            label: c,
            swatchColor: c === "Cream" ? "#FAE7D5" : "#1C1A1A",
          }))}
        />
      </div>

      {/* Size selector */}
      <div className={`w-full ${isMobile ? "mb-7" : "mb-9"}`}>
        <OptionGroup<ShirtSize>
          name={isMobile ? "size-mobile" : "size-desktop"}
          legend="Size"
          variant="size"
          isDark={isDark}
          value={size}
          nudge={nudge}
          groupRef={sizeGroupRef}
          onChange={(v) => handleSizeSelect(v)}
          options={product.sizes.map((s) => ({
            value: s,
            label: s,
            disabled: unavailableForColour.includes(s),
          }))}
        />
        <div
          aria-live="polite"
          className={`mt-2 min-h-[20px] font-body text-[14px] leading-[20px] ${headingColor}`}
        >
          {missingSize ? "Choose a size" : ""}
        </div>
      </div>

      {/* WhatsApp order button */}
      <button
        type="button"
        onClick={handleOrderClick}
        className={`relative w-full ${
          isMobile ? "h-[56px]" : "h-[60px]"
        } ${btnBg} font-body text-[15px] font-medium flex items-center justify-center cursor-pointer transition-colors duration-150 overflow-hidden`}
      >
        {/* Filling line while opening WhatsApp */}
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute left-0 bottom-0 h-[2px] w-full bg-[#C8963E] origin-left ${
            opening ? "scale-x-100" : "scale-x-0"
          }`}
          style={{
            transition: opening ? "transform 1.8s linear" : "none",
          }}
        />
        <span>{opening ? "Opening WhatsApp" : "Order through WhatsApp"}</span>
      </button>

      <p className={`mt-4 font-body text-[14px] leading-[20px] m-0 ${mutedColor}`}>
        Your order will be sent directly to AQUTOVOX through WhatsApp.
      </p>
    </div>
  );
}
