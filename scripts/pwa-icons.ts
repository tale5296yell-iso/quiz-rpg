// PWA のアイコンを書き出す（M18 の D9）：`pnpm pwa-icons [元の絵]`。
// 元の絵は、背景を四すみまで1色で塗った正方形（いその Gemini の絵。content/art/raw/app-icon.jpg）。
// 背景の色は絵の左上のすみから取る。public/ の直下に4種類、src/assets にタブ用の小さい絵を書き出す。
//   - pwa-192.png・pwa-512.png・apple-touch-icon.png（180）：絵をそのまま縮める（iPhone は角を少し丸めるだけ）
//   - maskable-512.png：Android は丸や角丸に切り抜くので、絵を MASKABLE_RATIO に縮め、まわりを背景の色で埋める
//     （maskable の安全な円は直径 8 割。キノコンは上下いっぱいに描かれているので、それより小さく）
// 元の絵を省くと、キノコン（src/assets/art/monsters/kinokon.webp。透明の背景）を地の色の上に置いて仮のアイコンを作る。

import { resolve } from 'node:path'
import sharp from 'sharp'
import { MAX_PWA_ICON_BYTES, PWA_ICONS } from './lib/pwa-files.ts'

/**
 * maskable の版で、絵を縮める割合。いその絵はキノコンのまわりに余白があり、0.85 でもかさの上（中心から 約156px）と
 * 足（約196px）が、512px の安全な円（半径 約205px）に収まる
 */
const MASKABLE_RATIO = 0.85
/** 仮のアイコンで、透明の背景のキノコンを置く割合 */
const FALLBACK_RATIO = 0.8
/** 仮のアイコンの地の色（画面の地の色。src/index.css の body） */
const FALLBACK_GROUND = { r: 0x08, g: 0x13, b: 0x1b }

const given = process.argv[2]
const source = resolve(given ?? 'src/assets/art/monsters/kinokon.webp')

/** 背景の色（渡された絵は左上のすみの色、仮のアイコンは地の色） */
async function groundColor(): Promise<{ r: number; g: number; b: number }> {
  if (given === undefined) return FALLBACK_GROUND
  const [r = 0, g = 0, b = 0] = await sharp(source)
    .extract({ left: 0, top: 0, width: 1, height: 1 })
    .removeAlpha()
    .raw()
    .toBuffer()
  return { r, g, b }
}

async function write(
  file: string,
  size: number,
  ratio: number,
  ground: { r: number; g: number; b: number },
): Promise<void> {
  const inner = Math.round(size * ratio)
  const art = await sharp(source)
    .resize(inner, inner, { fit: 'contain', background: { ...ground, alpha: given ? 1 : 0 } })
    .toBuffer()
  const out = resolve(file === 'favicon.png' ? 'src/assets' : 'public', file)
  const info = await sharp({
    create: { width: size, height: size, channels: 4, background: { ...ground, alpha: 1 } },
  })
    .composite([{ input: art, gravity: 'centre' }])
    .flatten({ background: ground })
    .png({ compressionLevel: 9, palette: true })
    .toFile(out)
  const note = info.size > MAX_PWA_ICON_BYTES ? '（上限を越えた）' : ''
  console.log(`${file}: ${size}×${size} ${info.size} バイト${note}`)
  if (info.size > MAX_PWA_ICON_BYTES) process.exitCode = 1
}

const ground = await groundColor()
const full = given === undefined ? FALLBACK_RATIO : 1
console.log(`元の絵：${source}、背景の色：rgb(${ground.r}, ${ground.g}, ${ground.b})`)
await write(PWA_ICONS.icon192, 192, full, ground)
await write(PWA_ICONS.icon512, 512, full, ground)
await write(PWA_ICONS.maskable512, 512, given === undefined ? 0.6 : MASKABLE_RATIO, ground)
await write(PWA_ICONS.appleTouch, 180, full, ground)
await write('favicon.png', 32, full, ground)
