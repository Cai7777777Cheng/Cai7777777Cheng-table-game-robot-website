import { memo, useEffect, useRef } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { DragReveal } from '../components/DragReveal.tsx'
import { ProjectStory } from '../components/ProjectStory.tsx'
import { ScreenBreakdown } from '../components/ScreenBreakdown.tsx'
import {
  howToCenterDelta,
  howToViewportHeight,
  initialHowToCenterState,
  stepHowToCenter,
  type HowToCenterState,
} from './howToCenter.ts'

type HowToIntroPlayer = {
  playIntroOnce: () => void
}

const howToIntroPlayers = new Set<HowToIntroPlayer>()

function registerHowToIntroPlayer(player: HowToIntroPlayer) {
  howToIntroPlayers.add(player)
  return () => {
    howToIntroPlayers.delete(player)
  }
}

function fireHowToIntro() {
  howToIntroPlayers.forEach((player) => player.playIntroOnce())
}

function useWarmVideoWhenNear(
  videoRef: { current: HTMLVideoElement | null },
  rootRef: { current: HTMLElement | null },
) {
  useEffect(() => {
    const video = videoRef.current
    const root = rootRef.current
    if (!video || !root) return
    const near = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return
        near.disconnect()
        if (video.preload !== 'auto') video.preload = 'auto'
      },
      { rootMargin: '150% 0px' },
    )
    near.observe(root)
    return () => near.disconnect()
  }, [videoRef, rootRef])
}

// Owns the #cards true-center detector. Both How-to clips subscribe.
// Every true-center crossing plays once (muted, not looping), then idle.
// Hover is not gated; it works before and after any crossing.
function useHowToCenterIntro(
  rowRef: { current: HTMLElement | null },
  reduceMotion: boolean,
) {
  useEffect(() => {
    if (reduceMotion) return
    const row = rowRef.current
    if (!row) return

    let state: HowToCenterState = initialHowToCenterState()
    let raf = 0

    const measure = (): number | null => {
      const rect = row.getBoundingClientRect()
      if (rect.height < 1) return null
      return howToCenterDelta(rect.top, rect.height, howToViewportHeight(window))
    }

    const sample = () => {
      const delta = measure()
      if (delta == null) return
      const result = stepHowToCenter(state, delta)
      state = result.state
      if (result.justFired) fireHowToIntro()
    }

    const onScroll = () => {
      if (raf) return
      raf = requestAnimationFrame(() => {
        raf = 0
        sample()
      })
    }

    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll, { passive: true })
    window.addEventListener('hashchange', onScroll)
    const vv = window.visualViewport
    vv?.addEventListener('resize', onScroll, { passive: true })
    vv?.addEventListener('scroll', onScroll, { passive: true })
    let ro: ResizeObserver | undefined
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(onScroll)
      ro.observe(row)
    }
    const boot = requestAnimationFrame(() => sample())

    return () => {
      if (raf) cancelAnimationFrame(raf)
      cancelAnimationFrame(boot)
      ro?.disconnect()
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      window.removeEventListener('hashchange', onScroll)
      vv?.removeEventListener('resize', onScroll)
      vv?.removeEventListener('scroll', onScroll)
    }
  }, [rowRef, reduceMotion])
}

const coverSrc = `${import.meta.env.BASE_URL}hero-v5.jpg`
const endPageSrc = `${import.meta.env.BASE_URL}end-page-living-room-callouts-v2.jpg`
const endPageRevealSrc = `${import.meta.env.BASE_URL}end-page-living-room-reveal.jpg`
const assembleSrc = `${import.meta.env.BASE_URL}page2-assemble.mp4`
const assemblePoster = `${import.meta.env.BASE_URL}page2-assemble-poster.jpg`
const assembleEnd = `${import.meta.env.BASE_URL}page2-assemble-end.jpg`
const lightsSrc = `${import.meta.env.BASE_URL}page2-lights-on.jpg`
const howClipSrc = `${import.meta.env.BASE_URL}how-to-use-nomo-hover-v10.mp4`
const howPosterSrc = `${import.meta.env.BASE_URL}how-to-use-nomo-hover-v10-poster.jpg`
const howLeftSrc = `${import.meta.env.BASE_URL}how-to-use-nomo-left.mp4`
const howLeftPosterSrc = `${import.meta.env.BASE_URL}how-to-use-nomo-left-poster.jpg`
const howRightSrc = `${import.meta.env.BASE_URL}how-to-use-nomo-right-v1.jpg`
// Seam stills: bump the filename here when a new still ships (v4 / torso v3).
const lowerSeamSrc = `${import.meta.env.BASE_URL}nomo-lower-fabric-seam-v4.webp`
const torsoSeamSrc = `${import.meta.env.BASE_URL}nomo-torso-knit-seam-v3.webp`
const speakerDetailSrc = `${import.meta.env.BASE_URL}nomo-speaker-detail-v1.webp`
const hapticNextSrc = `${import.meta.env.BASE_URL}haptic-link-next-v1.jpg`

let howSample: HTMLCanvasElement | null = null

