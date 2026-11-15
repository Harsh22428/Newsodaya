import { LogoMark } from '@/components/layout/Logo'

export default function Loading() {
  return (
    <div role="status" className="flex min-h-[50dvh] items-center justify-center py-12">
      <span className="motion-safe:animate-pulse"><LogoMark size={80} /></span>
      <span className="sr-only">लोड हो रहा है…</span>
    </div>
  )
}
