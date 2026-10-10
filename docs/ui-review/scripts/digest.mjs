import fs from 'node:fs'
for (const k of process.argv.slice(2)) {
  if (!fs.existsSync(`out/${k}.json`)) { console.log('MISSING', k); continue }
  const j = JSON.parse(fs.readFileSync(`out/${k}.json`, 'utf8'))
  console.log(`\n================ ${k} ================`)
  console.log('routes', j.routes?.section, '|', j.routes?.article, '|', JSON.stringify(j.routes?.special))
  for (const [name, p] of Object.entries(j.pages)) {
    if (p.error) { console.log(`-- ${name} ERROR ${p.error.slice(0,120)}`); continue }
    const d = p.data || {}
    if (d.error) { console.log(`-- ${name}`, d.error.slice(0,100)); continue }
    const c = d.counts
    console.log(`\n-- ${name} ${p.status} h=${d.pageHeight} (${(d.pageHeight / d.viewport[1]).toFixed(1)} screens) links=${c.links} img=${c.images} rounded=${c.roundedImages} iframes=${c.iframes} video=${c.videos} ads=${c.ads} adsATF=${c.adsATF} adArea=${c.adAreaScreens}scr dom=${c.dom} | lcp=${d.perf.lcp} cls=${d.perf.cls} load=${d.perf.load} | ${p.net.requests}req ${p.net.mb}MB ${p.net.thirdParty}3p`)
    const st = (Array.isArray(p.sticky) ? p.sticky : []).filter(s => s.rect[2] * s.rect[3] > 6000).slice(0, 6)
    console.log(' sticky', st.map((s) => `${s.pos}:${s.tag}.${(s.cls || s.id).slice(0, 22)}[${s.rect.join(',')}]"${s.text.slice(0, 26)}"`).join(' ;; '))
    if (name === 'dHome' || name === 'mHome' || name === 'dArticle') {
      console.log(' body', d.body.family.slice(0, 45), d.body.size, d.body.lh, d.body.color, 'bg', d.body.bg)
      const b = d.biggestHeadline
      console.log(' big', b && `${b.fs}px w${b.weight} lh${b.lh} ${b.family.slice(0, 40)} @y${b.y}`, '| cardHeadlines', d.headlineSizes.slice(0, 4).map(x => x.join('x')).join(' , '), '| ratios', d.imageRatios.slice(0, 5).map(x => x.join('x')).join(' '))
      console.log(' colors', d.chromeColors.slice(0, 6).join(' | '))
    }
    if (name === 'dHome' || name === 'mHome') {
      console.log(' chrome', d.chrome.map((c) => `${c.t}@${c.y}`).join(' | ').slice(0, name === 'dHome' ? 900 : 600))
      console.log(' labels', d.labels.map((c) => `${c.t}@${c.y}`).join(' | ').slice(0, name === 'dHome' ? 1300 : 700))
      if (name === 'dHome') console.log(' features', Object.entries(d.features).map(([a, b]) => `${a}:${b}`).join(' '))
    }
    if (name === 'dHome') console.log(' footer h', d.footerHeight, 'links', d.footerLinks.length, d.footerLinks.slice(0, 28).join(' | '))
    if (p.article) {
      const a = p.article
      console.log(' H1', JSON.stringify(a.h1))
      console.log(' BODY', JSON.stringify(a.body), 'hero', JSON.stringify(a.heroImage), 'bodyShare', a.bodyShareOfPage, 'interrupters', a.interruptersInBody, 'subheads', a.subheadsInBody)
      console.log(' SIGNALS', Object.entries(a.signals).map(([x, y]) => `${x}:${y === true ? 'Y' : y === false ? '-' : y}`).join(' '), 'share', JSON.stringify(a.share))
    }
  }
}
