export default function Loading() {
  return (
    <div
      aria-label="Loading"
      className="w-full min-h-[100svh] bg-[#F7F2E9] px-[20px] min-[1024px]:px-[64px] flex items-center justify-center"
    >
      <div className="w-full max-w-[960px] grid grid-cols-1 min-[1024px]:grid-cols-12 gap-8 items-center">
        {/* Flat shirt silhouette skeleton */}
        <div className="min-[1024px]:col-span-7 flex flex-col items-center">
          <div className="relative w-[260px] min-[1024px]:w-[320px] h-[300px] min-[1024px]:h-[360px] flex flex-col items-center">
            <div className="w-full h-[110px] min-[1024px]:h-[132px] bg-[#681F35]/10" />
            <div className="w-[170px] min-[1024px]:w-[208px] h-[190px] min-[1024px]:h-[228px] bg-[#681F35]/10" />
          </div>
          <div className="w-[96px] h-[12px] bg-[#681F35]/10 mt-4" />
        </div>

        {/* Order panel skeleton */}
        <div className="min-[1024px]:col-span-5 flex flex-col items-start gap-4">
          <div className="w-[104px] h-[12px] bg-[#681F35]/10" />
          <div className="w-[160px] h-[44px] bg-[#681F35]/10" />
          <div className="w-[72px] h-[24px] bg-[#681F35]/10 mb-2" />
          <div className="flex gap-2">
            <div className="w-[72px] h-[36px] bg-[#681F35]/10" />
            <div className="w-[72px] h-[36px] bg-[#681F35]/10" />
          </div>
          <div className="flex gap-2 mb-2">
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className="w-[40px] h-[40px] bg-[#681F35]/10" />
            ))}
          </div>
          <div className="w-full h-[52px] bg-[#681F35]/10" />
        </div>
      </div>
    </div>
  );
}
