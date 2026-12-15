// Puts the rendered page into dist/index.html, so it reads without JavaScript.
import { readFileSync, rmSync, writeFileSync } from 'node:fs'
import { render } from '../.ssr/entry-server.js'

const file = 'dist/index.html'
const html = readFileSync(file, 'utf8')
const slot = '<div id="root"></div>'
if (!html.includes(slot)) throw new Error(`No ${slot} in ${file}`)
writeFileSync(file, html.replace(slot, () => `<div id="root">${render()}</div>`))
rmSync('.ssr', { recursive: true })
