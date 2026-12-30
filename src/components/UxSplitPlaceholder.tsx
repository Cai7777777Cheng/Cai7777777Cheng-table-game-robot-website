import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useNearElement } from '../useNear.tsx'

const OPTIONS = [1, 2, 3] as const

const OPTION_TITLES = {
  1: 'Shared Game Atmosphere',
  2: 'Beginner Guidance',
  3: 'Private Emotion Sharing',
} as const

const THUMB_CAPTIONS = [
  'Multimedia AIGC visual output matched to emotion and game atmosphere',
  'Robot expression changes',
  'Robot arm and waist-twist interaction',
] as const

const robotSrc = `${import.meta.env.BASE_URL}ux-chain-top-left-v1.jpg`
const middleRobotSrc = `${import.meta.env.BASE_URL}ux-chain-middle-robot-v2.jpg`
const torsoSrc = `${import.meta.env.BASE_URL}nomo-torso-speaker-grille-orig-v1.webp`
const assembleEndSrc = `${import.meta.env.BASE_URL}page2-assemble-end.jpg`
const lightsSrc = `${import.meta.env.BASE_URL}page2-lights-on.jpg`
const expressionSrc = `${import.meta.env.BASE_URL}robot-expression-changes-v2.mp4`
const faceCloseupSrc = `${import.meta.env.BASE_URL}ux-chain-face-closeup-v1.jpg`
const MIC_CAPTION = 'Captures speech content and recognizes volume and emotion'
const FACE_CAPTION = 'Facial emotion recognition'
const EXPRESSION_LEADER_Y = 0.545

type SideChoice = { side: 'left' | 'right'; index: number }

type EdgeCache = {
  width: number
  height: number
  left: Int16Array
  right: Int16Array
  mainRight: Int16Array
}

const edgeCache = new WeakMap<HTMLImageElement, EdgeCache>()

function artworkEdges(img: HTMLImageElement): EdgeCache | null {
  if (!img.complete || img.naturalWidth === 0) return null
  const cached = edgeCache.get(img)
  if (cached) return cached

  const canvas = document.createElement('canvas')
  canvas.width = img.naturalWidth
  canvas.height = img.naturalHeight
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) return null
  ctx.drawImage(img, 0, 0)
  const { data, width, height } = ctx.getImageData(0, 0, canvas.width, canvas.height)
  const left = new Int16Array(height)
  const right = new Int16Array(height)
  const mainRight = new Int16Array(height)
  left.fill(-1)
  right.fill(-1)
  mainRight.fill(-1)

  for (let y = 0; y < height; y += 1) {
    const row = y * width * 4
    let gap = 0
    let inMain = false
    let mainClosed = false
    for (let x = 0; x < width; x += 1) {
      const i = row + x * 4
      const art = data[i + 3] > 20 && !(data[i] > 246 && data[i + 1] > 246 && data[i + 2] > 246)
      if (art) {
        if (left[y] < 0) left[y] = x
        right[y] = x
        if (!mainClosed) {
          inMain = true
          mainRight[y] = x
          gap = 0
        }
      } else if (inMain && !mainClosed) {
        gap += 1
        if (gap > 36) mainClosed = true
      }
    }
  }

  const edges = { width, height, left, right, mainRight }
  edgeCache.set(img, edges)
  return edges
}

function artworkEdgeAt(
  img: HTMLImageElement,
  yFrac: number,
  side: 'left' | 'right' | 'mainRight',
) {
  const edges = artworkEdges(img)
  if (!edges) return null
  const y = Math.max(0, Math.min(edges.height - 1, Math.round(yFrac * (edges.height - 1))))
  const value = side === 'left' ? edges.left[y] : side === 'mainRight' ? edges.mainRight[y] : edges.right[y]
  if (value < 0) return null
  return value / edges.width
}

function localBox(chain: HTMLElement) {
  const chainBox = chain.getBoundingClientRect()
  const scale = chain.offsetWidth > 0 ? chainBox.width / chain.offsetWidth : 1
  return { chainBox, scale }
}

