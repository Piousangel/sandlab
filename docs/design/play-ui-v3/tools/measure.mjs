import { join, resolve } from 'node:path'
const [,, repo, html] = process.argv
const { launch } = await import(join(repo, 'scripts/qa/lib/deps.mjs'))
const b = await launch()
for (const vw of [390, 1440]) {
  const p = await (await b.newContext({ viewport: { width: vw, height: 844 } })).newPage()
  await p.goto('file://' + resolve(html) + '?screen=select'); await p.waitForTimeout(300)
  console.log(vw, await p.evaluate(() => ({ total: document.documentElement.scrollHeight, seoTop: Math.round(document.querySelector('.seo').getBoundingClientRect().top + scrollY), next: Math.round(document.querySelector('.resume').getBoundingClientRect().bottom), minHit: Math.min(...[...document.querySelectorAll('a,button,summary')].map((e) => Math.min(e.getBoundingClientRect().width, e.getBoundingClientRect().height)).filter((x) => x > 0)) })))
}
await b.close()
