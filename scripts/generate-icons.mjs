import sharp from 'sharp'
import { mkdirSync, readFileSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const root = join(__dirname, '..')
const publicDir = join(root, 'public')
const iconsDir = join(publicDir, 'icons')

const svg = readFileSync(join(publicDir, 'logo-mark.svg'))

mkdirSync(iconsDir, { recursive: true })

const sizes = [16, 32, 48, 72, 96, 128, 144, 152, 180, 192, 384, 512]

for (const size of sizes) {
  await sharp(svg)
    .resize(size, size)
    .png()
    .toFile(join(iconsDir, `icon-${size}x${size}.png`))
  console.log(`✓ icon-${size}x${size}.png`)
}

// Apple touch icon (standard path)
await sharp(svg).resize(180, 180).png().toFile(join(publicDir, 'apple-touch-icon.png'))
console.log('✓ apple-touch-icon.png')

// Maskable — extra padding for safe zone
const maskableSize = 512
const iconSize = Math.round(maskableSize * 0.8)
const padding = Math.round((maskableSize - iconSize) / 2)
const maskableIcon = await sharp(svg).resize(iconSize, iconSize).png().toBuffer()
await sharp({
  create: {
    width: maskableSize,
    height: maskableSize,
    channels: 4,
    background: { r: 9, g: 9, b: 11, alpha: 1 },
  },
})
  .composite([{ input: maskableIcon, top: padding, left: padding }])
  .png()
  .toFile(join(iconsDir, 'icon-maskable-512x512.png'))
console.log('✓ icon-maskable-512x512.png')

// favicon.ico (16 + 32)
const favicon16 = await sharp(svg).resize(16, 16).png().toBuffer()
const favicon32 = await sharp(svg).resize(32, 32).png().toBuffer()
await sharp(favicon32).toFile(join(publicDir, 'favicon-32x32.png'))
await sharp(favicon16).toFile(join(publicDir, 'favicon-16x16.png'))
console.log('✓ favicon-16x16.png, favicon-32x32.png')

// Multi-size ICO
await sharp(favicon32)
  .resize(32, 32)
  .toFormat('png')
  .toFile(join(publicDir, 'favicon.ico'))
console.log('✓ favicon.ico')

console.log('\nAll icons generated in public/ and public/icons/')
