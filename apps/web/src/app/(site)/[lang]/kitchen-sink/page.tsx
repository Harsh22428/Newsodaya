import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import type { ArticleCard as Card, PublicReport, ShortNewsItem } from '@newsodaya/types'
import { isLang } from '@/lib/routing'
import { AdSlot } from '@/components/ads/AdSlot'
import {
  Avatar,
  BlockTitle,
  Button,
  Chip,
  DividerOr,
  EditorialBadge,
  EmptyState,
  Field,
  Kicker,
  StatusPill,
} from '@/components/ui'
import { ArticleRow, BreakingBox, CardGrid, CityPrompt, LeadStory } from '@/components/home'
import { FlashItem, ShortNewsPreview } from '@/components/shortnews'
import { ReportItem, UgcDisclaimer } from '@/components/publicreport'
import { PredictionCard, ZodiacGrid } from '@/components/rashifal'
import { TextSizeControl } from '@/components/article'
import { ShareRow } from '@/components/article/ShareRow'

export const metadata: Metadata = {
  title: 'Kitchen Sink',
  // Noindex: this is a component gallery, not content. Letting it into the
  // index is exactly the "thin content" signal ADSENSE §2 warns about.
  robots: { index: false, follow: false },
}

/**
 * Every component, in one page, in whatever theme is active.
 *
 * This is the CLS check surface: the Lighthouse gate runs here, and an AdSlot
 * that fails to reserve its height shows up immediately rather than in
 * production.
 */
const mockArticle = (id: number, title: string, breaking = false): Card => ({
  id,
  slug: 'demo-story',
  href: `/news/demo-story-${id}`,
  title,
  standfirst: 'प्रशासन ने नौ राहत शिविर बनाए, NDRF की दो टीमें तैनात। 600 से ज़्यादा लोग सुरक्षित।',
  heroImage: null,
  section: { id: 1, slug: 'news', name_hi: 'न्यूज़', name_en: 'News' },
  city: { id: 1, slug: 'gonda', name_hi: 'गोंडा', name_en: 'Gonda' },
  author: { id: 1, slug: 'demo', displayName: 'रमेश कुमार वर्मा', designation: 'जिला संवाददाता' },
  publishedAt: new Date(Date.now() - id * 900_000).toISOString(),
  isBreaking: breaking,
  isEditorPick: false,
  language: 'hi',
  format: 'standard',
})

const mockFlash = (id: number, editorial = false): ShortNewsItem => ({
  id,
  text: 'गोंडा के 14 गाँवों में सरयू का पानी घुसा, नौ राहत शिविर बनाए गए।',
  image: null,
  section: null,
  city: { id: 1, slug: 'gonda', name_hi: 'गोंडा', name_en: 'Gonda' },
  isEditorial: editorial,
  publishedAt: new Date(Date.now() - id * 1_800_000).toISOString(),
  language: 'hi',
})

const mockReport: PublicReport = {
  id: 1,
  title: 'वार्ड 12 में सड़क तीन महीने से खुदी पड़ी है',
  description:
    'नाली के काम के बाद सड़क नहीं बनी। बारिश में पूरा मोहल्ला कीचड़ से भर जाता है, बच्चों का स्कूल जाना मुश्किल है।',
  category: 'road',
  photos: [],
  city: { id: 1, slug: 'gonda', name_hi: 'गोंडा', name_en: 'Gonda' },
  status: 'approved',
  publishedAt: new Date(Date.now() - 7_200_000).toISOString(),
  expiresAt: null,
  viewCount: 1240,
  metooCount: 128,
  hasMetoo: false,
  reporterName: 'सुरेश यादव',
}

const DISCLAIMER =
  'यह उपयोगकर्ता द्वारा प्रकाशित सामग्री है, समाचार नहीं। Newsodaya इसकी पुष्टि नहीं करता।'

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-[var(--border)] py-8">
      <h2 className="mb-4 font-mono text-xs tracking-[0.16em] text-[var(--fg-faint)] uppercase">
        {title}
      </h2>
      {children}
    </section>
  )
}

