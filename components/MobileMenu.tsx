"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import Link from "next/link";
import {
  NAV_ITEMS,
  EXPLORE_STORE_HREF,
  EXPLORE_STORE_LABEL,
  MOBILE_TAGLINE,
  type NavItem,
} from "@/lib/navigation";
import { useMotion } from "@/components/MotionProvider";

interface MobileMenuProps {
  isOpen: boolean;
  origin: { x: number; y: number };
  onClose: () => void;
  onNavigate?: (href: string, sectionId?: string) => void;
  returnFocusRef: React.RefObject<HTMLButtonElement | null>;
}

export function MobileMenu({
  isOpen,
  origin,
  onClose,
  onNavigate,
  returnFocusRef,
}: MobileMenuProps) {
  const { reducedMotion } = useMotion();
  const overlayRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const [tappedId, setTappedId] = useState<string | null>(null);
  const [visible, setVisible] = useState(false);
  const [animateIn, setAnimateIn] = useState(false);
  const historyPushedRef = useRef(false);

  // Mount/unmount choreography with clip-path circle expansion (0.7s)
  useEffect(() => {
    if (isOpen) {
      setVisible(true);
      setTappedId(null);
      const raf = requestAnimationFrame(() => {
        requestAnimationFrame(() => setAnimateIn(true));
      });
      return () => cancelAnimationFrame(raf);
    } else {
      setAnimateIn(false);
      const timeout = setTimeout(
        () => setVisible(false),
        reducedMotion ? 200 : 700
      );
      return () => clearTimeout(timeout);
    }
  }, [isOpen, reducedMotion]);

  // Lock background scroll, push history entry for back button, focus management
  useEffect(() => {
    if (!isOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    // Push state so browser back closes the menu
    if (!historyPushedRef.current) {
      window.history.pushState({ aqutovoxMenu: true }, "");
      historyPushedRef.current = true;
    }

    const focusTimer = setTimeout(() => {
      closeBtnRef.current?.focus();
    }, 50);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }

      if (e.key === "Tab" && overlayRef.current) {
        const focusable = overlayRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey) {
          if (document.activeElement === first) {
            e.preventDefault();
            last.focus();
          }
        } else {
          if (document.activeElement === last) {
            e.preventDefault();
            first.focus();
          }
        }
      }
    };

    const onPopState = () => {
      historyPushedRef.current = false;
      onClose();
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("popstate", onPopState);

    return () => {
      clearTimeout(focusTimer);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("popstate", onPopState);
      returnFocusRef.current?.focus();
    };
  }, [isOpen, onClose, returnFocusRef]);

  const handleCloseClick = useCallback(() => {
    if (historyPushedRef.current) {
      historyPushedRef.current = false;
      window.history.back();
    } else {
      onClose();
    }
  }, [onClose]);

  const handleRowTap = (item: NavItem, e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    setTappedId(item.id);
    setTimeout(() => {
      if (historyPushedRef.current) {
        historyPushedRef.current = false;
        window.history.back();
      }
      onClose();
      onNavigate?.(item.href, item.sectionId);
      setTappedId(null);
    }, 150);
  };

  const handleExploreTap = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    if (historyPushedRef.current) {
      historyPushedRef.current = false;
      window.history.back();
    }
    onClose();
    onNavigate?.(EXPLORE_STORE_HREF, "apparel");
  };

  if (!visible) return null;

  const clipOrigin = `${origin.x}px ${origin.y}px`;
  const clipValue = reducedMotion
    ? "none"
    : animateIn
      ? `circle(150% at ${clipOrigin})`
      : `circle(0% at ${clipOrigin})`;

  return (
    <div
      ref={overlayRef}
      role="dialog"
      aria-modal="true"
      aria-label="Mobile navigation menu"
      className="fixed inset-0 z-[100] bg-[#681F35] text-[#F7F2E9] mobile-menu-safe flex flex-col justify-between overflow-y-auto"
      style={{
        clipPath: clipValue,
        opacity: reducedMotion ? (animateIn ? 1 : 0) : 1,
        transition: reducedMotion
          ? "opacity 0.2s ease"
          : "clip-path 0.7s cubic-bezier(0.16, 1, 0.3, 1)",
      }}
    >
      {/* Top bar: Logo left, X close icon right */}
      <div className="w-full shrink-0 px-[20px] h-[64px] flex items-center justify-between">
        <Link
          href="/"
          onClick={(e) => {
            e.preventDefault();
            handleCloseClick();
            onNavigate?.("/");
          }}
          aria-label="AQUTOVOX home"
          className="flex items-center gap-[10px]"
        >
          <img
            src="/images/aqutovox_symbol_white.png"
            alt="AQUTOVOX monstrance symbol"
            className="h-[40px] w-auto object-contain"
          />
          <img
            src="/images/aqutovox_wordmark_white.png"
            alt="AQUTOVOX"
            className="h-[14px] w-auto object-contain"
          />
        </Link>

        <button
          ref={closeBtnRef}
          type="button"
          onClick={handleCloseClick}
          aria-label="Close menu"
          data-component-id="button-icon"
          data-component-type="button"
          data-component-variant="icon"
          className="relative w-[48px] h-[48px] -mr-[12px] bg-transparent text-[#F7F2E9] inline-flex items-center justify-center cursor-pointer"
        >
          <span
            className="block w-[22px] h-[1px] bg-[#F7F2E9] absolute"
            style={{
              transform: animateIn
                ? "translateY(0) rotate(45deg)"
                : "translateY(-4.5px) rotate(0deg)",
              transition: reducedMotion
                ? "none"
                : "transform 0.35s cubic-bezier(0.16, 1, 0.3, 1)",
            }}
          />
          <span
            className="block w-[22px] h-[1px] bg-[#F7F2E9] absolute"
            style={{
              transform: animateIn
                ? "translateY(0) rotate(-45deg)"
                : "translateY(4.5px) rotate(0deg)",
              transition: reducedMotion
                ? "none"
                : "transform 0.35s cubic-bezier(0.16, 1, 0.3, 1)",
            }}
          />
        </button>
      </div>

      {/* Four full-width rows */}
      <nav
        aria-label="Mobile menu"
        className="w-full px-[20px] flex-1 flex flex-col justify-center py-4"
      >
        {NAV_ITEMS.map((item, idx) => {
          const isTapped = tappedId === item.id;
          const isLast = idx === NAV_ITEMS.length - 1;
          const delay = reducedMotion ? 0 : 120 + idx * 60;

          return (
            <div key={item.id} className="relative">
              <a
                href={item.href}
                onClick={(e) => handleRowTap(item, e)}
                className="w-full min-h-[48px] py-[22px] flex flex-col gap-[4px] no-underline transition-colors duration-150"
                style={{
                  backgroundColor: isTapped ? "#F7F2E9" : "transparent",
                  color: isTapped ? "#681F35" : "#F7F2E9",
                }}
              >
                <span className="overflow-hidden block">
                  <span
                    className="block font-headline text-[40px] leading-[48px] font-normal tracking-normal"
                    style={{
                      transform:
                        animateIn || reducedMotion
                          ? "translateY(0)"
                          : "translateY(105%)",
                      opacity: animateIn ? 1 : 0,
                      transition: reducedMotion
                        ? "opacity 0.2s ease"
                        : `transform 0.55s cubic-bezier(0.16, 1, 0.3, 1) ${delay}ms, opacity 0.4s ease ${delay}ms`,
                    }}
                  >
                    {item.label}
                  </span>
                </span>
                <span
                  className="font-body text-[15px] leading-[22px] font-normal tracking-normal"
                  style={{
                    opacity: animateIn ? 1 : 0,
                    transition: reducedMotion
                      ? "opacity 0.2s ease"
                      : `opacity 0.4s ease ${delay + 40}ms`,
                  }}
                >
                  {item.tagline}
                </span>
              </a>

              {!isLast && (
                <div
                  aria-hidden="true"
                  className="w-full h-[1px] bg-[#F7F2E9]/20 origin-left"
                  style={{
                    transform:
                      animateIn || reducedMotion ? "scaleX(1)" : "scaleX(0)",
                    transition: reducedMotion
                      ? "none"
                      : `transform 0.5s cubic-bezier(0.65, 0, 0.35, 1) ${delay}ms`,
                  }}
                />
              )}
            </div>
          );
        })}
      </nav>

      {/* Bottom CTA + tagline */}
      <div className="w-full shrink-0 px-[20px] pb-[28px] pt-[16px] flex flex-col items-center gap-[12px]">
        <a
          href={EXPLORE_STORE_HREF}
          onClick={handleExploreTap}
          data-component-id="button-cream"
          data-component-type="button"
          data-component-variant="secondary"
          className="w-full h-[56px] bg-[#F7F2E9] text-[#681F35] font-body text-[15px] leading-[22px] font-normal no-underline inline-flex items-center justify-center active:opacity-90"
        >
          {EXPLORE_STORE_LABEL}
        </a>
        <p className="font-body text-[14px] leading-[20px] text-[#F7F2E9] font-normal m-0">
          {MOBILE_TAGLINE}
        </p>
      </div>
    </div>
  );
}