function howFrameIsBad(video: HTMLVideoElement) {
  if (video.readyState < 2 || video.seeking) return true
  // Full visible 4:3 frame (1440x1080). Do not center-crop; v9's 322x208
  // top-left gray tile sat mostly outside the old 75% window.
  const SW = 160
  const SH = 120
  if (!howSample) {
    howSample = document.createElement('canvas')
    howSample.width = SW
    howSample.height = SH
  }
  const ctx = howSample.getContext('2d', { willReadFrequently: true })
  if (!ctx) return false
  const srcW = video.videoWidth || 1440
  const srcH = video.videoHeight || 1080
  ctx.drawImage(video, 0, 0, srcW, srcH, 0, 0, SW, SH)
  const { data } = ctx.getImageData(0, 0, SW, SH)
  const luma = (x: number, y: number) => {
    const i = (y * SW + x) * 4
    return (data[i] + data[i + 1] + data[i + 2]) / 3
  }
  const chroma = (x: number, y: number) => {
    const i = (y * SW + x) * 4
    return Math.abs(data[i] - data[i + 1]) + Math.abs(data[i + 1] - data[i + 2])
  }
  let sum = 0
  for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) sum += luma(x, y)
  if (sum / (SW * SH) < 160) return true
  const region = (x0: number, y0: number, tw: number, th: number) => {
    let s = 0
    let s2 = 0
    let c = 0
    let dark = 0
    const n = tw * th
    for (let y = y0; y < y0 + th; y++) {
      for (let x = x0; x < x0 + tw; x++) {
        const v = luma(x, y)
        s += v
        s2 += v * v
        c += chroma(x, y)
        if (v < 40) dark++
      }
    }
    const mean = s / n
    return { mean, variance: s2 / n - mean * mean, chroma: c / n, dark }
  }
  // 16x12 (~144x108 source) and 8x8 (~72x72): black regions, or a flat
  // nearly-achromatic mid-gray decoder tile. Robot beige sits in the same
  // luma band (~140-210) but chroma is ~26; the baked #B5B5B4 tile is ~1-3.
  const badLarge = (x0: number, y0: number, tw: number, th: number) => {
    const tile = region(x0, y0, tw, th)
    if (tile.mean < 80) return true
    return tile.variance < 20 && tile.mean > 140 && tile.mean < 210 && tile.chroma < 10
  }
  for (let y = 0; y <= SH - 12; y += 8) {
    for (let x = 0; x <= SW - 16; x += 8) {
      if (badLarge(x, y, 16, 12)) return true
    }
  }
  for (let y = 0; y <= SH - 8; y += 4) {
    for (let x = 0; x <= SW - 8; x += 4) {
      if (badLarge(x, y, 8, 8)) return true
    }
  }
  // 4x4 (~36x36 source) catches smaller black/near-black decoder tiles.
  // Real frames of this clip stay above mean 80 and have no luma<40 samples.
  for (let y = 0; y <= SH - 4; y += 2) {
    for (let x = 0; x <= SW - 4; x += 2) {
      const tile = region(x, y, 4, 4)
      if (tile.mean < 70 || tile.dark >= 4) return true
    }
  }
  return false
}

