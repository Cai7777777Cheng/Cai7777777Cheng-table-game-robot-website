import { useEffect, useRef } from 'react'

const diagramSrc = `${import.meta.env.BASE_URL}ux-breakdown-v2.jpg`
const demoVideoSrc = `${import.meta.env.BASE_URL}wraparound-screen-content-generation-faststart.mp4`
const demoPosterSrc = `${import.meta.env.BASE_URL}wraparound-screen-content-generation-poster.jpg`
const demoUrl = 'https://cai7777777cheng.github.io/Table-robot-function/'

export function ScreenBreakdown({ id }: { id?: string }) {
  const sectionRef = useRef<HTMLElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    const video = videoRef.current
    const root = sectionRef.current
    if (!video || !root) return
    const near = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return
        near.disconnect()
        if (video.preload === 'none') video.preload = 'metadata'
      },
      { rootMargin: '200% 0px' },
    )
    near.observe(root)
    return () => near.disconnect()
  }, [])

  return (
    <section ref={sectionRef} className="ux-block" id={id} aria-label="Screen content breakdown">
      <div className="ux-frame">
        <img
          src={diagramSrc}
          alt="Exploded view of the screen: status bar, state filters, skill filters, effects, character, and environment"
          width={2400}
          height={1216}
          loading="lazy"
          decoding="async"
          fetchPriority="low"
        />
      </div>
      <div className="ux-copy">
        <p>A demonstration of how wraparound-screen content is generated.</p>
        <video
          ref={videoRef}
          className="ux-demo"
          src={demoVideoSrc}
          poster={demoPosterSrc}
          controls
          playsInline
          preload="none"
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
