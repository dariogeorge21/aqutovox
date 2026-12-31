import { SiteFooter } from "@/components/footer/SiteFooter";

export default function AboutPage() {
  return (
    <>
      <section
        id="about"
        data-theme="night"
        className="w-full min-h-screen flex items-center px-[20px] min-[1025px]:px-[64px] bg-[#120D0B] text-[#F7F2E9]"
      >
        <div className="max-w-xl pt-[124px]">
          <h1 className="font-headline text-[40px] leading-[48px] min-[1025px]:text-[76px] min-[1025px]:leading-[84px] font-normal m-0">
            Our Story
          </h1>
          <p className="font-body text-[18px] leading-[28px] mt-4 mb-0">
            Faith. Creativity. Technology.
          </p>
        </div>
      </section>
      <SiteFooter />
    </>
  );
}