export default async function KitchenSink({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params
  if (!isLang(lang)) notFound()

  const articles = Array.from({ length: 6 }, (_, i) => mockArticle(i + 1, 'नगर पालिका ने 42 वार्डों में सफाई अभियान शुरू किया'))
  const breaking = Array.from({ length: 4 }, (_, i) => ({
    id: i + 1,
    href: `/news/demo-${i + 1}`,
    title: 'सरयू खतरे के निशान से 40 सेमी ऊपर — 14 गाँवों में पानी',
    publishedAt: new Date().toISOString(),
  }))

  return (
    <div className="wrap max-w-[900px] py-8">
      <h1 className="font-display text-4xl font-bold tracking-[-0.02em]">Kitchen Sink</h1>
      <p className="mt-1 text-[var(--fg-soft)]">
        हर कंपोनेंट, दोनों थीम में। Toggle the theme in the header.
      </p>

      <Section title="Typography — Devanagari scale">
        <div className="space-y-3">
          <p className="font-display text-4xl font-bold tracking-[-0.02em]">
            सरयू का जलस्तर बढ़ा, 14 गाँवों में पानी
          </p>
          <p className="font-display text-2xl font-bold">कृष्ण, द्वितीय, श्रद्धांजलि, हिन्दी</p>
          <p className="text-lg leading-body">
            प्रशासन ने नौ राहत शिविर बनाए हैं और NDRF की दो टीमें तैनात की गई हैं। शिरोरेखा और
            मात्राओं की जाँच: कि, की, कु, कू, कृ, के, कै, को, कौ, कं, कः।
          </p>
          <p className="font-mono tabular-nums">9:12 AM · 26 जुलाई 2026 · 1,240</p>
        </div>
      </Section>

      <Section title="Ad slots — every one reserves its height">
        <div className="space-y-4">
          <AdSlot preview placement="ks-300x250" size="300x250" />
          <AdSlot preview placement="ks-728x90" size="728x90" />
          <AdSlot preview placement="ks-336x280" size="336x280" />
          <AdSlot preview placement="ks-320x50" size="320x50" />
          <AdSlot preview placement="ks-inarticle" size="in-article" />
        </div>
      </Section>

      <Section title="Breaking box — exactly 6 rows">
        <BreakingBox items={breaking} lang={lang} />
      </Section>

      <Section title="Buttons">
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="primary">लॉगिन</Button>
          <Button variant="ghost">अकाउंट बनाएँ</Button>
          <Button variant="whatsapp">WhatsApp पर भेजें</Button>
          <Button variant="primary" size="sm">
            छोटा
          </Button>
          <Button variant="primary" size="lg">
            बड़ा
          </Button>
        </div>
        <DividerOr />
        <div className="chiprow">
          <Chip href="#">मानसून सत्र</Chip>
          <Chip href="#">चुनाव</Chip>
          <Chip href="#">सरयू बाढ़</Chip>
        </div>
      </Section>

      <Section title="Status & badges">
        <div className="flex flex-wrap items-center gap-3">
          <StatusPill status="approved" />
          <StatusPill status="pending" />
          <StatusPill status="rejected" />
          <EditorialBadge />
          <Avatar name="रमेश कुमार वर्मा" />
          <Kicker section="क्राइम" city="गोंडा" publishedAt={new Date().toISOString()} />
        </div>
      </Section>

      <Section title="Form fields">
        <div className="max-w-md">
          <Field label="ईमेल">
            <input type="email" placeholder="you@example.com" />
          </Field>
          <Field label="पासवर्ड" hint="कम से कम 8 अक्षर">
            <input type="password" placeholder="••••••••" />
          </Field>
          <Field label="समस्या का विवरण" error="कम से कम 20 अक्षर लिखें">
            <textarea rows={3} placeholder="समस्या विस्तार से लिखें…" />
          </Field>
        </div>
      </Section>

      <Section title="Article — lead, card, row">
        <LeadStory article={mockArticle(99, 'सरयू का जलस्तर बढ़ा, गोंडा के 14 गाँवों में बाढ़ का पानी घुसा')} lang={lang} />
        <div className="mt-8">
          <BlockTitle title="ताज़ा खबरें" href="#" />
          <CardGrid articles={articles} lang={lang} />
        </div>
        <div className="mt-8">
          <ArticleRow article={mockArticle(7, 'यूपी पुलिस भर्ती: 4,300 पदों पर आवेदन 20 अगस्त तक')} lang={lang} />
        </div>
      </Section>

      <Section title="Article controls">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <TextSizeControl />
        </div>
        <ShareRow url="https://example.com/demo" title="डेमो खबर" />
      </Section>

      <Section title="Short news">
        <FlashItem item={mockFlash(1)} siteUrl="" dateKey="2026-08-18" />
        <FlashItem item={mockFlash(2, true)} siteUrl="" dateKey="2026-08-18" />
        <div className="railbox mt-5">
          <BlockTitle title="शॉर्ट खबरें" href="#" />
          <ShortNewsPreview items={[mockFlash(3), mockFlash(4, true), mockFlash(5)]} />
        </div>
      </Section>

      <Section title="Public report">
        <UgcDisclaimer text={DISCLAIMER} />
        <div className="mt-4">
          <ReportItem report={mockReport} disclaimer={DISCLAIMER} />
        </div>
      </Section>

      <Section title="राशिफल">
        <ZodiacGrid selected="aries" lang={lang} />
        <div className="mt-5 max-w-md">
          <PredictionCard
            horoscope={{
              sign: 'aries',
              date: '2026-08-18',
              language: 'hi',
              text: 'रुका काम गति पकड़ेगा। दोपहर बाद कोई शुभ समाचार मिल सकता है।',
              love: 'साथी के साथ तालमेल अच्छा रहेगा।',
              career: 'कार्यक्षेत्र में प्रगति के संकेत।',
              health: 'खानपान का ध्यान रखें।',
              luckyColor: 'लाल',
              luckyNumber: '9',
              direction: 'उत्तर',
            }}
          />
        </div>
      </Section>

      <Section title="City prompt & empty state">
        <CityPrompt lang={lang} />
        <div className="mt-5">
          <EmptyState title="अभी कोई खबर प्रकाशित नहीं हुई है" hint="संपादक के प्रकाशित करते ही यहाँ दिखेंगी।" />
        </div>
      </Section>
    </div>
  )
}