// The video element stays invisible. Playback is copied onto the canvas.
// A flat gray or black decoder tile is left out so the last good canvas frame
// stays up, and the poster stays on until paint() has succeeded once.
const HowToClip = memo(function HowToClip() {
  const videoRef = useRef<HTMLVideoElement>(null)
  const rootRef = useRef<HTMLElement>(null)
  const posterRef = useRef<HTMLImageElement>(null)
  const holdRef = useRef<HTMLCanvasElement>(null)
  const pointerRef = useRef('mouse')
  const touchAtRef = useRef(0)
  const playToken = useRef(0)
  const hoveringRef = useRef(false)
  const loopRef = useRef(false)
  const wrappingRef = useRef(false)
  const introApiRef = useRef<HowToIntroPlayer | null>(null)

  const paint = (video: HTMLVideoElement) => {
    const hold = holdRef.current
    if (!hold || howFrameIsBad(video)) return false
    const w = video.videoWidth || 1920
    const h = video.videoHeight || 1080
    if (hold.width !== w || hold.height !== h) {
      hold.width = w
      hold.height = h
    }
    const ctx = hold.getContext('2d', { alpha: false })
    if (!ctx) return false
    ctx.drawImage(video, 0, 0, w, h)
    hold.classList.add('on')
    return true
  }

  const showHowStill = () => {
    const token = ++playToken.current
    hoveringRef.current = false
    loopRef.current = false
    wrappingRef.current = false
    posterRef.current?.classList.add('on')
    const video = videoRef.current
    if (!video) return
    video.pause()
    video.loop = false
    const park = () => {
      if (playToken.current !== token) return
      if (video.currentTime < 0.04 && !video.seeking) return
      try {
        video.currentTime = 0
      } catch {
        /* metadata not ready */
      }
    }
    if (video.readyState >= 1) park()
    else video.addEventListener('loadedmetadata', park, { once: true })
  }

  const watch = (video: HTMLVideoElement, token: number) => {
    if (typeof video.requestVideoFrameCallback !== 'function') return
    video.requestVideoFrameCallback(() => {
      if (playToken.current !== token) return
      if (!video.seeking && paint(video)) posterRef.current?.classList.remove('on')
      const duration = video.duration
      if (loopRef.current && duration && video.currentTime >= duration - 0.05) {
        if (!wrappingRef.current) {
          wrappingRef.current = true
          try {
            video.currentTime = 0
          } catch {
            wrappingRef.current = false
          }
        }
      } else if (video.currentTime < 0.12) {
        wrappingRef.current = false
      }
      if (video.ended) {
        if (loopRef.current) {
          wrappingRef.current = true
          try {
            video.currentTime = 0
          } catch {
            /* ignore */
          }
          video.play()?.catch(() => {})
        } else {
          showHowStill()
          return
        }
      }
      watch(video, token)
    })
  }

  const playHow = (loop: boolean) => {
    const video = videoRef.current
    if (!video) return
    const token = ++playToken.current
    loopRef.current = loop
    wrappingRef.current = false
    video.muted = true
    video.defaultMuted = true
    video.playsInline = true
    video.loop = false
    const go = () => {
      if (playToken.current !== token) return
      const attempt = (retry: boolean) => {
        if (playToken.current !== token) return
        const pending = video.play()
        if (pending && typeof pending.catch === 'function') {
          pending.catch(() => {
            if (!retry || playToken.current !== token) return
            requestAnimationFrame(() => attempt(false))
          })
        }
      }
      attempt(true)
      watch(video, token)
    }
    const start = () => {
      if (playToken.current !== token) return
      if (video.readyState >= 2 && video.currentTime < 0.05 && !video.seeking) go()
      else {
        const onSeeked = () => {
          video.removeEventListener('seeked', onSeeked)
          go()
        }
        video.addEventListener('seeked', onSeeked)
        try {
          video.currentTime = 0
        } catch {
          go()
        }
      }
    }
    if (video.readyState >= 1) start()
    else video.addEventListener('loadedmetadata', start, { once: true })
  }

  const recentTouch = () => performance.now() - touchAtRef.current < 800

  const beginHowHover = (pointerType?: string) => {
    if (pointerType === 'touch') return
    if (pointerType && pointerType !== 'mouse' && pointerType !== 'pen') return
    if (recentTouch()) return
    if (hoveringRef.current) return
    hoveringRef.current = true
    playHow(true)
  }

  const endHowHover = (pointerType?: string) => {
    if (pointerType === 'touch') return
    if (pointerType && pointerType !== 'mouse' && pointerType !== 'pen') return
    if (recentTouch()) return
    if (!hoveringRef.current) return
    showHowStill()
  }

  const playIntroOnce = () => {
    if (hoveringRef.current) return
    if (loopRef.current) return
    const video = videoRef.current
    if (video && !video.paused && !video.ended) return
    playHow(false)
  }

  introApiRef.current = { playIntroOnce }

  useEffect(() => {
    showHowStill()
    return undefined
  }, [])

  useEffect(() => {
    const api: HowToIntroPlayer = {
      playIntroOnce: () => introApiRef.current?.playIntroOnce(),
    }
    return registerHowToIntroPlayer(api)
  }, [])

  useWarmVideoWhenNear(videoRef, rootRef)

  return (
    <article
      ref={rootRef}
      className="card how"
      aria-label="Nomo dispensing a card"
      tabIndex={0}
      onPointerDown={(event) => {
        pointerRef.current = event.pointerType
        if (event.pointerType === 'touch') touchAtRef.current = performance.now()
      }}
      onMouseEnter={() => beginHowHover()}
      onMouseLeave={() => endHowHover()}
      onPointerEnter={(event) => beginHowHover(event.pointerType)}
      onPointerLeave={(event) => endHowHover(event.pointerType)}
      onClick={() => {
        if (pointerRef.current !== 'touch') return
        playHow(false)
      }}
      onKeyDown={(event) => {
        if (event.key !== 'Enter' && event.key !== ' ') return
        event.preventDefault()
        playHow(false)
      }}
      onBlur={() => {
        if (hoveringRef.current || loopRef.current) return
        showHowStill()
      }}
    >
      <img ref={posterRef} className="how-still on" src={howPosterSrc} alt="" loading="lazy" />
      <video
        ref={videoRef}
        src={howClipSrc}
        muted
        playsInline
        controls={false}
        controlsList="nodownload nofullscreen noremoteplayback"
        disablePictureInPicture
        disableRemotePlayback
        preload="metadata"
        width={1440}
        height={1080}
        aria-hidden="true"
        onEnded={() => {
          const video = videoRef.current
          if (!video) return
          if (loopRef.current) {
            wrappingRef.current = true
            try {
              video.currentTime = 0
            } catch {
              /* ignore */
            }
            video.play()?.catch(() => {})
            return
          }
          showHowStill()
        }}
      />
      <canvas ref={holdRef} className="how-hold" aria-hidden="true" />
    </article>
  )
})

