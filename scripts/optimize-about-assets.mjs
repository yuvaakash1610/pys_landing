import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const assetsDir = path.resolve(__dirname, '../public/assets')

async function run() {
  const entries = await fs.readdir(assetsDir)
  const files = entries.filter((f) => /^(about|feature)-.+\.png$/i.test(f)).sort()
  let totalOld = 0
  let totalNew = 0

  for (const f of files) {
    const src = path.join(assetsDir, f)
    const dst = path.join(assetsDir, f.replace(/\.png$/i, '.webp'))
    const stat = await fs.stat(src)
    totalOld += stat.size
    const meta = await sharp(src).metadata()
    const maxW = f === 'about-hero-float.png' ? 960 : 1120
    let pipeline = sharp(src)
    if ((meta.width ?? 0) > maxW) {
      pipeline = pipeline.resize(maxW, null, { withoutEnlargement: true, kernel: sharp.kernel.lanczos3 })
    }
    const info = await pipeline.webp({ quality: 84, effort: 4, smartSubsample: true }).toFile(dst)
    totalNew += info.size
    console.log(
      `${f.padEnd(30)} ${(stat.size / 1024).toFixed(0).padStart(5)} KB -> ${(info.size / 1024).toFixed(0).padStart(4)} KB (${((1 - info.size / stat.size) * 100).toFixed(1)}% smaller)`
    )
  }

  console.log(
    `\nTOTAL: ${(totalOld / 1048576).toFixed(2)} MB -> ${(totalNew / 1048576).toFixed(2)} MB (${((1 - totalNew / totalOld) * 100).toFixed(1)}% smaller)`
  )
}

run().catch((err) => {
  console.error(err)
  process.exit(1)
})