function placeLeaders(chain: HTMLElement) {
  chain.style.position = 'relative'
  const { chainBox, scale } = localBox(chain)
  const photo = chain.querySelector('.ux-chain-photo')
  const main = chain.querySelector('.ux-chain-main')
  const thumbs = chain.querySelectorAll('.ux-chain-side .ux-thumb')
  const leaders = chain.querySelectorAll('.ux-leader-reach')
  const slots = chain.querySelectorAll('.ux-leader-slot')

  leaders.forEach((leader, index) => {
    if (!(leader instanceof HTMLElement) || !(thumbs[index] instanceof HTMLElement)) return
    const thumb = thumbs[index].getBoundingClientRect()
    let centerY = (thumb.top + thumb.bottom) / 2
    let start = slots[index]?.getBoundingClientRect().left ?? chainBox.left

    if (photo instanceof HTMLImageElement) {
      const photoBox = photo.getBoundingClientRect()
      if (index === 1 && chain.dataset.expressionSelected === 'true') {
        centerY = photoBox.top + photoBox.height * EXPRESSION_LEADER_Y
      }
      const yFrac = (centerY - photoBox.top) / photoBox.height
      const edge = artworkEdgeAt(photo, yFrac, index === 2 ? 'mainRight' : 'right')
      if (edge !== null) start = photoBox.left + edge * photoBox.width
    } else if (main instanceof HTMLElement) {
      start = main.getBoundingClientRect().right
    }

    leader.style.left = `${(start - chainBox.left) / scale}px`
    leader.style.width = `${Math.max(0, thumb.left - start) / scale}px`
    leader.style.top = `${(centerY - chainBox.top) / scale}px`
  })

  const startFrame = chain.querySelector('.ux-chain-start-frame')
  const startLeader = chain.querySelector('.ux-leader-link')
  if (startFrame instanceof HTMLElement && startLeader instanceof HTMLElement) {
    const startBox = startFrame.getBoundingClientRect()
    const lineY = (startBox.top + startBox.bottom) / 2
    let end = chainBox.right
    if (photo instanceof HTMLImageElement) {
      const photoBox = photo.getBoundingClientRect()
      const yFrac = (lineY - photoBox.top) / photoBox.height
      const edge = artworkEdgeAt(photo, yFrac, 'left')
      end = edge === null ? photoBox.left : photoBox.left + edge * photoBox.width
    } else if (main instanceof HTMLElement) {
      end = main.getBoundingClientRect().left
    }
    startLeader.style.left = `${(startBox.right - chainBox.left) / scale}px`
    startLeader.style.width = `${Math.max(0, end - startBox.right) / scale}px`
    startLeader.style.top = `${(lineY - chainBox.top) / scale}px`
  }

  const leftThumb = chain.querySelector('.ux-thumb-left')
  const leftLeader = chain.querySelector('.ux-leader-left-reach')
  if (!(leftThumb instanceof HTMLElement) || !(leftLeader instanceof HTMLElement)) return

  const leftBox = leftThumb.getBoundingClientRect()
  const lineY = (leftBox.top + leftBox.bottom) / 2
  let end = chainBox.right
  if (photo instanceof HTMLImageElement) {
    const photoBox = photo.getBoundingClientRect()
    const yFrac = (lineY - photoBox.top) / photoBox.height
    const edge = artworkEdgeAt(photo, yFrac, 'left')
    end = edge === null ? photoBox.left : photoBox.left + edge * photoBox.width
  } else if (main instanceof HTMLElement) {
    end = main.getBoundingClientRect().left
  }

  const start = leftBox.right
  leftLeader.style.left = `${(start - chainBox.left) / scale}px`
  leftLeader.style.width = `${Math.max(0, end - start) / scale}px`
  leftLeader.style.top = `${(lineY - chainBox.top) / scale}px`
}

function ExpressionThumb() {
  const frameRef = useRef<HTMLSpanElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const near = useNearElement(frameRef, '240px 0px')

  useEffect(() => {
    const frame = frameRef.current
    const video = videoRef.current
    if (!frame || !video || !near) return

    video.muted = true
    video.defaultMuted = true
    video.playsInline = true

    const play = () => {
      void video.play().catch(() => {})
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) play()
        else video.pause()
      },
      { threshold: 0.01 },
    )
    observer.observe(frame)
    video.addEventListener('canplay', play)
    play()

    return () => {
      observer.disconnect()
      video.removeEventListener('canplay', play)
    }
  }, [near])

  return (
    <span className="ux-thumb ux-thumb-expression" ref={frameRef}>
      <video
        ref={videoRef}
        src={near ? expressionSrc : undefined}
        muted
        loop
        autoPlay
        playsInline
        preload={near ? 'auto' : 'none'}
        width={1848}
        height={1144}
        aria-hidden="true"
      />
    </span>
  )
}

