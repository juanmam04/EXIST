import sharp from 'sharp'
import { mkdirSync, readFileSync, writeFileSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const root = join(__dirname, '..')
const publicDir = join(root, 'public')
const iconsDir = join(publicDir, 'icons')
const sourcePath = join(publicDir, 'logo-mark.png')

mkdirSync(iconsDir, { recursive: true })

const sizes = [16, 32, 48, 72, 96, 128, 144, 152, 180, 192, 384, 512]

for (const size of sizes) {
  await sharp(sourcePath)
    .resize(size, size, { fit: 'cover' })
    .png()
    .toFile(join(iconsDir, `icon-${size}x${size}.png`))
  console.log(`✓ icon-${size}x${size}.png`)
}

await sharp(sourcePath).resize(180, 180, { fit: 'cover' }).png().toFile(join(publicDir, 'apple-touch-icon.png'))
console.log('✓ apple-touch-icon.png')

const maskableSize = 512
const iconSize = Math.round(maskableSize * 0.82)
const padding = Math.round((maskableSize - iconSize) / 2)
const maskableIcon = await sharp(sourcePath).resize(iconSize, iconSize, { fit: 'cover' }).png().toBuffer()
await sharp({
  create: {
    width: maskableSize,
    height: maskableSize,
    channels: 4,
    background: { r: 0, g: 0, b: 0, alpha: 1 },
  },
})
  .composite([{ input: maskableIcon, top: padding, left: padding }])
  .png()
  .toFile(join(iconsDir, 'icon-maskable-512x512.png'))
console.log('✓ icon-maskable-512x512.png')

const favicon16 = await sharp(sourcePath).resize(16, 16, { fit: 'cover' }).png().toBuffer()
const favicon32 = await sharp(sourcePath).resize(32, 32, { fit: 'cover' }).png().toBuffer()
await sharp(favicon32).toFile(join(publicDir, 'favicon-32x32.png'))
await sharp(favicon16).toFile(join(publicDir, 'favicon-16x16.png'))
console.log('✓ favicon-16x16.png, favicon-32x32.png')

await sharp(favicon32).toFile(join(publicDir, 'favicon.png'))
console.log('✓ favicon.png')

await sharp(favicon32).toFile(join(publicDir, 'favicon.ico'))
console.log('✓ favicon.ico')

const favicon512 = await sharp(sourcePath).resize(512, 512, { fit: 'cover' }).png().toBuffer()
const base64 = favicon512.toString('base64')
writeFileSync(
  join(publicDir, 'favicon.svg'),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <image href="data:image/png;base64,${base64}" width="512" height="512"/>
</svg>`,
)
console.log('✓ favicon.svg')

writeFileSync(
  join(publicDir, 'logo-mark.svg'),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <image href="data:image/png;base64,${base64}" width="512" height="512"/>
</svg>`,
)
console.log('✓ logo-mark.svg')

console.log('\nAll icons generated from public/logo-mark.png')
