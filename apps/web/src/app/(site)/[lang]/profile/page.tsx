import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { isLang, localePath } from '@/lib/routing'
import { apiFetch, getCurrentUser } from '@/lib/session'
import { logoutAction } from '@/app/actions/auth'
import { Avatar, StatusPill } from '@/components/ui'
import { formatDate } from '@/lib/format'
import { DeleteAccountButton } from '@/components/auth/DeleteAccountButton'

export const metadata: Metadata = {
  title: 'प्रोफाइल',
  robots: { index: false, follow: false },
}

interface MyReport {
  id: number
  title: string
  category: string
  status: string
  rejectReason: string | null
  publishedAt: string | null
  expiresAt: string | null
  metooCount: string | number | null
  createdAt: string
}

export default async function ProfilePage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params
  if (!isLang(lang)) notFound()

  const user = await getCurrentUser()
  if (!user) redirect(localePath('/login?next=/profile', lang))

  const reports = await apiFetch<MyReport[]>('/me/public-reports')
  const mine = reports.ok ? reports.data : []

  return (
    <div className="wrap max-w-[720px] py-8">
      <header className="mb-8 flex items-center gap-4">
        <Avatar src={user.photoUrl} name={user.name} size={64} />
        <div className="min-w-0">
          <h1 className="font-display text-2xl font-bold tracking-[-0.015em]">{user.name}</h1>
          <p className="truncate text-sm text-[var(--fg-soft)]">{user.email}</p>
          {user.phone && <p className="text-sm text-[var(--fg-soft)]">{user.phone}</p>}
        </div>
        <form action={logoutAction} className="ml-auto">
          <button type="submit" className="btn btn-ghost px-4 py-2 text-sm">
            लॉगआउट
          </button>
        </form>
      </header>

      <nav className="mb-8 flex flex-wrap gap-3">
        <Link href={localePath('/bookmarks', lang)} className="btn btn-ghost px-4 py-2 text-sm">
          सेव की गई खबरें
        </Link>
        <Link href={localePath('/public-report/new', lang)} className="btn btn-primary px-4 py-2 text-sm">
          ＋ समस्या पोस्ट करें
        </Link>
        <Link href={localePath('/city', lang)} className="btn btn-ghost px-4 py-2 text-sm">
          शहर बदलें
        </Link>
      </nav>

      <section className="mb-10">
        <h2 className="mb-3 border-b-2 border-[var(--fg)] pb-2 font-display text-xl font-bold">
          मेरी पब्लिक रिपोर्ट
        </h2>
        {mine.length === 0 ? (
          <p className="py-6 text-sm text-[var(--fg-soft)]">
            आपने अभी कोई रिपोर्ट पोस्ट नहीं की है।
          </p>
        ) : (
          <ul className="divide-y divide-[var(--border)]">
            {mine.map((r) => (
              <li key={r.id} className="py-4">
                <div className="mb-1 flex flex-wrap items-center gap-2">
                  <StatusPill status={r.status} />
                  <span className="text-xs text-[var(--fg-soft)]">
                    {formatDate(r.createdAt)}
                  </span>
                  {r.status === 'approved' && r.expiresAt && (
                    <span className="text-xs text-[var(--fg-faint)]">
                      · {formatDate(r.expiresAt)} तक दिखेगी
                    </span>
                  )}
                </div>
                <p className="font-display font-bold">{r.title}</p>
                {r.status === 'rejected' && r.rejectReason && (
                  <p className="mt-1 text-sm text-[var(--breaking)]">
                    कारण: {r.rejectReason}
                  </p>
                )}
                {r.status === 'pending' && (
                  <p className="mt-1 text-sm text-[var(--fg-soft)]">
                    मॉडरेशन के बाद यह सार्वजनिक होगी।
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Account deletion has to be reachable in-app. Play Store has required
          it since 2024, and the DPDP Act makes erasure a right. */}
      <section className="rounded-lg border border-[var(--border)] p-5">
        <h2 className="font-display text-lg font-bold">खाता हटाएँ</h2>
        <p className="mt-1 mb-4 text-sm text-[var(--fg-soft)]">
          खाता हटाने पर आपकी जानकारी हटा दी जाएगी। पहले से प्रकाशित पब्लिक रिपोर्ट कानूनी
          रिकॉर्ड के लिए सुरक्षित रहती हैं।
        </p>
        <DeleteAccountButton />
      </section>
    </div>
  )
}
