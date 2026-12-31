"use client";

import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  getWallpaperCategories,
  type WallpaperItem,
} from "@/lib/wallpapers";
import { useMotion } from "@/components/MotionProvider";
import { WallpaperLightbox } from "@/components/wallpapers/WallpaperLightbox";

const WallpaperGalleryScene = dynamic(
  () =>
    import("@/components/wallpapers/WallpaperGalleryScene").then(
      (m) => m.WallpaperGalleryScene
    ),
  { ssr: false }
);

const VIEW_STORAGE_KEY = "aqutovox_wallpapers_view_v1";

function isWebGLSupported(): boolean {
  try {
    const c = document.createElement("canvas");
    return !!(
      window.WebGLRenderingContext &&
      (c.getContext("webgl2") || c.getContext("webgl"))
    );
  } catch {
    return false;
  }
}

interface WallpaperGalleryProps {
  items: WallpaperItem[];
  queryFailed?: boolean;
  onRetry?: () => void;
}

export function WallpaperGallery({
  items,
  queryFailed = false,
  onRetry,
}: WallpaperGalleryProps) {
  const router = useRouter();
  const { reducedMotion } = useMotion();
  const wrapperRef = useRef<HTMLElement>(null);
  const fullBtnRef = useRef<HTMLButtonElement>(null);

  const activeIndexRef = useRef(0);
  const velocityRef = useRef(0);
  const pointerRef = useRef({ x: 0, y: 0 });
  const dragStartRef = useRef<{ x: number; y: number; index: number } | null>(null);

  const [isMobile, setIsMobile] = useState(false);
  const [canHover, setCanHover] = useState(false);
  const [webglOk, setWebglOk] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);
  const [viewMode, setViewMode] = useState<"gallery" | "list">("gallery");
  const [activeCategory, setActiveCategory] = useState<string>("All");
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [listHover, setListHover] = useState<{ item: WallpaperItem; x: number; y: number } | null>(null);

  const categories = useMemo(() => getWallpaperCategories(items), [items]);
  const showCategoryFilter = categories.length >= 2;

  const filteredItems = useMemo(() => {
    if (activeCategory === "All") return items;
    return items.filter((w) => w.category === activeCategory);
  }, [items, activeCategory]);

  const activeItem = filteredItems[Math.min(activeIndex, Math.max(0, filteredItems.length - 1))] ?? null;

  useEffect(() => {
    const mqMobile = window.matchMedia("(max-width: 1023px)");
    const mqHover = window.matchMedia("(hover: hover) and (pointer: fine)");
    const update = () => {
      setIsMobile(mqMobile.matches);
      setCanHover(mqHover.matches);
    };
    update();
    mqMobile.addEventListener("change", update);
    mqHover.addEventListener("change", update);
    return () => {
      mqMobile.removeEventListener("change", update);
      mqHover.removeEventListener("change", update);
    };
  }, []);

  useEffect(() => {
    if (reducedMotion) {
      setViewMode("list");
      return;
    }
    try {
      const saved = sessionStorage.getItem(VIEW_STORAGE_KEY);
      if (saved === "list" || saved === "gallery") setViewMode(saved);
    } catch {
      // sessionStorage may be blocked
    }
    if (isWebGLSupported()) setWebglOk(true);
  }, [reducedMotion]);

  const handleSetView = (mode: "gallery" | "list") => {
    setViewMode(mode);
    try {
      sessionStorage.setItem(VIEW_STORAGE_KEY, mode);
    } catch {
      // ignore
    }
  };

  // Sync activeIndex to ref for R3F damping
  useEffect(() => {
    activeIndexRef.current = activeIndex;
  }, [activeIndex]);

  // Reset active index when filter changes
  useEffect(() => {
    setActiveIndex(0);
    activeIndexRef.current = 0;
  }, [activeCategory]);

  // Vertical scroll turns the gallery arc/spiral (desktop & mobile)
  useEffect(() => {
    if (viewMode !== "gallery" || reducedMotion || filteredItems.length <= 1) return;

    let rafId = 0;
    let lastScrollY = window.scrollY;

    const tick = () => {
      const el = wrapperRef.current;
      if (el) {
        const rect = el.getBoundingClientRect();
        const scrollable = Math.max(1, el.offsetHeight - window.innerHeight);
        const progress = Math.max(0, Math.min(1, -rect.top / scrollable));
        const targetFloat = progress * (filteredItems.length - 1);
        const rounded = Math.round(targetFloat);
        activeIndexRef.current = targetFloat;
        velocityRef.current = (window.scrollY - lastScrollY) * 0.08;
        lastScrollY = window.scrollY;
        setActiveIndex((prev) => (prev !== rounded ? rounded : prev));
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [viewMode, reducedMotion, filteredItems.length]);

  // Keyboard arrow navigation & Enter to open
  useEffect(() => {
    if (viewMode !== "gallery") return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (lightboxOpen) return;
      if (e.key === "ArrowRight") {
        e.preventDefault();
        setActiveIndex((i) => Math.min(filteredItems.length - 1, i + 1));
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        setActiveIndex((i) => Math.max(0, i - 1));
      } else if (e.key === "Enter" && activeItem) {
        const tag = (document.activeElement?.tagName || "").toLowerCase();
        if (tag !== "a" && tag !== "button") {
          router.push(`/wallpapers/${activeItem.id}`);
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [viewMode, lightboxOpen, filteredItems.length, activeItem, router]);

  // Horizontal drag turns gallery
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (viewMode !== "gallery" || filteredItems.length <= 1) return;
    dragStartRef.current = { x: e.clientX, y: e.clientY, index: activeIndexRef.current };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (canHover && !isMobile) {
      pointerRef.current.x = (e.clientX / window.innerWidth - 0.5) * 2;
      pointerRef.current.y = -((e.clientY / window.innerHeight - 0.5) * 2);
    }
    if (!dragStartRef.current || filteredItems.length <= 1) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    // Let clearly vertical swipes scroll the page naturally
    if (Math.abs(dx) > Math.abs(dy) * 1.2 && Math.abs(dx) > 12) {
      const nextFloat = dragStartRef.current.index - dx / (isMobile ? 220 : 320);
      const clamped = Math.max(-0.2, Math.min(filteredItems.length - 0.8, nextFloat));
      velocityRef.current = -dx * 0.01;
      activeIndexRef.current = clamped;
      const snapped = Math.max(0, Math.min(filteredItems.length - 1, Math.round(clamped)));
      setActiveIndex(snapped);
    }
  };

  const handlePointerUp = () => {
    if (!dragStartRef.current) return;
    dragStartRef.current = null;
    const snapped = Math.max(
      0,
      Math.min(filteredItems.length - 1, Math.round(activeIndexRef.current))
    );
    activeIndexRef.current = snapped;
    setActiveIndex(snapped);
  };

  const handleSelectItem = useCallback(
    (idx: number) => {
      if (idx === activeIndex && filteredItems[idx]) {
        router.push(`/wallpapers/${filteredItems[idx].id}`);
      } else {
        setActiveIndex(idx);
        activeIndexRef.current = idx;
      }
    },
    [activeIndex, filteredItems, router]
  );

  const handleReady = useCallback(() => setSceneReady(true), []);

  const bgTone = activeItem?.toneHex || "#120D0B";

  if (queryFailed) {
    return (
      <section className="w-full min-h-[100svh] bg-[#120D0B] text-[#F7F2E9] flex flex-col items-center justify-center gap-6 px-[20px]">
        <p className="font-headline text-[32px] m-0">Could not load the wallpapers.</p>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="h-[52px] px-7 bg-[#F7F2E9] text-[#681F35] font-body text-[15px] cursor-pointer"
          >
            Try again
          </button>
        )}
      </section>
    );
  }

  if (items.length === 0) {
    return (
      <section className="w-full min-h-[100svh] bg-[#120D0B] text-[#F7F2E9] flex flex-col items-center justify-center px-[20px]">
        <h1 className="font-headline text-[44px] min-[1024px]:text-[72px] font-normal m-0 mb-4">
          Inspiration for your screen.
        </h1>
        <p className="font-body text-[18px] text-[#F7F2E9]/80 m-0">
          More creations coming soon.
        </p>
      </section>
    );
  }

  const use3DGallery = viewMode === "gallery" && webglOk && !reducedMotion;
  const stageHeightVh =
    viewMode === "gallery" && !reducedMotion
      ? `${Math.max(1, filteredItems.length) * 60 + 100}vh`
      : "auto";

  return (
    <>
      <section
        ref={wrapperRef}
        data-theme="night"
        aria-label="Wallpapers gallery"
        className="relative w-full text-[#F7F2E9] transition-colors duration-700"
        style={{
          backgroundColor: bgTone,
          height: stageHeightVh,
        }}
      >
        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className={`w-full overflow-hidden flex flex-col justify-between px-[20px] min-[1024px]:px-[64px] pt-[96px] min-[1024px]:pt-[108px] pb-[32px] min-[1024px]:pb-[48px] ${
            viewMode === "gallery" && !reducedMotion
              ? "sticky top-0 h-[100svh]"
              : "relative min-h-[100svh]"
          }`}
          style={{
            paddingBottom: isMobile
              ? "calc(2rem + env(safe-area-inset-bottom, 0px))"
              : undefined,
          }}
        >
          {/* Top bar: Category filters (if >=2 real categories) + Gallery / List switch */}
          <div className="relative z-30 w-full flex flex-wrap items-center justify-between gap-4">
            {showCategoryFilter ? (
              <div
                role="tablist"
                aria-label="Wallpaper categories"
                className="flex items-center gap-2 flex-wrap"
              >
                {["All", ...categories].map((cat) => {
                  const selected = activeCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => setActiveCategory(cat)}
                      className={`h-[40px] px-4 font-body text-[14px] cursor-pointer transition-colors border ${
                        selected
                          ? "bg-[#F7F2E9] text-[#681F35] border-[#F7F2E9]"
                          : "bg-transparent text-[#F7F2E9] border-[#F7F2E9]/30 hover:border-[#C8963E]"
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div />
            )}

            <div className="flex items-center border border-[#F7F2E9]/30">
              {(["gallery", "list"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  aria-pressed={viewMode === m}
                  onClick={() => handleSetView(m)}
                  className={`h-[40px] px-4 font-body text-[14px] capitalize cursor-pointer transition-colors border-0 ${
                    viewMode === m
                      ? "bg-[#F7F2E9] text-[#681F35]"
                      : "bg-transparent text-[#F7F2E9] hover:text-[#C8963E]"
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          {/* GALLERY VIEW */}
          {viewMode === "gallery" ? (
            <>
              {/* Giant low-contrast editorial <h1> behind the 3D planes */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-0 flex items-center justify-center px-[20px] min-[1024px]:px-[64px]"
              >
                <span
                  className="font-headline font-normal text-[#F7F2E9]/[0.08] text-center leading-none select-none"
                  style={{ fontSize: "clamp(48px, min(9.5vw, 15svh), 152px)" }}
                >
                  Inspiration for your screen.
                </span>
              </div>
              <h1 className="sr-only">Inspiration for your screen.</h1>

              {/* 3D R3F Gallery Canvas */}
              {use3DGallery ? (
                <div
                  className="absolute inset-0 z-10"
                  style={{
                    opacity: sceneReady ? 1 : 0,
                    transition: "opacity 0.5s ease",
                  }}
                >
                  <WallpaperGalleryScene
                    items={filteredItems}
                    isMobile={isMobile}
                    canHover={canHover}
                    activeIndexRef={activeIndexRef}
                    velocityRef={velocityRef}
                    pointerRef={pointerRef}
                    onSelectItem={handleSelectItem}
                    onReady={handleReady}
                  />
                </div>
              ) : (
                activeItem && (
                  <div className="relative z-10 flex-1 flex items-center justify-center py-6">
                    <Link href={`/wallpapers/${activeItem.id}`} className="block max-h-[58svh]">
                      <img
                        src={activeItem.src}
                        alt={activeItem.alt}
                        className="max-h-[58svh] w-auto object-contain block"
                      />
                    </Link>
                  </div>
                )
              )}

              {/* Bottom row: active title & category (left) + download & full screen (right) */}
              {activeItem && (
                <div className="relative z-30 w-full flex flex-col min-[1024px]:flex-row min-[1024px]:items-end justify-between gap-6">
                  <div className="overflow-hidden">
                    <p
                      key={activeItem.id}
                      className="font-headline font-normal text-[36px] min-[1024px]:text-[48px] leading-none text-[#F7F2E9] m-0 mb-2"
                    >
                      {activeItem.title}
                    </p>
                    <p className="font-body text-[15px] text-[#F7F2E9]/75 m-0">
                      {activeItem.category}
                      {filteredItems.length === 1 && " — More creations coming soon."}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-5">
                    <a
                      href={activeItem.src}
                      download
                      className="h-[52px] min-h-[48px] px-7 bg-[#F7F2E9] text-[#681F35] font-body text-[15px] font-medium inline-flex items-center justify-center no-underline hover:bg-[#FAE7D5] transition-colors"
                    >
                      Download wallpaper
                    </a>
                    <button
                      ref={fullBtnRef}
                      type="button"
                      onClick={() => setLightboxOpen(true)}
                      className="hero-underline-link min-h-[48px] bg-transparent border-0 cursor-pointer"
                    >
                      View full screen
                    </button>
                  </div>
                </div>
              )}
            </>
          ) : (
            /* LIST VIEW */
            <div className="relative z-20 flex-1 w-full max-w-[1312px] mx-auto pt-8 pb-12">
              <h1 className="font-headline font-normal text-[44px] min-[1024px]:text-[68px] leading-tight text-[#F7F2E9] m-0 mb-10">
                Inspiration for your screen.
              </h1>

              <div className="w-full flex flex-col border-t border-[#F7F2E9]/20">
                {filteredItems.map((item) => (
                  <Link
                    key={item.id}
                    href={`/wallpapers/${item.id}`}
                    onMouseMove={(e) => {
                      if (canHover && !isMobile) {
                        setListHover({ item, x: e.clientX, y: e.clientY });
                      }
                    }}
                    onMouseLeave={() => setListHover(null)}
                    className="w-full py-6 border-b border-[#F7F2E9]/20 flex items-center justify-between gap-6 no-underline text-[#F7F2E9] hover:text-[#C8963E] transition-colors"
                  >
                    <div className="flex items-center gap-5">
                      {isMobile && (
                        <img
                          src={item.src}
                          alt={item.alt}
                          className="w-[72px] h-[44px] object-cover shrink-0"
                        />
                      )}
                      <div>
                        <p className="font-headline text-[30px] min-[1024px]:text-[44px] leading-none font-normal m-0">
                          {item.title}
                        </p>
                        <p className="font-body text-[14px] text-[#F7F2E9]/70 m-0 mt-1">
                          {item.category}
                        </p>
                      </div>
                    </div>
                    <span className="font-body text-[14px] text-[#F7F2E9]/70 shrink-0">
                      {item.width} × {item.height}
                    </span>
                  </Link>
                ))}
              </div>

              {/* Desktop cursor-following preview thumbnail in List view */}
              {listHover && canHover && !isMobile && (
                <img
                  src={listHover.item.src}
                  alt=""
                  aria-hidden="true"
                  className="pointer-events-none fixed z-40 w-[260px] h-auto object-contain"
                  style={{
                    left: listHover.x + 24,
                    top: listHover.y - 72,
                  }}
                />
              )}
            </div>
          )}
        </div>
      </section>

      {activeItem && (
        <WallpaperLightbox
          isOpen={lightboxOpen}
          imageSrc={activeItem.src}
          title={activeItem.title}
          alt={activeItem.alt}
          onClose={() => setLightboxOpen(false)}
          returnFocusRef={fullBtnRef}
        />
      )}
    </>
  );
}
