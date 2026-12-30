import { useEffect, useRef, useState } from 'react'
import { DeferredImg, useAfterVisibleImages } from '../useNear.tsx'

const diagramSrc = `${import.meta.env.BASE_URL}ux-breakdown-v2.jpg`
const demoVideoSrc = `${import.meta.env.BASE_URL}wraparound-screen-content-generation-faststart.mp4`
const demoPosterSrc = `${import.meta.env.BASE_URL}wraparound-screen-content-generation-poster.jpg`
const demoUrl = 'https://cai7777777cheng.github.io/Table-robot-function/'

export function ScreenBreakdown({ id }: { id?: string }) {
  const sectionRef = useRef<HTMLElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const [demoReady, setDemoReady] = useState(false)
  const demoVideoReady = useAfterVisibleImages(demoReady)

  useEffect(() => {
    const root = sectionRef.current
    if (!root || demoReady) return
    const near = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return
        near.disconnect()
        setDemoReady(true)
      },
      { rootMargin: '40% 0px' },
    )
    near.observe(root)
    return () => near.disconnect()
  }, [demoReady])

  return (
    <section ref={sectionRef} className="ux-block" id={id} aria-label="Screen content breakdown">
      <div className="ux-frame">
        <DeferredImg
          src={diagramSrc}
          alt="Exploded view of the screen: status bar, state filters, skill filters, effects, character, and environment"
          width={2400}
          height={1216}
          fetchPriority="low"
        />
      </div>
      <div className="ux-copy">
        <p>A demonstration of how wraparound-screen content is generated.</p>
        <video
          ref={videoRef}
          className="ux-demo"
          src={demoVideoReady ? demoVideoSrc : undefined}
          poster={demoReady ? demoPosterSrc : undefined}
          controls
          playsInline
          preload={demoVideoReady ? 'metadata' : 'none'}
          width={1920}
          height={1080}
        />
        <a className="ux-more" href={demoUrl} target="_blank" rel="noreferrer">
          See More UX?
        </a>
      </div>
    </section>
  )
}
