// node sheet.mjs out.jpg colWidth cropHeight file1 file2 ...
import { chromium } from 'playwright'
import path from 'node:path'
import fs from 'node:fs'
import { pathToFileURL } from 'node:url'
const [out, cw, ch, ...files] = process.argv.slice(2)
const html = `<body style="margin:0;display:flex;gap:6px;background:#222;font:14px sans-serif">${files.map(f => `<div style="width:${cw}px;height:${ch}px;overflow:hidden;position:relative;background:#fff"><img src="data:image/jpeg;base64,${fs.readFileSync(path.join("out", f)).toString("base64")}" style="width:${cw}px;display:block"><b style="position:absolute;right:0;top:0;background:#000;color:#ff0;padding:2px 6px">${f.replace('.jpg','')}</b></div>`).join('')}</body>`
const b = await chromium.launch()
const p = await b.newPage({ viewport: { width: files.length * (+cw + 6), height: +ch } })
await p.setContent(html); await p.waitForTimeout(800)
await p.screenshot({ path: path.join('out', out), type: 'jpeg', quality: 70 })
await b.close()
