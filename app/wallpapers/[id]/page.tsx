import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  WALLPAPERS,
  getWallpaperById,
  formatBytes,
} from "@/lib/wallpapers";
import { SiteFooter } from "@/components/footer/SiteFooter";

export function generateStaticParams() {
  return WALLPAPERS.map((w) => ({ id: w.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const item = getWallpaperById(id);
  if (!item) return { title: "Not found | AQUTOVOX" };
  return {
    title: `${item.title} — Wallpapers | AQUTOVOX`,
    description: `${item.category}. ${item.alt}`,
    alternates: {
      canonical: `/wallpapers/${item.id}`,
    },
  };
}

export default async function WallpaperDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const item = getWallpaperById(id);
  if (!item) notFound();

  return (
    <>
      <section
        data-theme="night"
        className="w-full min-h-[100svh] text-[#F7F2E9] px-[20px] min-[1024px]:px-[64px] pt-[108px] pb-[64px] flex flex-col justify-between gap-10"
        style={{ backgroundColor: item.toneHex }}
      >
        <div className="w-full max-w-[1440px] mx-auto flex flex-col gap-8">
          <Link
            href="/wallpapers"
            className="hero-underline-link self-start text-[15px]"
          >
            Back to wallpapers
          </Link>

          <div className="w-full flex items-center justify-center bg-[#120D0B]/40">
            <img
              src={item.src}
              alt={item.alt}
              className="max-h-[68svh] w-auto max-w-full object-contain block"
            />
          </div>

          <div className="w-full flex flex-col min-[1024px]:flex-row min-[1024px]:items-end justify-between gap-6">
            <div>
              <h1 className="font-headline font-normal text-[44px] min-[1024px]:text-[64px] leading-none text-[#F7F2E9] m-0 mb-3">
                {item.title}
              </h1>
              <p className="font-body text-[16px] text-[#F7F2E9]/75 m-0">
                {item.category} — {item.width} × {item.height} ({formatBytes(item.fileSizeBytes)})
              </p>
            </div>

            <a
              href={item.src}
              download
              className="h-[56px] px-8 bg-[#F7F2E9] text-[#681F35] font-body text-[15px] font-medium inline-flex items-center justify-center no-underline hover:bg-[#FAE7D5] transition-colors shrink-0"
            >
              Download wallpaper
            </a>
          </div>
        </div>
      </section>
      <SiteFooter />
    </>
  );
}
