// Real-time browser check. Run with a Chrome build that decodes H.264/AAC.
// The audio analyser samples the decoded mix. No recording or upload is made.
import assert from 'node:assert/strict'
import { chromium, expect } from '@playwright/test'
const base = process.env.PAWPICK_TEST_URL || 'http://127.0.0.1:3036'
const browser = await chromium.launch({ executablePath: process.env.PAWPICK_CHROMIUM })
try {
  const p = await browser.newPage({ viewport: { width: 1440, height: 960 }, locale: 'en-US' })
  const requests = [],
    errors = []
  p.on('request', (r) => {
    if (new URL(r.url()).pathname.endsWith('.mp4')) requests.push(r.method())
  })
  p.on('pageerror', (e) => errors.push(e.name))
  const response = await p.goto(base + '/walkthrough')
  assert.equal(response.status(), 200)
  const video = p.locator('video')
  await expect(video).toBeVisible()
  await expect(p.locator('.tour-info select')).toHaveValue('en')
  await expect(p.locator('.transcript button')).toHaveCount(43)
  assert.equal(requests.length, 0)
  const check = await video.evaluate((v) => {
    if (!v.controls || !v.playsInline || v.preload !== 'none')
      throw new Error('Unexpected player configuration')
    const track = v.querySelector('track[srclang=en]').track
    const ctx = new AudioContext()
    const node = ctx.createMediaElementSource(v)
    const analyser = ctx.createAnalyser()
    node.connect(analyser)
    analyser.connect(ctx.destination)
    const floats = new Float32Array(analyser.fftSize)
    const chapters = new Set(),
      starts = new Map(),
      energy = new Set()
    let stalls = 0
    const sample = () => {
      const t = v.currentTime
      const active = document.querySelector('.chapters button[aria-current] span')
      if (active) chapters.add(active.textContent)
      if (!track.activeCues?.length) return
      const cue = track.activeCues[0]
      if (!starts.has(cue.id)) starts.set(cue.id, Math.abs(t - cue.startTime))
      analyser.getFloatTimeDomainData(floats)
      if (floats.some((val) => Math.abs(val) > 0.003)) energy.add(cue.id)
    }
    track.addEventListener('cuechange', sample)
    const timer = setInterval(sample, 50)
    v.addEventListener('waiting', () => {
      if (v.currentTime > 0.2) stalls++
    })
    document.addEventListener('click', () => ctx.resume(), { once: true, capture: true })
    window.finishPlaybackCheck = () => {
      clearInterval(timer)
      const quality = v.getVideoPlaybackQuality()
      const result = {
        width: v.videoWidth,
        height: v.videoHeight,
        duration: v.duration,
        speed: v.playbackRate,
        unmuted: !v.muted && v.volume > 0,
        decodedWithAudio: energy.size,
        chapters: chapters.size,
        activeCues: starts.size,
        maxCueEventDelayMs: Math.round(1000 * Math.max(...starts.values())),
        stalls,
        frames: quality.totalVideoFrames,
        dropped: quality.droppedVideoFrames,
        error: v.error?.code || null,
      }
      void ctx.close()
      return result
    }
    return v.canPlayType('video/mp4; codecs="avc1.64002A, mp4a.40.2"')
  })
  assert(check, 'Use an H.264 and AAC capable browser')
  await p.locator('.chapters button').first().click()
  await p.waitForFunction(() => document.querySelector('video').currentTime > 0.25, null, {
    timeout: 30000,
  })
  await p.waitForFunction(() => document.querySelector('video').ended, null, { timeout: 245000 })
  const result = await p.evaluate(() => window.finishPlaybackCheck())
  console.log(JSON.stringify(result))
  assert(requests.length > 0)
  assert.deepEqual(errors, [])
  assert.equal(result.error, null)
  assert.equal(result.duration, 172)
  assert.equal(result.speed, 1)
  assert.equal(result.width, 1920)
  assert.equal(result.height, 1080)
  assert(result.unmuted)
  assert.equal(result.chapters, 13)
  assert.equal(result.activeCues, 43)
  assert.equal(result.decodedWithAudio, 43)
  assert(result.frames > 10000)
  console.log(
    'PASS: a complete user-initiated play with decoded audio at every caption and 13 chapter changes',
  )
} finally {
  await browser.close()
}