const HowToLeftClip = memo(function HowToLeftClip() {
  const videoRef = useRef<HTMLVideoElement>(null)
  const rootRef = useRef<HTMLElement>(null)
  const posterRef = useRef<HTMLImageElement>(null)
  const holdRef = useRef<HTMLCanvasElement>(null)
  const pointerRef = useRef('mouse')
  const touchAtRef = useRef(0)
  const playToken = useRef(0)
  const hoveringRef = useRef(false)
  const loopRef = useRef(false)
  const wrappingRef = useRef(false)

  const introApiRef = useRef<HowToIntroPlayer | null>(null)

  const lastFrameTime = (video: HTMLVideoElement) =>
    Number.isFinite(video.duration) ? Math.max(0, video.duration - 1 / 30) : 0

  const paint = (video: HTMLVideoElement) => {
    const hold = holdRef.current
    if (!hold || video.readyState < 2 || video.seeking) return false
    const w = video.videoWidth || 1920
    const h = video.videoHeight || 1080
    if (hold.width !== w || hold.height !== h) {
      hold.width = w
      hold.height = h
    }
    const ctx = hold.getContext('2d', { alpha: false })
    if (!ctx) return false
    ctx.drawImage(video, 0, 0, w, h)
    hold.classList.add('on')
    return true
  }

  const showLastFrame = () => {
    const token = ++playToken.current
    hoveringRef.current = false
    loopRef.current = false
    wrappingRef.current = false
    posterRef.current?.classList.add('on')
    const video = videoRef.current
    if (!video) return
    video.pause()
    video.loop = false
    const place = () => {
      if (playToken.current !== token) return
      const end = lastFrameTime(video)
      if (Math.abs(video.currentTime - end) < 0.04) return
      try {
        video.currentTime = end
      } catch {
        /* metadata not ready */
      }
    }
    if (video.readyState >= 1) place()
    else video.addEventListener('loadedmetadata', place, { once: true })
  }

  const watch = (video: HTMLVideoElement, token: number) => {
    if (typeof video.requestVideoFrameCallback !== 'function') return
    video.requestVideoFrameCallback(() => {
      if (playToken.current !== token) return
      if (!video.seeking && paint(video)) posterRef.current?.classList.remove('on')
      const duration = video.duration
      if (loopRef.current && duration && video.currentTime >= duration - 0.05) {
        if (!wrappingRef.current) {
          wrappingRef.current = true
          try {
            video.currentTime = 0
          } catch {
            wrappingRef.current = false
          }
        }
      } else if (video.currentTime < 0.12) {
        wrappingRef.current = false
      }
      if (video.ended) {
        if (loopRef.current) {
          wrappingRef.current = true
          try {
            video.currentTime = 0
          } catch {
            /* ignore */
          }
          video.play()?.catch(() => {})
        } else {
          showLastFrame()
          return
        }
      }
      watch(video, token)
    })
  }

  const playHow = (loop: boolean) => {
    const video = videoRef.current
    if (!video) return
    const token = ++playToken.current
    loopRef.current = loop
    wrappingRef.current = false
    video.muted = true
    video.defaultMuted = true
    video.playsInline = true
    video.loop = false
    const go = () => {
      if (playToken.current !== token) return
      const attempt = (retry: boolean) => {
        if (playToken.current !== token) return
        const pending = video.play()
        if (pending && typeof pending.catch === 'function') {
          pending.catch(() => {
            if (!retry || playToken.current !== token) return
            requestAnimationFrame(() => attempt(false))
          })
        }
      }
      attempt(true)
      watch(video, token)
    }
    const start = () => {
      if (playToken.current !== token) return
      if (video.readyState >= 2 && video.currentTime < 0.05 && !video.seeking) go()
      else {
        const onSeeked = () => {
          video.removeEventListener('seeked', onSeeked)
          go()
        }
        video.addEventListener('seeked', onSeeked)
        try {
          video.currentTime = 0
        } catch {
          go()
        }
      }
    }
    if (video.readyState >= 1) start()
    else video.addEventListener('loadedmetadata', start, { once: true })
  }

  const recentTouch = () => performance.now() - touchAtRef.current < 800

  const beginHover = (pointerType?: string) => {
    if (pointerType === 'touch') return
    if (pointerType && pointerType !== 'mouse' && pointerType !== 'pen') return
    if (recentTouch()) return
    if (hoveringRef.current) return
    hoveringRef.current = true
    playHow(true)
  }

  const endHover = (pointerType?: string) => {
    if (pointerType === 'touch') return
    if (pointerType && pointerType !== 'mouse' && pointerType !== 'pen') return
    if (recentTouch()) return
    if (!hoveringRef.current) return
    showLastFrame()
  }

  const playIntroOnce = () => {
    if (hoveringRef.current) return
    if (loopRef.current) return
    const video = videoRef.current
    if (video && !video.paused && !video.ended) return
    playHow(false)
  }

  introApiRef.current = { playIntroOnce }

  useEffect(() => {
    showLastFrame()
    return undefined
  }, [])

  useEffect(() => {
    const api: HowToIntroPlayer = {
      playIntroOnce: () => introApiRef.current?.playIntroOnce(),
    }
    return registerHowToIntroPlayer(api)
  }, [])

  useWarmVideoWhenNear(videoRef, rootRef)

  return (
    <article
      ref={rootRef}
      className="card how how-left"
      aria-label="Nomo opening a drawer of cards"
      tabIndex={0}
      onPointerDown={(event) => {
        pointerRef.current = event.pointerType
        if (event.pointerType === 'touch') touchAtRef.current = performance.now()
      }}
      onMouseEnter={() => beginHover()}
      onMouseLeave={() => endHover()}
      onPointerEnter={(event) => beginHover(event.pointerType)}
      onPointerLeave={(event) => endHover(event.pointerType)}
      onClick={() => {
        if (pointerRef.current !== 'touch') return
        playHow(false)
      }}
      onKeyDown={(event) => {
        if (event.key !== 'Enter' && event.key !== ' ') return
        event.preventDefault()
        playHow(false)
      }}
      onBlur={() => {
        if (hoveringRef.current || loopRef.current) return
        showLastFrame()
      }}
    >
      <img ref={posterRef} className="how-still on" src={howLeftPosterSrc} alt="" loading="lazy" />
      <video
        ref={videoRef}
        src={howLeftSrc}
        muted
        playsInline
        controls={false}
        controlsList="nodownload nofullscreen noremoteplayback"
        disablePictureInPicture
        disableRemotePlayback
        preload="metadata"
        width={1920}
        height={1080}
        aria-hidden="true"
        onEnded={() => {
          const video = videoRef.current
          if (!video) return
          if (loopRef.current) {
            wrappingRef.current = true
            try {
              video.currentTime = 0
            } catch {
              /* ignore */
            }
            video.play()?.catch(() => {})
            return
          }
          showLastFrame()
        }}
      />
      <canvas ref={holdRef} className="how-hold" aria-hidden="true" />
    </article>
  )
})

