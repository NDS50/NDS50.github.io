export const DISPLAY = "'Atkinson Hyperlegible Next Variable', sans-serif"

/** Fills the plate with words: one line when wide, stacked when narrow. Letters are stretched
 *  and thickened a little, because dots eat into thin strokes. */
export function drawWords(wide: string[], narrow: string[]) {
  return (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    const lines = w < 720 ? narrow : wide
    ctx.fillStyle = ctx.strokeStyle = '#f00'
    ctx.textAlign = 'center'
    ctx.lineJoin = 'round'
    ctx.font = `800 100px ${DISPLAY}`
    const widest = Math.max(...lines.map((l) => ctx.measureText(l).width))
    const size = ((w * 0.9) / (widest + 5)) * 100
    const cap = size * 0.67
    const gap = 0.14
    const tall = Math.min(1.6, (h * 0.8) / (cap * (lines.length + gap * (lines.length - 1))))
    const block = cap * tall * (lines.length + gap * (lines.length - 1))
    ctx.font = `800 ${size}px ${DISPLAY}`
    ctx.lineWidth = size * 0.045
    lines.forEach((l, i) => {
      ctx.setTransform(1, 0, 0, tall, w / 2, (h - block) / 2 + cap * tall * (1 + i * (1 + gap)))
      ctx.fillText(l, 0, 0)
      ctx.strokeText(l, 0, 0)
    })
  }
}
