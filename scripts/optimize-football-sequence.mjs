import fs from 'node:fs/promises'
import path from 'node:path'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const projectRoot = path.resolve(__dirname, '..')

const DEFAULT_SOURCE = 'C:\\Users\\yuvaa\\Downloads\\Camera_moving_toward_football_goal_2d039ca2-png-frames'
const sourceArgIdx = process.argv.indexOf('--source')
const sourceDir = sourceArgIdx !== -1 && process.argv[sourceArgIdx + 1]
  ? process.argv[sourceArgIdx + 1]
  : DEFAULT_SOURCE

const nameArgIdx = process.argv.indexOf('--name')
const sequenceName = nameArgIdx !== -1 && process.argv[nameArgIdx + 1]
  ? process.argv[nameArgIdx + 1]
  : 'football-sequence'

const outBase = path.join(projectRoot, 'public', 'assets', sequenceName)

const VARIANT_DEFS = [
  { id: 'desktop', maxWidth: 1136, quality: 88 },
  { id: 'tablet', maxWidth: 960, quality: 85 },
  { id: 'mobile', maxWidth: 640, quality: 82 }
]

function extractFrameNumber(filename) {
  const m = filename.match(/(\d+)(?=\.[^.]+$)/)
  return m ? Number.parseInt(m[1], 10) : Number.NaN
}

async function run() {
  const entries = await fs.readdir(sourceDir, { withFileTypes: true })
  const candidates = entries
    .filter((e) => e.isFile() && /\.(png|jpe?g|webp)$/i.test(e.name))
    .map((e) => ({ name: e.name, num: extractFrameNumber(e.name), fullPath: path.join(sourceDir, e.name) }))

  if (candidates.length === 0) {
    throw new Error(`No image frames found in ${sourceDir}`)
  }

  // Validate numeric ordering and detect duplicates
  const seen = new Set()
  const duplicates = []
  for (const item of candidates) {
    if (Number.isNaN(item.num)) {
      throw new Error(`Could not extract numeric frame index from ${item.name}`)
    }
    if (seen.has(item.num)) duplicates.push(item.num)
    seen.add(item.num)
  }
  if (duplicates.length > 0) {
    throw new Error(`Duplicate frame numbers detected: ${duplicates.join(', ')}`)
  }

  candidates.sort((a, b) => a.num - b.num)
  const firstNum = candidates[0].num
  const lastNum = candidates[candidates.length - 1].num
  const missing = []
  for (let n = firstNum; n <= lastNum; n++) {
    if (!seen.has(n)) missing.push(n)
  }
  if (missing.length > 0) {
    throw new Error(`Missing frame numbers in sequence: ${missing.join(', ')}`)
  }

  // Inspect source metadata & compute total source size
  const firstMeta = await sharp(candidates[0].fullPath).metadata()
  const srcWidth = firstMeta.width ?? 0
  const srcHeight = firstMeta.height ?? 0
  if (!srcWidth || !srcHeight) throw new Error('Invalid source image dimensions')

  let sourceTotalBytes = 0
  const hash = crypto.createHash('sha1')
  for (const item of candidates) {
    const stat = await fs.stat(item.fullPath)
    sourceTotalBytes += stat.size
    hash.update(`${item.name}:${stat.size}|`)
  }
  const version = hash.digest('hex').slice(0, 8)

  await fs.rm(outBase, { recursive: true, force: true })
  const variants = {}

  for (const def of VARIANT_DEFS) {
    const targetWidth = Math.min(srcWidth, def.maxWidth)
    const targetHeight = Math.round((srcHeight / srcWidth) * targetWidth)
    const variantDir = path.join(outBase, def.id)
    await fs.mkdir(variantDir, { recursive: true })

    let variantBytes = 0
    const frames = []
    const concurrency = 6

    for (let i = 0; i < candidates.length; i += concurrency) {
      const batch = candidates.slice(i, i + concurrency)
      const results = await Promise.all(
        batch.map(async (item, offset) => {
          const idx = i + offset + 1
          const outName = `frame-${String(idx).padStart(3, '0')}.webp`
          const outPath = path.join(variantDir, outName)
          let pipeline = sharp(item.fullPath)
          if (targetWidth < srcWidth) {
            pipeline = pipeline.resize(targetWidth, targetHeight, {
              fit: 'cover',
              kernel: sharp.kernel.lanczos3
            })
          }
          const info = await pipeline
            .webp({ quality: def.quality, effort: 4, smartSubsample: true })
            .toFile(outPath)
          return {
            idx,
            bytes: info.size,
            url: `/assets/${sequenceName}/${def.id}/${outName}?v=${version}`
          }
        })
      )
      for (const r of results) {
        variantBytes += r.bytes
        frames.push(r.url)
      }
    }

    variants[def.id] = {
      width: targetWidth,
      height: targetHeight,
      format: 'webp',
      quality: def.quality,
      totalBytes: variantBytes,
      frames
    }
    console.log(
      `Variant ${def.id.padEnd(8)} ${targetWidth}x${targetHeight} q=${def.quality}: ${frames.length} frames, ${(variantBytes / 1048576).toFixed(2)} MB`
    )
  }

  const manifest = {
    version,
    frameCount: candidates.length,
    firstFrame: firstNum,
    lastFrame: lastNum,
    sourceDimensions: { width: srcWidth, height: srcHeight },
    aspectRatio: Number((srcWidth / srcHeight).toFixed(6)),
    sourceTotalBytes,
    variants
  }

  const manifestPath = path.join(outBase, 'manifest.json')
  await fs.writeFile(manifestPath, JSON.stringify(manifest, null, 2) + '\n', 'utf8')

  const totalOptimizedBytes = Object.values(variants).reduce((sum, v) => sum + v.totalBytes, 0)
  const desktopSavingsPct = ((1 - variants.desktop.totalBytes / sourceTotalBytes) * 100).toFixed(1)
  console.log(`\nSource: ${candidates.length} frames (${srcWidth}x${srcHeight}), ${(sourceTotalBytes / 1048576).toFixed(2)} MB`)
  console.log(`Desktop WebP: ${(variants.desktop.totalBytes / 1048576).toFixed(2)} MB (${desktopSavingsPct}% smaller)`)
  console.log(`All 3 variants combined: ${(totalOptimizedBytes / 1048576).toFixed(2)} MB`)
  console.log(`Manifest written: ${manifestPath} (v=${version})`)
}

run().catch((err) => {
  console.error(err)
  process.exit(1)
})
