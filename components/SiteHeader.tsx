"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import Link from "next/link";
import {
  LEFT_NAV_ITEMS,
  RIGHT_NAV_ITEMS,
  NAV_ITEMS,
  EXPLORE_STORE_HREF,
  EXPLORE_STORE_LABEL,
  ANNOUNCEMENT_DESKTOP,
  ANNOUNCEMENT_MOBILE,
  type NavItem,
} from "@/lib/navigation";
import { MagneticButton } from "@/components/MagneticButton";
import { ProgressRay } from "@/components/ProgressRay";
import { NavPreview } from "@/components/NavPreview";
import { MobileMenu } from "@/components/MobileMenu";
import { useMotion } from "@/components/MotionProvider";

export function SiteHeader() {
  const { reducedMotion, scrollTo } = useMotion();
  const headerRef = useRef<HTMLElement>(null);
  const navRowRef = useRef<HTMLDivElement>(null);
  const menuBtnRef = useRef<HTMLButtonElement>(null);
  const linkRefs = useRef<Record<string, HTMLAnchorElement | null>>({});

  const [isDesktop, setIsDesktop] = useState(true);
  const [canHover, setCanHover] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuOrigin, setMenuOrigin] = useState({ x: 350, y: 64 });
  const [activeId, setActiveId] = useState<string>("apparel");
  const [indicatorStyle, setIndicatorStyle] = useState<{
    left: number;
    opacity: number;
  }>({ left: 0, opacity: 0 });

  // Desktop hover preview state
  const [previewItem, setPreviewItem] = useState<NavItem | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const openTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Track unified breakpoint (>= 1024px desktop, < 1024px mobile)
  useEffect(() => {
    const mqWidth = window.matchMedia("(min-width: 1024px)");
    const mqHover = window.matchMedia("(hover: hover) and (pointer: fine)");
    const update = () => {
      setIsDesktop(mqWidth.matches);
      setCanHover(mqHover.matches);
    };
    update();
    mqWidth.addEventListener("change", update);
    mqHover.addEventListener("change", update);
    return () => {
      mqWidth.removeEventListener("change", update);
      mqHover.removeEventListener("change", update);
    };
  }, []);

  // Scroll behavior: collapse after 80px, hide on scroll down after 400px, show on scroll up
  useEffect(() => {
    let lastY = window.scrollY;
    let ticking = false;

    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const y = window.scrollY;
        setScrolled(y > 80);

        const focusInHeader = headerRef.current?.contains(document.activeElement);
        if (menuOpen || previewOpen || focusInHeader) {
          setHidden(false);
        } else if (y > 400 && y > lastY + 4) {
          setHidden(true);
        } else if (y < lastY - 4 || y <= 400) {
          setHidden(false);
        }

        lastY = y;
        ticking = false;
      });
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [menuOpen, previewOpen]);

  // Active link driven by visible section
  useEffect(() => {
    const sectionEls = NAV_ITEMS.map((item) =>
      document.getElementById(item.sectionId)
    ).filter((el): el is HTMLElement => Boolean(el));

    if (sectionEls.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible.length > 0) {
          const matched = NAV_ITEMS.find(
            (item) => item.sectionId === visible[0].target.id
          );
          if (matched) setActiveId(matched.id);
        }
      },
      { rootMargin: "-30% 0px -50% 0px", threshold: [0.1, 0.25, 0.5] }
    );

    sectionEls.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  // Position the single gliding 6px gold active square
  const updateIndicator = useCallback(() => {
    const targetId = previewOpen && previewItem ? previewItem.id : activeId;
    const linkEl = linkRefs.current[targetId];
    const containerEl = navRowRef.current;
    if (!linkEl || !containerEl || !isDesktop) {
      setIndicatorStyle((prev) => ({ ...prev, opacity: 0 }));
      return;
    }
    const linkRect = linkEl.getBoundingClientRect();
    const containerRect = containerEl.getBoundingClientRect();
    const left = linkRect.left - containerRect.left + linkRect.width / 2 - 3;
    setIndicatorStyle({ left, opacity: 1 });
  }, [activeId, previewOpen, previewItem, isDesktop]);

  useEffect(() => {
    updateIndicator();
    const raf = requestAnimationFrame(updateIndicator);
    window.addEventListener("resize", updateIndicator);

    if (typeof document !== "undefined" && document.fonts?.ready) {
      document.fonts.ready.then(updateIndicator).catch(() => {});
    }

    const navEl = navRowRef.current;
    let ro: ResizeObserver | null = null;
    if (navEl && typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(() => updateIndicator());
      ro.observe(navEl);
    }

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", updateIndicator);
      ro?.disconnect();
    };
  }, [updateIndicator, scrolled]);

  // Hover intent timers for NavPreview (120ms open, 250ms close)
  const clearTimers = () => {
    if (openTimerRef.current) clearTimeout(openTimerRef.current);
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    openTimerRef.current = null;
    closeTimerRef.current = null;
  };

  const handleNavEnter = (item: NavItem) => {
    if (!isDesktop || !canHover) return;
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    if (previewOpen) {
      setPreviewItem(item);
      return;
    }
    if (openTimerRef.current) clearTimeout(openTimerRef.current);
    openTimerRef.current = setTimeout(() => {
      setPreviewItem(item);
      setPreviewOpen(true);
    }, 120);
  };

  const handlePreviewLeave = () => {
    if (openTimerRef.current) {
      clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
    closeTimerRef.current = setTimeout(() => {
      setPreviewOpen(false);
    }, 250);
  };

  const handlePreviewEnter = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  // Close preview on Escape
  useEffect(() => {
    if (!previewOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        clearTimers();
        setPreviewOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [previewOpen]);

  // Never hide while focus is inside the header
  const handleFocusIn = () => setHidden(false);

  const handleToggleMenu = () => {
    const btn = menuBtnRef.current;
    if (btn) {
      const rect = btn.getBoundingClientRect();
      setMenuOrigin({
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2,
      });
    }
    setMenuOpen((prev) => !prev);
  };

  const handleNavigate = (href: string, sectionId?: string) => {
    clearTimers();
    setPreviewOpen(false);
    if (href.startsWith("/#") && sectionId) {
      const el = document.getElementById(sectionId);
      if (el) {
        scrollTo(el, { offset: -64 });
      }
    } else if (href === "/") {
      scrollTo(0);
    }
  };

  const handleLinkClick = (
    item: NavItem,
    e: React.MouseEvent<HTMLAnchorElement>
  ) => {
    if (item.href.startsWith("/#")) {
      const el = document.getElementById(item.sectionId);
      if (el) {
        e.preventDefault();
        setActiveId(item.id);
        handleNavigate(item.href, item.sectionId);
      }
    }
  };

  return (
    <>
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>

      {/* ProgressRay stays fixed at top edge when header hides */}
      {hidden && <ProgressRay headerHidden={true} isDesktop={isDesktop} />}

      <header
        ref={headerRef}
        onFocusCapture={handleFocusIn}
        onMouseLeave={isDesktop && canHover ? handlePreviewLeave : undefined}
        className="fixed top-0 left-0 w-full z-50"
        style={{
          transform: hidden ? "translateY(-100%)" : "translateY(0%)",
          transition: reducedMotion
            ? "opacity 0.2s ease"
            : "transform 0.35s cubic-bezier(0.65, 0, 0.35, 1)",
        }}
      >
        {/* Top burgundy announcement strip — collapses after 80px scroll */}
        <div
          aria-hidden={scrolled}
          className="w-full bg-[#681F35] overflow-hidden"
          style={{
            height: scrolled ? "0px" : isDesktop ? "36px" : "32px",
            opacity: scrolled ? 0 : 1,
            transition: reducedMotion
              ? "opacity 0.2s ease"
              : "height 0.35s cubic-bezier(0.65, 0, 0.35, 1), opacity 0.25s ease",
          }}
        >
          <div className="w-full h-full flex items-center justify-center px-[20px] min-[1024px]:px-[64px]">
            <p className="font-body text-[13px] leading-none text-[#F7F2E9] m-0 text-center">
              <span className="hidden min-[1024px]:inline">
                {ANNOUNCEMENT_DESKTOP}
              </span>
              <span className="min-[1024px]:hidden">{ANNOUNCEMENT_MOBILE}</span>
            </p>
          </div>
        </div>

        {/* Navigation row */}
        <div
          ref={navRowRef}
          className="relative w-full"
          style={{
            height: isDesktop
              ? scrolled
                ? "64px"
                : "88px"
              : scrolled
                ? "56px"
                : "64px",
            backgroundColor: scrolled ? "color-mix(in srgb, var(--bg) 82%, transparent)" : "transparent",
            backdropFilter: scrolled ? "blur(14px) saturate(135%)" : "none",
            WebkitBackdropFilter: scrolled ? "blur(14px) saturate(135%)" : "none",
            color: "var(--fg)",
            transition: reducedMotion
              ? "background-color 0.2s ease"
              : "height 0.35s cubic-bezier(0.65, 0, 0.35, 1), background-color 0.3s ease, backdrop-filter 0.3s ease",
          }}
        >
          {/* Desktop layout (>= 1025px) */}
          <div className="hidden min-[1024px]:grid w-full h-full px-[64px] grid-cols-[1fr_auto_1fr] items-center">
            {/* Left links */}
            <nav
              aria-label="Primary navigation"
              className="flex items-center gap-[36px] justify-self-start"
            >
              {LEFT_NAV_ITEMS.map((item) => (
                <Link
                  key={item.id}
                  href={item.href}
                  ref={(el) => {
                    linkRefs.current[item.id] = el;
                  }}
                  data-opening-reveal
                  onMouseEnter={() => handleNavEnter(item)}
                  onClick={(e) => handleLinkClick(item, e)}
                  className="relative font-body text-[15px] leading-[22px] text-[var(--fg)] no-underline transition-opacity duration-150 hover:opacity-80"
                >
                  {item.label}
                </Link>
              ))}
            </nav>

            {/* Exact center: symbol + wordmark (wordmark masks away after 80px) */}
            <Link
              href="/"
              aria-label="AQUTOVOX home"
              onClick={(e) => {
                if (window.location.pathname === "/") {
                  e.preventDefault();
                  scrollTo(0);
                }
              }}
              className="justify-self-center flex items-center gap-[12px] no-underline"
            >
              <img
                data-header-logo-target
                src="/images/aqutovox_symbol_white.png"
                alt="AQUTOVOX monstrance symbol"
                className="w-auto object-contain"
                style={{
                  height: scrolled ? "40px" : "52px",
                  transition: reducedMotion
                    ? "none"
                    : "height 0.35s cubic-bezier(0.65, 0, 0.35, 1)",
                }}
              />
              <span
                className="wordmark-mask flex items-center"
                data-hidden={scrolled ? "true" : "false"}
              >
                <img
                  src="/images/aqutovox_wordmark_white.png"
                  alt="AQUTOVOX"
                  className="h-[18px] w-auto object-contain"
                />
              </span>
            </Link>

            {/* Right: Our Story + Explore store */}
            <div className="justify-self-end flex items-center gap-[36px]">
              {RIGHT_NAV_ITEMS.map((item) => (
                <Link
                  key={item.id}
                  href={item.href}
                  ref={(el) => {
                    linkRefs.current[item.id] = el;
                  }}
                  data-opening-reveal
                  onMouseEnter={() => handleNavEnter(item)}
                  onClick={(e) => handleLinkClick(item, e)}
                  className="relative font-body text-[15px] leading-[22px] text-[var(--fg)] no-underline transition-opacity duration-150 hover:opacity-80"
                >
                  {item.label}
                </Link>
              ))}
              <div data-opening-reveal>
                <MagneticButton
                  href={EXPLORE_STORE_HREF}
                  onClick={(e) => {
                    const el = document.getElementById("order");
                    if (el) {
                      e.preventDefault();
                      handleNavigate(EXPLORE_STORE_HREF, "order");
                    }
                  }}
                >
                  {EXPLORE_STORE_LABEL}
                </MagneticButton>
              </div>
            </div>
          </div>

          {/* Mobile & Tablet layout (<= 1024px) */}
          <div className="min-[1024px]:hidden w-full h-full px-[20px] flex items-center justify-between">
            <Link
              href="/"
              aria-label="AQUTOVOX home"
              onClick={(e) => {
                if (window.location.pathname === "/") {
                  e.preventDefault();
                  scrollTo(0);
                }
              }}
              className="flex items-center gap-[10px] no-underline"
            >
              <img
                data-header-logo-target
                src="/images/aqutovox_symbol_white.png"
                alt="AQUTOVOX monstrance symbol"
                className="w-auto object-contain"
                style={{
                  height: scrolled ? "34px" : "40px",
                  transition: reducedMotion
                    ? "none"
                    : "height 0.35s cubic-bezier(0.65, 0, 0.35, 1)",
                }}
              />
              <span
                className="wordmark-mask flex items-center"
                data-hidden={scrolled ? "true" : "false"}
              >
                <img
                  src="/images/aqutovox_wordmark_white.png"
                  alt="AQUTOVOX"
                  className="h-[14px] w-auto object-contain"
                />
              </span>
            </Link>

            <button
              ref={menuBtnRef}
              type="button"
              onClick={handleToggleMenu}
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
              data-opening-reveal
              data-component-id="button-icon"
              data-component-type="button"
              data-component-variant="icon"
              className="relative w-[48px] h-[48px] -mr-[12px] bg-transparent text-[var(--fg)] inline-flex items-center justify-center cursor-pointer"
            >
              <span
                className="block w-[24px] h-[1px] bg-current absolute"
                style={{
                  transform: menuOpen
                    ? "translateY(0px) rotate(45deg)"
                    : "translateY(-4.5px) rotate(0deg)",
                  transition: reducedMotion
                    ? "none"
                    : "transform 0.35s cubic-bezier(0.16, 1, 0.3, 1)",
                }}
              />
              <span
                className="block w-[24px] h-[1px] bg-current absolute"
                style={{
                  transform: menuOpen
                    ? "translateY(0px) rotate(-45deg)"
                    : "translateY(4.5px) rotate(0deg)",
                  transition: reducedMotion
                    ? "none"
                    : "transform 0.35s cubic-bezier(0.16, 1, 0.3, 1)",
                }}
              />
            </button>
          </div>

          {/* Single 6px gold active square gliding between desktop links */}
          <span
            aria-hidden="true"
            className="hidden min-[1024px]:block pointer-events-none absolute bottom-[18px] w-[6px] h-[6px] bg-[#C8963E]"
            style={{
              left: 0,
              transform: `translate3d(${indicatorStyle.left}px, ${scrolled ? "8px" : "0px"}, 0)`,
              opacity: indicatorStyle.opacity,
              transition: reducedMotion
                ? "opacity 0.2s ease"
                : "transform 0.45s cubic-bezier(0.34, 1.35, 0.64, 1), opacity 0.2s ease",
            }}
          />

          {/* ProgressRay along bottom edge of nav row when header is visible */}
          {!hidden && <ProgressRay headerHidden={false} isDesktop={isDesktop} />}
        </div>

        {/* Desktop Hover Preview Panel */}
        {isDesktop && canHover && (
          <NavPreview
            item={previewItem}
            isOpen={previewOpen}
            onMouseEnter={handlePreviewEnter}
            onMouseLeave={handlePreviewLeave}
            onNavigate={(item, e) => handleLinkClick(item, e)}
          />
        )}
      </header>

      {/* Mobile full-screen burgundy menu */}
      <MobileMenu
        isOpen={menuOpen}
        origin={menuOrigin}
        onClose={() => setMenuOpen(false)}
        onNavigate={handleNavigate}
        returnFocusRef={menuBtnRef}
      />
    </>
  );
}
