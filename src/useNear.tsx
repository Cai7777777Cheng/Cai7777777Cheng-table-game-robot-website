import { useEffect, useRef, useState, type ImgHTMLAttributes } from 'react'
import { requestImageSlot, whenVisibleImagesIdle } from './imageQueue.ts'

// A loaded transparent pixel keeps the reserved box and avoids the browser's
// broken-image icon and alt text while the real file is still waiting.
export const IMAGE_PLACEHOLDER =
  'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw=='

export function useNearElement(
  ref: { current: HTMLElement | null },
  rootMargin: string,
) {
  const [near, setNear] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el || near) return

    const marginPx = Number.parseFloat(rootMargin) || 0
    const marginIsPercent = rootMargin.includes('%')
    const extra = marginIsPercent
      ? ((Number.parseFloat(rootMargin) || 0) / 100) * window.innerHeight
      : marginPx

    const inRange = (node: HTMLElement) => {
      const rect = node.getBoundingClientRect()
      const view = window.innerHeight
      return rect.bottom >= -extra && rect.top <= view + extra
    }

    let observer: IntersectionObserver | undefined
    let observerCleanup: (() => void) | undefined
    let cancelled = false

    const start = () => {
      if (cancelled || near) return
      const node = ref.current
      if (!node) return
      if (inRange(node)) {
        setNear(true)
        return
      }
      observer = new IntersectionObserver(
        (entries) => {
          if (!entries.some((entry) => entry.isIntersecting)) return
          observer?.disconnect()
          setNear(true)
        },
        { rootMargin },
      )
      observer.observe(node)
      const recheck = () => {
        const current = ref.current
        if (!current || !inRange(current)) return
        observer?.disconnect()
        window.removeEventListener('scroll', recheck)
        window.removeEventListener('resize', recheck)
        setNear(true)
      }
      window.addEventListener('scroll', recheck, { passive: true })
      window.addEventListener('resize', recheck)
      observerCleanup = () => {
        window.removeEventListener('scroll', recheck)
        window.removeEventListener('resize', recheck)
      }
    }

    const styled = () => {
      const frame = document.querySelector('.hero-frame')
      if (!(frame instanceof HTMLElement)) return document.readyState !== 'loading'
      return getComputedStyle(frame).aspectRatio !== 'auto'
    }

    if (styled()) start()
    else {
      const wait = window.setInterval(() => {
        if (!styled()) return
        window.clearInterval(wait)
        start()
      }, 32)
      return () => {
        cancelled = true
        window.clearInterval(wait)
        observer?.disconnect()
        observerCleanup?.()
      }
    }

    return () => {
      cancelled = true
      observer?.disconnect()
      observerCleanup?.()
    }
  }, [ref, near, rootMargin])
  return near
}

export function useQueuedSrc(
  ref: { current: HTMLImageElement | null },
  src: string | undefined,
  enabled: boolean,
) {
  const [readySrc, setReadySrc] = useState<string>()
  useEffect(() => {
    if (!enabled || !src) return
    const el = ref.current
    if (!el) return
    let cancelled = false
    const release = requestImageSlot(
      el,
      src,
      (resolvedSrc) => {
        if (!cancelled) setReadySrc(resolvedSrc)
      },
      () => {
        if (!cancelled) setReadySrc(undefined)
      },
    )
    return () => {
      cancelled = true
      release()
    }
  }, [ref, src, enabled])
  return enabled ? readySrc : undefined
}

export function useAfterVisibleImages(ready: boolean) {
  const [go, setGo] = useState(false)
  useEffect(() => {
    if (!ready) return
    return whenVisibleImagesIdle(() => setGo(true))
  }, [ready])
  return ready && go
}

type DeferredImgProps = ImgHTMLAttributes<HTMLImageElement> & {
  src: string
  rootMargin?: string
}

export function DeferredImg({ src, rootMargin = '240px 0px', onLoad, onError, ...rest }: DeferredImgProps) {
  const ref = useRef<HTMLImageElement>(null)
  const near = useNearElement(ref, rootMargin)
  const queuedSrc = useQueuedSrc(ref, src, near)
  return (
    <img
      ref={ref}
      src={queuedSrc ?? IMAGE_PLACEHOLDER}
      decoding="async"
      onLoad={onLoad}
      onError={onError}
      {...rest}
    />
  )
}