const ease = [0.22, 1, 0.36, 1] as const

export function Home() {
  const reduce = useReducedMotion()
  const reduceMotion = reduce === true
  const page2Ref = useRef<HTMLElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const lightsRef = useRef<HTMLImageElement>(null)
  const cardsRef = useRef<HTMLElement>(null)
  useHowToCenterIntro(cardsRef, reduceMotion)
  useEffect(() => {
    const section = page2Ref.current
    const video = videoRef.current
    const lights = lightsRef.current
    if (!section || !video || !lights) return

    const frameDuration = 1 / 30
    let raf = 0
    let watch = 0
    let cancelled = false
    let seeking = false
    let warmed = false
    let force = false

    const clearWatch = () => {
      if (!watch) return
      window.clearTimeout(watch)
      watch = 0
    }

    // One seek at a time. Setting currentTime on every frame cancels the
    // in-flight range request, so the first pass never lands and the clip
    // stays frozen until a later scroll happens to stick.
    const armWatch = () => {
      if (watch || cancelled) return
      const playheadAtStart = video.currentTime
      watch = window.setTimeout(() => {
        watch = 0
        if (cancelled) return
        const next = targetTime()
        if (next == null) return
        const drift = next - video.currentTime
        if (Math.abs(drift) < frameDuration * 0.45) {
          seeking = false
          return
        }
        const advanced = Math.abs(video.currentTime - playheadAtStart) > 0.008
        // A hung seek, or playback that never moved, leaves the head floating
        // above the body. Drop the latch even if the scroll target is unchanged.
        if (!advanced || seeking || video.seeking) {
          seeking = false
          force = true
          if (drift > 0) {
            if (!video.paused) video.pause()
            const pending = video.play()
            if (pending && typeof pending.catch === 'function') {
              pending.catch(() => {
                try {
                  seeking = true
                  video.currentTime = next
                } catch {
                  seeking = false
                }
              })
            }
          } else {
            try {
              if (!video.paused) video.pause()
              seeking = true
              video.currentTime = next
            } catch {
              seeking = false
            }
          }
        }
        armWatch()
      }, 480)
    }

    const scrubMetrics = () => {
      const stage = section.querySelector('.page2-stage')
      const stageHeight = stage?.getBoundingClientRect().height ?? section.getBoundingClientRect().height
      const viewport = window.innerHeight
      // First frame when two-thirds of the picture is visible. The remaining
      // frames are spread across 1.8 viewports of scroll, not the short gap
      // until the picture merely fills the screen.
      const start = viewport - (stageHeight * 2) / 3
      const scrubSpan = viewport * 1.8
      const fadeSpan = Math.min(180, Math.max(96, viewport * 0.12))
      const traveled = start - section.getBoundingClientRect().top
      return { scrubSpan, fadeSpan, traveled }
    }

    const targetTime = () => {
      const duration = video.duration
      if (!Number.isFinite(duration) || duration <= 0) return null
      const frameCount = Math.max(1, Math.round(duration / frameDuration))
      const last = Math.min(duration, (frameCount - 1) * frameDuration)
      if (reduceMotion) return last
      const { scrubSpan, traveled } = scrubMetrics()
      const progress = Math.min(1, Math.max(0, traveled / scrubSpan))
      const index = Math.round(progress * (frameCount - 1))
      return index * frameDuration
    }

    const step = () => {
      if (cancelled) return
      const next = targetTime()
      if (next == null || video.readyState < 1) {
        armWatch()
        return
      }
      const drift = next - video.currentTime
      if (Math.abs(drift) < frameDuration * 0.45 || (video.ended && drift < frameDuration && drift > -frameDuration * 2)) {
        seeking = false
        force = false
        if (!video.paused) video.pause()
        clearWatch()
        applyFade()
        return
      }
      // Scrolling forward plays through. Seeking each B-frame aborts the
      // range request and freezes the assembly on a half-built frame.
      if (drift > 0) {
        if ((seeking || video.seeking) && !force) {
          armWatch()
          return
        }
        force = false
        if (video.paused || video.ended) {
          video.playbackRate = 1
          const pending = video.play()
          if (pending && typeof pending.catch === 'function') pending.catch(() => armWatch())
        }
        armWatch()
        return
      }
      if (!video.paused) video.pause()
      // Leave the in-flight seek alone. Replacing currentTime on every frame
      // aborts its range request, which is what froze the first pass.
      if ((seeking || video.seeking) && !force) {
        seeking = true
        armWatch()
        return
      }
      force = false
      seeking = true
      try {
        video.currentTime = next
        armWatch()
      } catch {
        seeking = false
        armWatch()
      }
    }

    const onSeeked = () => {
      seeking = false
      clearWatch()
      applyFade()
      step()
    }

    const lastFrameTime = () => {
      const duration = video.duration
      if (!Number.isFinite(duration) || duration <= 0) return null
      const frameCount = Math.max(1, Math.round(duration / frameDuration))
      return Math.min(duration, (frameCount - 1) * frameDuration)
    }

    // The last frame has to be the one on screen. A seek that has only been
    // requested, or a playhead stuck mid-clip, does not count.
    const showingLastFrame = () => {
      const last = lastFrameTime()
      if (last == null || video.seeking || video.readyState < 2) return false
      return video.currentTime >= last - frameDuration * 0.45
    }

    // After the long scrub, a short further scroll fades the lights-on still.
    // The fade stays shut until the last frame is actually showing. Scrolling
    // up clears that fade before the clip rewinds.
    const applyFade = () => {
      if (reduceMotion) {
        lights.style.opacity = '1'
        return
      }
      if (!showingLastFrame()) {
        lights.style.opacity = '0'
        return
      }
      const { scrubSpan, fadeSpan, traveled } = scrubMetrics()
      const fade = Math.min(1, Math.max(0, (traveled - scrubSpan) / fadeSpan))
      lights.style.opacity = fade.toFixed(4)
    }

    const onScroll = () => {
      if (raf) return
      raf = requestAnimationFrame(() => {
        raf = 0
        applyFade()
        step()
      })
    }

    const warm = () => {
      if (warmed || cancelled) return
      warmed = true
      if (video.preload !== 'auto') {
        video.preload = 'auto'
      }
      onScroll()
    }

    const onEnded = () => {
      seeking = false
      if (!video.paused) video.pause()
      applyFade()
    }

    let mediaTries = 0
    const onVideoError = () => {
      if (cancelled || mediaTries >= 1) return
      mediaTries += 1
      video.load()
    }

    video.muted = true
    video.defaultMuted = true
    video.playsInline = true
    video.preload = 'metadata'
    video.addEventListener('loadedmetadata', onScroll)
    video.addEventListener('canplay', onScroll)
    video.addEventListener('progress', onScroll)
    video.addEventListener('timeupdate', onScroll)
    video.addEventListener('seeked', onSeeked)
    video.addEventListener('ended', onEnded)
    video.addEventListener('waiting', armWatch)
    video.addEventListener('error', onVideoError)
    applyFade()
    if (video.readyState >= 1) onScroll()

    // Metadata only on first paint. Start the full download a couple of
    // screens early so the scrub can reach the last frame before the fade.
    const near = new IntersectionObserver(
      (entries) => {
        if (cancelled || !entries.some((entry) => entry.isIntersecting)) return
        near.disconnect()
        warm()
      },
      { rootMargin: '400% 0px' },
    )
    near.observe(section)

    if (!reduceMotion) {
      window.addEventListener('scroll', onScroll, { passive: true })
      window.addEventListener('resize', onScroll, { passive: true })
    }

    return () => {
      cancelled = true
      clearWatch()
      if (raf) cancelAnimationFrame(raf)
      near.disconnect()
      video.pause()
      video.removeEventListener('loadedmetadata', onScroll)
      video.removeEventListener('canplay', onScroll)
      video.removeEventListener('progress', onScroll)
      video.removeEventListener('timeupdate', onScroll)
      video.removeEventListener('seeked', onSeeked)
      video.removeEventListener('ended', onEnded)
      video.removeEventListener('waiting', armWatch)
      video.removeEventListener('error', onVideoError)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [reduceMotion])

  const rise = (delay = 0) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0, y: 18 },
          whileInView: { opacity: 1, y: 0 },
          viewport: { once: true, margin: '-10% 0px' },
          transition: { duration: 0.8, delay, ease },
        }

  return (
    <main>
      <section className="hero" aria-label="Cover">
        <div className="hero-frame">
          <img
            className="hero-photo"
            src={coverSrc}
            alt="Nomo between two players, the wraparound screen showing the match"
            width={3840}
            height={2160}
            fetchPriority="high"
          />
        </div>
        <div className="hero-fade" />
        <motion.div
          className="hero-copy"
          initial={reduce ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, ease }}
        >
          <a className="pill light" href="#ux">
            see more details
          </a>
        </motion.div>
      </section>

      <ProjectStory />

      <section
        className="page2"
        id="promise"
        ref={page2Ref}
        aria-label="MEET NOMO"
      >
        <div className="page2-stage">
          <video
            ref={videoRef}
            className="page2-video"
            src={assembleSrc}
            poster={reduceMotion ? assembleEnd : assemblePoster}
            muted
            playsInline
            preload="metadata"
            width={2560}
            height={1440}
            aria-label="Nomo assembling on the table: the body, then the neck, then the wraparound screen"
          />
          <img
            ref={lightsRef}
            className="page2-lights"
            src={lightsSrc}
            alt=""
            width={3840}
            height={2160}
            fetchPriority="low"
            decoding="async"
            aria-hidden="true"
          />
          <div className="page2-copy">
            <h2>MEET NOMO</h2>
            <p>
              Nomo feels the table’s atmosphere and each player’s mood
              <br />
              in real time by microphone and camera,
              <br />
              then answers with motion, light, and sound.
            </p>
          </div>
        </div>
      </section>

      <section className="close" id="close">
        <div className="close-frame">
          <DragReveal
            src={endPageSrc}
            coverSrc={endPageRevealSrc}
            alt="Nomo on a living-room table with three smiling people playing cards, its screen showing two spinner wheels"
          />
        </div>
      </section>

      <section className="band" id="craft">
        <motion.div className="center narrow" {...rise()}>
          <h2>How to use NOMO</h2>
        </motion.div>
      </section>

      <section ref={cardsRef} className="cards" id="cards" aria-label="Details">
        <HowToLeftClip />
        <HowToClip />
        <article className="card how-locked" aria-label="more details coming soon">
          <img
            className="how-locked-photo"
            src={howRightSrc}
            alt="A blurred photo of Nomo at a table with people playing cards"
            width={2400}
            height={1350}
            loading="lazy"
            decoding="async"
          />
          <img
            className="how-locked-blur"
            src={howRightSrc}
            alt=""
            width={2400}
            height={1350}
            loading="lazy"
            decoding="async"
            aria-hidden="true"
          />
          <div className="how-locked-frost" aria-hidden="true" />
          <svg className="how-locked-lock" width="46" height="60" viewBox="0 0 46 60" aria-hidden="true">
            <path
              fill="#3a3a3a"
              fillRule="evenodd"
              d="M23 3.5c7.5 0 13.5 6 13.5 13.5V30h-8V17c0-3-2.5-5.5-5.5-5.5S17.5 14 17.5 17v13h-8V17C9.5 9.5 15.5 3.5 23 3.5z"
            />
            <rect x="4" y="26" width="38" height="30" rx="8" fill="#3a3a3a" />
          </svg>
          <span className="how-locked-caption">more details coming soon</span>
        </article>
      </section>

      <section className="lower-seam" aria-label="Nomo speaker">
        <div className="lower-seam-frame" style={{ aspectRatio: '8879 / 5229' }}>
          <img
            src={speakerDetailSrc}
            alt="Nomo’s neck, with two speaker grilles in the recess"
            width={8879}
            height={5229}
            loading="lazy"
            decoding="async"
            fetchPriority="low"
          />
          <motion.svg
            className="seam-callout"
            viewBox="0 0 8879 5229"
            preserveAspectRatio="xMidYMid meet"
            aria-hidden="true"
            {...rise()}
          >
            <g fill="none" stroke="#6e6e6e" strokeWidth="8.5" strokeLinecap="round">
              <line x1="6198" y1="2524" x2="6198" y2="3408" />
            </g>
            <g
              transform="translate(5872.4 3439.5) scale(1.48)"
              fill="none"
              stroke="#3a3a3a"
              strokeWidth="13.72"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M 111.6 92.0 L 141.9 92.0 A 22.0 22.0 0 0 0 153.2 88.9 L 209.7 55.2 A 28.0 28.0 0 0 1 252.0 79.3 L 252.0 220.7 A 28.0 28.0 0 0 1 209.7 244.8 L 153.2 211.1 A 22.0 22.0 0 0 0 141.9 208.0 L 111.6 208.0 A 34.0 34.0 0 0 1 78.0 174.4 L 78.0 125.6 A 34.0 34.0 0 0 1 111.6 92.0 Z" />
              <path d="M 292 112 C 318 138, 318 182, 292 208" />
              <path d="M 322 82 C 364 126, 364 194, 322 238" />
            </g>
          </motion.svg>
        </div>
        <p className="lower-seam-caption">Nomo wraparound-screen multimedia speaker</p>
      </section>

      <section className="lower-seam" aria-label="Nomo lower body">
        <div className="lower-seam-frame">
          <img
            src={lowerSeamSrc}
            alt="Nomo’s lower body"
            width={5248}
            height={2952}
            loading="lazy"
            decoding="async"
            fetchPriority="low"
          />
        </div>
      </section>

      <section className="lower-seam" aria-label="Nomo torso">
        <div className="lower-seam-frame">
          <img
            src={torsoSeamSrc}
            alt="Nomo’s torso"
            width={5248}
            height={2952}
            loading="lazy"
            decoding="async"
            fetchPriority="low"
          />
          <motion.svg
            className="seam-callout"
            viewBox="0 0 5248 2952"
            preserveAspectRatio="xMidYMid meet"
            aria-hidden="true"
            {...rise()}
          >
            <g fill="none" stroke="#6e6e6e" strokeWidth="5" strokeLinecap="round">
              <line x1="3197" y1="2316" x2="3524" y2="2316" />
            </g>
            <g fill="none" stroke="#3a3a3a" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3551" y="2096" width="56" height="122" rx="28" />
              <path d="M 3534 2168 L 3534 2224 A 45 42 0 0 0 3624 2224 L 3624 2168" />
              <line x1="3579" y1="2266" x2="3579" y2="2312" />
              <line x1="3558" y1="2312" x2="3600" y2="2312" />
            </g>
          </motion.svg>
        </div>
        <p className="lower-seam-caption">Built-in microphone collects players’ voices, judges changes in mood and atmosphere from conversation & the volume.</p>
      </section>

      <ScreenBreakdown id="ux" />

      <section className="next-work" aria-label="Next">
        <p className="next-work-title">
          <svg
            viewBox="-11.230 18.282 722.790 258.558"
            aria-hidden="true"
            focusable="false"
          >
            <title>Next</title>
            <circle cx="0.000" cy="29.512" r="11.230" />
            <circle cx="175.083" cy="29.512" r="11.230" />
            <circle cx="0.000" cy="59.025" r="11.230" />
            <circle cx="175.083" cy="59.025" r="11.230" />
            <circle cx="0.000" cy="88.537" r="11.230" />
            <circle cx="29.180" cy="88.537" r="11.230" />
            <circle cx="175.083" cy="88.537" r="11.230" />
            <circle cx="0.000" cy="118.049" r="11.230" />
            <circle cx="58.361" cy="118.049" r="11.230" />
            <circle cx="175.083" cy="118.049" r="11.230" />
            <circle cx="0.000" cy="147.562" r="11.230" />
            <circle cx="87.541" cy="147.562" r="11.230" />
            <circle cx="175.083" cy="147.562" r="11.230" />
            <circle cx="0.000" cy="177.074" r="11.230" />
            <circle cx="116.722" cy="177.074" r="11.230" />
            <circle cx="175.083" cy="177.074" r="11.230" />
            <circle cx="0.000" cy="206.586" r="11.230" />
            <circle cx="145.902" cy="206.586" r="11.230" />
            <circle cx="175.083" cy="206.586" r="11.230" />
            <circle cx="0.000" cy="236.098" r="11.230" />
            <circle cx="175.083" cy="236.098" r="11.230" />
            <circle cx="0.000" cy="265.611" r="11.230" />
            <circle cx="175.083" cy="265.611" r="11.230" />
            <circle cx="262.624" cy="88.537" r="11.230" />
            <circle cx="291.804" cy="88.537" r="11.230" />
            <circle cx="320.985" cy="88.537" r="11.230" />
            <circle cx="350.165" cy="88.537" r="11.230" />
            <circle cx="233.443" cy="118.049" r="11.230" />
            <circle cx="379.345" cy="118.049" r="11.230" />
            <circle cx="233.443" cy="147.562" r="11.230" />
            <circle cx="262.624" cy="147.562" r="11.230" />
            <circle cx="291.804" cy="147.562" r="11.230" />
            <circle cx="320.985" cy="147.562" r="11.230" />
            <circle cx="350.165" cy="147.562" r="11.230" />
            <circle cx="379.345" cy="147.562" r="11.230" />
            <circle cx="233.443" cy="177.074" r="11.230" />
            <circle cx="233.443" cy="206.586" r="11.230" />
            <circle cx="233.443" cy="236.098" r="11.230" />
            <circle cx="379.345" cy="236.098" r="11.230" />
            <circle cx="262.624" cy="265.611" r="11.230" />
            <circle cx="291.804" cy="265.611" r="11.230" />
            <circle cx="320.985" cy="265.611" r="11.230" />
            <circle cx="350.165" cy="265.611" r="11.230" />
            <circle cx="437.706" cy="88.537" r="11.230" />
            <circle cx="554.428" cy="88.537" r="11.230" />
            <circle cx="437.706" cy="118.049" r="11.230" />
            <circle cx="554.428" cy="118.049" r="11.230" />
            <circle cx="466.887" cy="147.562" r="11.230" />
            <circle cx="525.248" cy="147.562" r="11.230" />
            <circle cx="496.067" cy="177.074" r="11.230" />
            <circle cx="466.887" cy="206.586" r="11.230" />
            <circle cx="525.248" cy="206.586" r="11.230" />
            <circle cx="437.706" cy="236.098" r="11.230" />
            <circle cx="554.428" cy="236.098" r="11.230" />
            <circle cx="437.706" cy="265.611" r="11.230" />
            <circle cx="554.428" cy="265.611" r="11.230" />
            <circle cx="641.969" cy="29.512" r="11.230" />
            <circle cx="641.969" cy="59.025" r="11.230" />
            <circle cx="612.789" cy="88.537" r="11.230" />
            <circle cx="641.969" cy="88.537" r="11.230" />
            <circle cx="671.150" cy="88.537" r="11.230" />
            <circle cx="700.330" cy="88.537" r="11.230" />
            <circle cx="641.969" cy="118.049" r="11.230" />
            <circle cx="641.969" cy="147.562" r="11.230" />
            <circle cx="641.969" cy="177.074" r="11.230" />
            <circle cx="641.969" cy="206.586" r="11.230" />
            <circle cx="641.969" cy="236.098" r="11.230" />
            <circle cx="671.150" cy="265.611" r="11.230" />
            <circle cx="700.330" cy="265.611" r="11.230" />
          </svg>
          Next
        </p>
        <a className="next-work-link" href="https://cai7777777cheng.github.io/HapticLink-Website/">
          <div className="next-work-frame">
            <img
              src={hapticNextSrc}
              alt="HapticLink"
              width={10132}
              height={7143}
              loading="lazy"
              decoding="async"
              fetchPriority="low"
            />
          </div>
        </a>
      </section>
    </main>
  )
}
