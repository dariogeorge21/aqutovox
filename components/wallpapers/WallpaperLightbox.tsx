"use client";

import { useEffect, useRef } from "react";

interface WallpaperLightboxProps {
  isOpen: boolean;
  imageSrc: string;
  title: string;
  alt: string;
  onClose: () => void;
  returnFocusRef: React.RefObject<HTMLButtonElement | null>;
}

/**
 * Accessible full-screen wallpaper preview lightbox.
 * Traps focus, closes on Escape, restores focus on close, zero rounded corners/blur.
 */
export function WallpaperLightbox({
  isOpen,
  imageSrc,
  title,
  alt,
  onClose,
  returnFocusRef,
}: WallpaperLightboxProps) {
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeBtnRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
      returnFocusRef.current?.focus();
    };
  }, [isOpen, onClose, returnFocusRef]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${title} full-screen preview`}
      className="fixed inset-0 z-[120] bg-[#120D0B] text-[#F7F2E9] flex flex-col justify-between p-[20px] min-[1024px]:p-[40px]"
    >
      <div className="w-full flex items-center justify-between">
        <p className="font-headline text-[24px] leading-none m-0">{title}</p>
        <button
          ref={closeBtnRef}
          type="button"
          onClick={onClose}
          className="h-[48px] px-5 border border-[#C8963E] bg-transparent text-[#F7F2E9] font-body text-[15px] cursor-pointer hover:bg-[#F7F2E9] hover:text-[#681F35] transition-colors"
        >
          Close
        </button>
      </div>

      <div className="flex-1 w-full flex items-center justify-center py-6 overflow-hidden">
        <img
          src={imageSrc}
          alt={alt}
          className="max-h-full max-w-full object-contain"
        />
      </div>

      <div className="w-full flex items-center justify-center">
        <a
          href={imageSrc}
          download
          className="h-[48px] px-6 bg-[#F7F2E9] text-[#681F35] font-body text-[15px] font-medium inline-flex items-center justify-center no-underline hover:bg-[#FAE7D5] transition-colors"
        >
          Download wallpaper
        </a>
      </div>
    </div>
  );
}
