// Puts the rendered page into dist/index.html, so it reads without JavaScript.
import { readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { render } from '../.ssr/entry-server.js'

const file = 'dist/index.html'
const html = readFileSync(file, 'utf8')
const slot = '<div id="root"></div>'
if (!html.includes(slot)) throw new Error(`No ${slot} in ${file}`)
// The text font is asked for at once, so words do not move when it arrives.
const font = readdirSync('dist/assets').find((f) => /^next-.*\.woff2$/.test(f))
if (!font) throw new Error('No text font in dist/assets')
const early = `<link rel="preload" href="./assets/${font}" as="font" type="font/woff2" crossorigin />`
writeFileSync(file, html.replace('<link rel="stylesheet"', () => `${early}\n    <link rel="stylesheet"`).replace(slot, () => `<div id="root">${render()}</div>`))
rmSync('.ssr', { recursive: true })
