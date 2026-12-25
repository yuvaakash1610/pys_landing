import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const manifestPath = path.resolve(__dirname, '../public/assets/football-sequence/manifest.json')
const baseDir = path.resolve(__dirname, '../public/assets/football-sequence')

test('football sequence manifest matches generated files and exact bounds', async () => {
  const manifest = JSON.parse(await fs.readFile(manifestPath, 'utf8'))
  assert.equal(manifest.frameCount, 96)
  assert.equal(manifest.firstFrame, 1)
  assert.equal(manifest.lastFrame, 96)
  assert.equal(manifest.sourceDimensions.width, 1124)
  assert.equal(manifest.sourceDimensions.height, 606)

  for (const variantId of ['desktop', 'tablet', 'mobile']) {
    const v = manifest.variants[variantId]
    assert.ok(v, `missing variant ${variantId}`)
    assert.equal(v.frames.length, 96)
    assert.ok(v.width <= manifest.sourceDimensions.width, `${variantId} must not upscale width`)
    assert.ok(v.height <= manifest.sourceDimensions.height, `${variantId} must not upscale height`)
    // Verify first, middle, and final frame files actually exist on disk
    for (const url of [v.frames[0], v.frames[48], v.frames[95]]) {
      const cleanRel = url.split('?')[0].replace(/^\/assets\/football-sequence\//, '')
      const stat = await fs.stat(path.join(baseDir, cleanRel))
      assert.ok(stat.size > 5000, `${cleanRel} should be a valid non-trivial WebP`)
    }
  }
})

test('badminton sequence manifest matches generated files and exact bounds', async () => {
  const bBase = path.resolve(__dirname, '../public/assets/badminton-sequence')
  const manifest = JSON.parse(await fs.readFile(path.join(bBase, 'manifest.json'), 'utf8'))
  assert.equal(manifest.frameCount, 96)
  assert.equal(manifest.firstFrame, 1)
  assert.equal(manifest.lastFrame, 96)
  assert.equal(manifest.sourceDimensions.width, 1136)
  assert.equal(manifest.sourceDimensions.height, 640)

  for (const variantId of ['desktop', 'tablet', 'mobile']) {
    const v = manifest.variants[variantId]
    assert.ok(v, `missing variant ${variantId}`)
    assert.equal(v.frames.length, 96)
    assert.ok(v.width <= manifest.sourceDimensions.width, `${variantId} must not upscale width`)
    assert.ok(v.height <= manifest.sourceDimensions.height, `${variantId} must not upscale height`)
    for (const url of [v.frames[0], v.frames[48], v.frames[95]]) {
      const cleanRel = url.split('?')[0].replace(/^\/assets\/badminton-sequence\//, '')
      const stat = await fs.stat(path.join(bBase, cleanRel))
      assert.ok(stat.size > 5000, `${cleanRel} should be a valid non-trivial WebP`)
    }
  }
})

test('cricket sequence manifest matches generated files and exact bounds', async () => {
  const cBase = path.resolve(__dirname, '../public/assets/cricket-sequence')
  const manifest = JSON.parse(await fs.readFile(path.join(cBase, 'manifest.json'), 'utf8'))
  assert.equal(manifest.frameCount, 119)
  assert.equal(manifest.firstFrame, 1)
  assert.equal(manifest.lastFrame, 119)
  assert.equal(manifest.sourceDimensions.width, 1132)
  assert.equal(manifest.sourceDimensions.height, 636)

  for (const variantId of ['desktop', 'tablet', 'mobile']) {
    const v = manifest.variants[variantId]
    assert.ok(v, `missing variant ${variantId}`)
    assert.equal(v.frames.length, 119)
    assert.ok(v.width <= manifest.sourceDimensions.width, `${variantId} must not upscale width`)
    assert.ok(v.height <= manifest.sourceDimensions.height, `${variantId} must not upscale height`)
    for (const url of [v.frames[0], v.frames[59], v.frames[118]]) {
      const cleanRel = url.split('?')[0].replace(/^\/assets\/cricket-sequence\//, '')
      const stat = await fs.stat(path.join(cBase, cleanRel))
      assert.ok(stat.size > 5000, `${cleanRel} should be a valid non-trivial WebP`)
    }
  }
})

test('fitness sequence manifest matches generated files and exact bounds', async () => {
  const fBase = path.resolve(__dirname, '../public/assets/fitness-sequence')
  const manifest = JSON.parse(await fs.readFile(path.join(fBase, 'manifest.json'), 'utf8'))
  assert.equal(manifest.frameCount, 96)
  assert.equal(manifest.firstFrame, 1)
  assert.equal(manifest.lastFrame, 96)
  assert.equal(manifest.sourceDimensions.width, 1126)
  assert.equal(manifest.sourceDimensions.height, 632)

  for (const variantId of ['desktop', 'tablet', 'mobile']) {
    const v = manifest.variants[variantId]
    assert.ok(v, `missing variant ${variantId}`)
    assert.equal(v.frames.length, 96)
    assert.ok(v.width <= manifest.sourceDimensions.width, `${variantId} must not upscale width`)
    assert.ok(v.height <= manifest.sourceDimensions.height, `${variantId} must not upscale height`)
    for (const url of [v.frames[0], v.frames[48], v.frames[95]]) {
      const cleanRel = url.split('?')[0].replace(/^\/assets\/fitness-sequence\//, '')
      const stat = await fs.stat(path.join(fBase, cleanRel))
      assert.ok(stat.size > 5000, `${cleanRel} should be a valid non-trivial WebP`)
    }
  }
})

test('salon sequence manifest matches generated files and exact bounds', async () => {
  const sBase = path.resolve(__dirname, '../public/assets/salon-sequence')
  const manifest = JSON.parse(await fs.readFile(path.join(sBase, 'manifest.json'), 'utf8'))
  assert.equal(manifest.frameCount, 96)
  assert.equal(manifest.firstFrame, 1)
  assert.equal(manifest.lastFrame, 96)
  assert.equal(manifest.sourceDimensions.width, 1136)
  assert.equal(manifest.sourceDimensions.height, 638)

  for (const variantId of ['desktop', 'tablet', 'mobile']) {
    const v = manifest.variants[variantId]
    assert.ok(v, `missing variant ${variantId}`)
    assert.equal(v.frames.length, 96)
    assert.ok(v.width <= manifest.sourceDimensions.width, `${variantId} must not upscale width`)
    assert.ok(v.height <= manifest.sourceDimensions.height, `${variantId} must not upscale height`)
    for (const url of [v.frames[0], v.frames[48], v.frames[95]]) {
      const cleanRel = url.split('?')[0].replace(/^\/assets\/salon-sequence\//, '')
      const stat = await fs.stat(path.join(sBase, cleanRel))
      assert.ok(stat.size > 5000, `${cleanRel} should be a valid non-trivial WebP`)
    }
  }
})

test('carwash sequence manifest matches generated files and exact bounds', async () => {
  const cwBase = path.resolve(__dirname, '../public/assets/carwash-sequence')
  const manifest = JSON.parse(await fs.readFile(path.join(cwBase, 'manifest.json'), 'utf8'))
  assert.equal(manifest.frameCount, 96)
  assert.equal(manifest.firstFrame, 1)
  assert.equal(manifest.lastFrame, 96)
  assert.equal(manifest.sourceDimensions.width, 1126)
  assert.equal(manifest.sourceDimensions.height, 632)

  for (const variantId of ['desktop', 'tablet', 'mobile']) {
    const v = manifest.variants[variantId]
    assert.ok(v, `missing variant ${variantId}`)
    assert.equal(v.frames.length, 96)
    assert.ok(v.width <= manifest.sourceDimensions.width, `${variantId} must not upscale width`)
    assert.ok(v.height <= manifest.sourceDimensions.height, `${variantId} must not upscale height`)
    for (const url of [v.frames[0], v.frames[48], v.frames[95]]) {
      const cleanRel = url.split('?')[0].replace(/^\/assets\/carwash-sequence\//, '')
      const stat = await fs.stat(path.join(cwBase, cleanRel))
      assert.ok(stat.size > 5000, `${cleanRel} should be a valid non-trivial WebP`)
    }
  }
})

test('venues sequence manifest matches generated files and exact bounds', async () => {
  const vBase = path.resolve(__dirname, '../public/assets/venues-sequence')
  const manifest = JSON.parse(await fs.readFile(path.join(vBase, 'manifest.json'), 'utf8'))
  assert.equal(manifest.frameCount, 96)
  assert.equal(manifest.firstFrame, 1)
  assert.equal(manifest.lastFrame, 96)
  assert.equal(manifest.sourceDimensions.width, 1136)
  assert.equal(manifest.sourceDimensions.height, 638)

  for (const variantId of ['desktop', 'tablet', 'mobile']) {
    const v = manifest.variants[variantId]
    assert.ok(v, `missing variant ${variantId}`)
    assert.equal(v.frames.length, 96)
    assert.ok(v.width <= manifest.sourceDimensions.width, `${variantId} must not upscale width`)
    assert.ok(v.height <= manifest.sourceDimensions.height, `${variantId} must not upscale height`)
    for (const url of [v.frames[0], v.frames[48], v.frames[95]]) {
      const cleanRel = url.split('?')[0].replace(/^\/assets\/venues-sequence\//, '')
      const stat = await fs.stat(path.join(vBase, cleanRel))
      assert.ok(stat.size > 5000, `${cleanRel} should be a valid non-trivial WebP`)
    }
  }
})

test('experience sequence manifest matches generated files and exact bounds', async () => {
  const eBase = path.resolve(__dirname, '../public/assets/experience-sequence')
  const manifest = JSON.parse(await fs.readFile(path.join(eBase, 'manifest.json'), 'utf8'))
  assert.equal(manifest.frameCount, 96)
  assert.equal(manifest.firstFrame, 1)
  assert.equal(manifest.lastFrame, 96)
  assert.equal(manifest.sourceDimensions.width, 1136)
  assert.equal(manifest.sourceDimensions.height, 640)

  for (const variantId of ['desktop', 'tablet', 'mobile']) {
    const v = manifest.variants[variantId]
    assert.ok(v, `missing variant ${variantId}`)
    assert.equal(v.frames.length, 96)
    assert.ok(v.width <= manifest.sourceDimensions.width, `${variantId} must not upscale width`)
    assert.ok(v.height <= manifest.sourceDimensions.height, `${variantId} must not upscale height`)
    for (const url of [v.frames[0], v.frames[48], v.frames[95]]) {
      const cleanRel = url.split('?')[0].replace(/^\/assets\/experience-sequence\//, '')
      const stat = await fs.stat(path.join(eBase, cleanRel))
      assert.ok(stat.size > 5000, `${cleanRel} should be a valid non-trivial WebP`)
    }
  }
})

test('scroll progress maps deterministically to frame indices including exact 0 and 95', () => {
  const clamp = (n, min = 0, max = 1) => (n < min ? min : n > max ? max : n)
  const map = (p, count = 96) => Math.round(clamp(p, 0, 1) * (count - 1))

  assert.equal(map(-0.5), 0)
  assert.equal(map(0), 0)
  assert.equal(map(0.1), 10) // Frame 011
  assert.equal(map(0.25), 24) // Frame 025
  assert.equal(map(0.5), 48) // Frame 049
  assert.equal(map(0.75), 71) // Frame 072
  assert.equal(map(0.9), 86) // Frame 087
  assert.equal(map(1), 95) // Frame 096
  assert.equal(map(1.5), 95)
})

test('cover rect preserves source aspect ratio across desktop, tablet, and mobile viewports', () => {
  const cover = (sw, sh, dw, dh) => {
    const sr = sw / sh
    const dr = dw / dh
    const w = dr > sr ? dw : dh * sr
    const h = dr > sr ? dw / sr : dh
    return { dw: w, dh: h, dx: (dw - w) * 0.5, dy: (dh - h) * 0.5 }
  }
  const srcRatio = 1124 / 606
  for (const [w, h] of [[360, 800], [390, 844], [768, 1024], [1024, 768], [1366, 768], [1920, 1080]]) {
    const r = cover(1124, 606, w, h)
    assert.ok(Math.abs(r.dw / r.dh - srcRatio) < 0.0005, `aspect ratio mismatch at ${w}x${h}`)
    assert.ok(r.dw >= w - 0.5 && r.dh >= h - 0.5, `cover rect must fill viewport at ${w}x${h}`)
  }
})