function UxChain({ option, active }: { option: (typeof OPTIONS)[number]; active: boolean }) {
  const ref = useRef<HTMLDivElement>(null)
  const [chosen, setChosen] = useState<SideChoice | null>(null)
  const [faceCloseup, setFaceCloseup] = useState(false)
  const placeholder = option !== 1
  const expressionSelected = chosen?.side === 'right' && chosen.index === 1

  useEffect(() => {
    if (chosen?.side !== 'left' || chosen.index !== 0) return
    const timer = window.setTimeout(() => setFaceCloseup(true), 800)
    return () => window.clearTimeout(timer)
  }, [chosen])

  const choose = (next: SideChoice) => {
    setFaceCloseup(false)
    setChosen(next)
  }

  useLayoutEffect(() => {
    if (!active) return
    const chain = ref.current
    const panel = chain?.closest('.ux-split-panel')
    if (!chain || !(panel instanceof HTMLElement)) return

    const fit = () => {
      const leftCard = document.querySelector('#cards .card.how-left')
      const rightCard = document.querySelector('#cards .card.how-locked')
      chain.style.transform = 'none'
      chain.style.paddingBottom = '0px'
      const leftColumn = chain.querySelector('.ux-chain-robot')
      if (leftColumn instanceof HTMLElement) {
        const overflow = leftColumn.getBoundingClientRect().bottom - chain.getBoundingClientRect().bottom
        chain.style.paddingBottom = `${Math.max(0, overflow + 8)}px`
      }
      const chainBox = chain.getBoundingClientRect()
      const natural = chainBox.width
      if (!leftCard || !rightCard || natural <= 0) return
      const targetLeft = leftCard.getBoundingClientRect().left
      const targetRight = rightCard.getBoundingClientRect().right
      const scale = (targetRight - targetLeft) / natural
      const dx = targetLeft - chainBox.left
      chain.style.setProperty('--ux-scale', String(scale))
      chain.style.transform = `translateX(${dx}px) scale(${scale})`
      panel.style.height = `${chain.offsetHeight * scale}px`
      placeLeaders(chain)
    }

    fit()
    const observer = new ResizeObserver(fit)
    observer.observe(panel)
    observer.observe(chain)
    window.addEventListener('resize', fit)
    const photo = chain.querySelector('.ux-chain-photo')
    photo?.addEventListener('load', fit)
    const torso = chain.querySelector('.ux-thumb-left img')
    torso?.addEventListener('load', fit)
    const onTransitionEnd = () => placeLeaders(chain)
    chain.addEventListener('transitionend', onTransitionEnd)

    let frame = 0
    const started = performance.now()
    const follow = (now: number) => {
      placeLeaders(chain)
      if (now - started < 520) frame = requestAnimationFrame(follow)
    }
    frame = requestAnimationFrame(follow)

    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      window.removeEventListener('resize', fit)
      photo?.removeEventListener('load', fit)
      torso?.removeEventListener('load', fit)
      chain.removeEventListener('transitionend', onTransitionEnd)
      panel.style.height = ''
    }
  }, [active, chosen, faceCloseup])

  const leftClass = (index: number) => {
    if (chosen === null) return 'ux-left-choice'
    return chosen.side === 'left' && chosen.index === index ? 'ux-left-choice is-on' : 'ux-left-choice is-dim'
  }

  const rightClass = (index: number) => {
    if (chosen === null) return 'ux-thumb-choice'
    return chosen.side === 'right' && chosen.index === index ? 'ux-thumb-choice is-on' : 'ux-thumb-choice is-dim'
  }

  return (
    <div
      className="ux-chain"
      data-chain={option}
      data-expression-selected={expressionSelected ? 'true' : 'false'}
      ref={ref}
    >
      <div className={chosen === null ? 'ux-chain-robot is-idle' : 'ux-chain-robot has-choice'}>
        {placeholder ? (
          <>
            <button
              type="button"
              className={leftClass(0)}
              aria-pressed={chosen?.side === 'left' && chosen.index === 0}
              onClick={() => choose({ side: 'left', index: 0 })}
            >
              <span className="ux-left-frame ux-chain-start-frame ux-side-placeholder" aria-hidden="true" />
            </button>
            <button
              type="button"
              className={leftClass(1)}
              aria-pressed={chosen?.side === 'left' && chosen.index === 1}
              onClick={() => choose({ side: 'left', index: 1 })}
            >
              <span className="ux-left-frame ux-thumb-left ux-side-placeholder" aria-hidden="true" />
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              className={leftClass(0)}
              aria-pressed={chosen?.side === 'left' && chosen.index === 0}
              onClick={() => choose({ side: 'left', index: 0 })}
            >
              <span className="ux-left-frame ux-chain-start-frame">
                <img
                  className={faceCloseup ? 'ux-chain-start is-closeup' : 'ux-chain-start'}
                  src={faceCloseup ? faceCloseupSrc : robotSrc}
                  alt=""
                  width={faceCloseup ? 4243 : 5754}
                  height={4646}
                />
              </span>
              <span className="ux-thumb-caption ux-left-caption">{FACE_CAPTION}</span>
            </button>
            <button
              type="button"
              className={leftClass(1)}
              aria-pressed={chosen?.side === 'left' && chosen.index === 1}
              onClick={() => choose({ side: 'left', index: 1 })}
            >
              <span className="ux-left-frame ux-thumb-left">
                <img src={torsoSrc} alt="Nomo’s torso" width={6660} height={3922} loading="lazy" />
              </span>
              <span className="ux-thumb-caption ux-left-caption">{MIC_CAPTION}</span>
            </button>
          </>
        )}
      </div>
      <span className="ux-leader ux-leader-link-slot" aria-hidden="true" />
      <span className="ux-leader ux-leader-link" aria-hidden="true" />
      {option === 1 ? (
        <img
          className="ux-chain-photo"
          src={middleRobotSrc}
          alt=""
          width={3902}
          height={3889}
          loading="lazy"
        />
      ) : (
        <span className="ux-chain-main" aria-hidden="true" />
      )}
      {option === 1 ? <img className="ux-face-preload" src={faceCloseupSrc} alt="" width={4243} height={4646} /> : null}
      <div className={chosen === null ? 'ux-chain-side' : 'ux-chain-side has-choice'}>
        {placeholder
          ? THUMB_CAPTIONS.map((caption, index) => (
              <button
                key={caption}
                type="button"
                className={rightClass(index)}
                aria-pressed={chosen?.side === 'right' && chosen.index === index}
                onClick={() => choose({ side: 'right', index })}
              >
                <span className="ux-thumb ux-side-placeholder" />
              </button>
            ))
          : THUMB_CAPTIONS.map((caption, index) => (
              <button
                key={caption}
                type="button"
                className={rightClass(index)}
                aria-pressed={chosen?.side === 'right' && chosen.index === index}
                onClick={() => choose({ side: 'right', index })}
              >
                {index === 0 ? (
                  <span className="ux-thumb ux-thumb-fade">
                    <img src={assembleEndSrc} alt="" width={3840} height={2160} loading="lazy" />
                    <img className="ux-thumb-lights" src={lightsSrc} alt="" width={3840} height={2160} loading="lazy" />
                  </span>
                ) : index === 1 ? (
                  <ExpressionThumb />
                ) : (
                  <span className="ux-thumb" />
                )}
                <span className="ux-thumb-caption">{caption}</span>
              </button>
            ))}
        <span className="ux-leader ux-leader-slot" aria-hidden="true" />
        <span className="ux-leader ux-leader-slot" aria-hidden="true" />
        <span className="ux-leader ux-leader-slot" aria-hidden="true" />
      </div>
      <span className="ux-leader ux-leader-reach" aria-hidden="true" />
      <span className="ux-leader ux-leader-reach" aria-hidden="true" />
      <span className="ux-leader ux-leader-reach" aria-hidden="true" />
      <span className="ux-leader ux-leader-left-reach" aria-hidden="true" />
    </div>
  )
}

