import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../payload.config'

async function main() {
  const payload = await getPayload({ config })
  const sections = await payload.find({ collection: 'sections', where: { slug: { equals: 'sampadkiya' } }, limit: 1 })
  const section = sections.docs[0]
  if (!section) throw new Error('Editorial section is missing. Run the base seed first.')
  const media = await payload.find({ collection: 'media', limit: 16 })
  const authors = await payload.find({ collection: 'authors', limit: 1 })
  if (!authors.docs[0]) throw new Error('An author is required to seed demo articles.')
  const topics = [
    'शहरों की हवा साफ करने के लिए स्थानीय पहल जरूरी',
    'सरकारी स्कूलों में पढ़ाई की गुणवत्ता पर हो ध्यान',
    'गाँव की सड़क से जुड़ता है विकास का रास्ता',
    'जल संरक्षण को जनभागीदारी से मिलेगी ताकत',
    'युवाओं के हुनर और रोजगार के बीच बने सेतु',
    'डिजिटल दौर में जरूरी है खबरों की पड़ताल',
    'सार्वजनिक परिवहन से आसान होगा शहर का सफर',
    'स्थानीय निकायों में नागरिकों की भागीदारी बढ़े',
    'नदी और तालाब बचाना हमारी साझा जिम्मेदारी',
  ]
  const samples = [
    { title: 'डेमो शॉर्ट वीडियो: जॉयराइड', url: 'https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4' },
    { title: 'डेमो शॉर्ट वीडियो: एक छोटा सफर', url: 'https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4' },
    { title: 'डेमो शॉर्ट वीडियो: बड़ी स्क्रीन की झलक', url: 'https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4' },
    { title: 'डेमो शॉर्ट वीडियो: नए अनुभव', url: 'https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4' },
  ]
  for (let index = 0; index < topics.length + samples.length; index++) {
    const sample = samples[index - topics.length]
    const slug = `editorial-layout-demo-${index + 1}`
    const existing = await payload.find({ collection: 'articles', where: { slug: { equals: slug } }, limit: 1 })
    if (existing.docs.length) continue
    const title = sample?.title ?? `डेमो संपादकीय: ${topics[index]}`
    const text = sample ? 'वीडियो प्लेयर और रील लेआउट की जाँच के लिए नमूना क्लिप।' : 'यह लेआउट की समीक्षा के लिए नमूना संपादकीय है। स्थानीय मुद्दों पर संवाद, नागरिक भागीदारी और जवाबदेही से बेहतर समाधान का रास्ता निकलता है।'
    await payload.create({ collection: 'articles', data: {
      title, slug, standfirst: text, section: section.id, author: authors.docs[0].id, language: 'hi',
      status: 'published', _status: 'published',
      publishedAt: new Date(Date.now() - index * 3600_000).toISOString(),
      heroImage: media.docs[index % Math.max(1, media.docs.length)]?.id,
      format: sample ? 'video' : 'standard',
      ...(sample ? { videoUrl: sample.url } : {}),
      body: { root: { type: 'root', version: 1, children: [{ type: 'paragraph', version: 1, children: [{ type: 'text', version: 1, text, format: 0, detail: 0, mode: 'normal', style: '' }] }] } },
    } as never })
    payload.logger.info(`Created ${slug}`)
  }
  await payload.destroy()
}

main().catch((error) => { console.error(error); process.exit(1) })
