import Image from 'next/image';

export function PlayerPoster() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 flex items-center justify-center gap-2 bg-black sm:gap-3">
      <Image src="/liangjia.png" alt="" width={48} height={48} unoptimized className="h-7 w-7 rounded-lg sm:h-12 sm:w-12" />
      <span className="brand-gradient text-xl font-bold sm:text-4xl">TVShiJie</span>
    </div>
  );
}
