import Image from 'next/image'
import type { Lang } from '@/lib/i18n'

export function LogoMark({ size = 32 }: { size?: number }) {
  return <Image src="/brand/newsodaya-mark.png" width={size} height={size} alt="" className="shrink-0 object-contain" />
}

export function Logo({ size = 'md' }: { lang?: Lang; size?: 'md' | 'lg' }) {
  return (
    <span className="site-wordmark">
      <Image
        src="/brand/newsodaya-horizontal-globe.png"
        width={1000}
        height={243}
        alt="Newsodaya - Sach Ki Pahli Kiran"
        priority={size === 'md'}
        className={size === 'lg' ? 'h-auto w-[240px]' : 'h-auto w-[160px] sm:w-[200px]'}
      />
    </span>
  )
}