function OptionButton({
  option,
  selected,
  onSelect,
}: {
  option: (typeof OPTIONS)[number]
  selected: boolean
  onSelect: (option: (typeof OPTIONS)[number]) => void
}) {
  return (
    <button
      type="button"
      role="tab"
      id={`ux-split-tab-${option}`}
      aria-selected={selected}
      aria-controls="ux-split-panel"
      className={selected ? 'ux-split-choice on' : 'ux-split-choice'}
      onClick={() => onSelect(option)}
    >
      <span className="ux-split-option">{option}</span>
      <span className="ux-split-caption">{OPTION_TITLES[option]}</span>
    </button>
  )
}

export function UxSplitPlaceholder() {
  const [selected, setSelected] = useState<(typeof OPTIONS)[number]>(1)
  const before = OPTIONS.filter((option) => option < selected)
  const after = OPTIONS.filter((option) => option > selected)

  return (
    <section className="ux-split" aria-labelledby="ux-split-title">
      <h2 id="ux-split-title">Human-Computer Interaction UX Breakdown</h2>
      <div className="ux-split-options" role="tablist" aria-label="Human-Computer Interaction UX Breakdown">
        <div className="ux-split-side left">
          {before.map((option) => (
            <OptionButton key={option} option={option} selected={false} onSelect={setSelected} />
          ))}
        </div>
        <div className="ux-split-center">
          <OptionButton option={selected} selected onSelect={setSelected} />
        </div>
        <div className="ux-split-side right">
          {after.map((option) => (
            <OptionButton key={option} option={option} selected={false} onSelect={setSelected} />
          ))}
        </div>
      </div>
      <div
        className="ux-split-panel"
        id="ux-split-panel"
        role="tabpanel"
        aria-labelledby={`ux-split-tab-${selected}`}
      >
        {OPTIONS.map((option) => (
          <div key={option} hidden={selected !== option}>
            <UxChain option={option} active={selected === option} />
          </div>
        ))}
      </div>
    </section>
  )
}
