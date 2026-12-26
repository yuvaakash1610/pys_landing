import fs from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'

const root = path.resolve('public/assets')
const names = (await fs.readdir(root)).filter((name) => /^(feature|about)-.*\.webp$/i.test(name) && !name.includes('-blue'))

function rgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255
  const max = Math.max(r, g, b), min = Math.min(r, g, b)
  const l = (max + min) / 2
  const d = max - min
  if (!d) return [0, 0, l]
  const s = d / (1 - Math.abs(2 * l - 1))
  let h
  if (max === r) h = ((g - b) / d) % 6
  else if (max === g) h = (b - r) / d + 2
  else h = (r - g) / d + 4
  return [(h * 60 + 360) % 360, s, l]
}

function hslToRgb(h, s, l) {
  const c = (1 - Math.abs(2 * l - 1)) * s
  const x = c * (1 - Math.abs((h / 60) % 2 - 1))
  const m = l - c / 2
  let r = 0, g = 0, b = 0
  if (h < 60) [r, g, b] = [c, x, 0]
  else if (h < 120) [r, g, b] = [x, c, 0]
  else if (h < 180) [r, g, b] = [0, c, x]
  else if (h < 240) [r, g, b] = [0, x, c]
  else if (h < 300) [r, g, b] = [x, 0, c]
  else [r, g, b] = [c, 0, x]
  return [(r + m) * 255, (g + m) * 255, (b + m) * 255]
}

for (const name of names) {
  const file = path.join(root, name)
  const image = sharp(file)
  const { data, info } = await image.raw().toBuffer({ resolveWithObject: true })
  const channels = info.channels
  for (let i = 0; i < data.length; i += channels) {
    const [h, s, l] = rgbToHsl(data[i], data[i + 1], data[i + 2])
    // Retint only bright, saturated warm pixels: these are practical lamps,
    // LED strips and illuminated accents. Lower-luminance warm pixels are
    // intentionally preserved so sunsets, sunlight, wood and natural warmth
    // remain photographic instead of turning blue.
    const warm = (h <= 78 || h >= 338) && s > 0.3 && l > 0.72
    if (!warm) continue
    const distance = h <= 78 ? Math.abs(h - 28) : Math.abs(h - 360)
    const weight = Math.min(0.86, Math.max(0.38, (1 - distance / 64) * 0.82) * Math.min(1, s * 1.35) * ((l - 0.72) / 0.28 + 0.35))
    const targetHue = 216
    const targetSat = Math.min(1, Math.max(s, 0.62))
    const [tr, tg, tb] = hslToRgb(targetHue, targetSat, l)
    data[i] = Math.round(data[i] * (1 - weight) + tr * weight)
    data[i + 1] = Math.round(data[i + 1] * (1 - weight) + tg * weight)
    data[i + 2] = Math.round(data[i + 2] * (1 - weight) + tb * weight)
  }
  const output = file.replace(/\.webp$/i, '-blue-natural.webp')
  const temp = `${output}.tmp.webp`
  await sharp(data, { raw: { width: info.width, height: info.height, channels } })
    .webp({ quality: 86, effort: 5 })
    .toFile(temp)
  // Windows may keep an image open while the local preview/browser reads it;
  // copy-over is safer than rename-over for these project assets.
  await fs.copyFile(temp, output)
  await fs.unlink(temp)
  console.log(`${name}: ${info.width}x${info.height}`)
}
