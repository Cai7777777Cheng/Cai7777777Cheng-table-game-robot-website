import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useReducedMotion } from 'framer-motion'
import { useNearElement } from '../useNear.tsx'

const OPTIONS = [1, 2, 3] as const

const OPTION_TITLES = {
  1: 'Shared Game Atmosphere',
  2: 'Beginner Guidance',
  3: 'Private Emotion Sharing',
} as const

const THUMB_CAPTIONS = [
  'Multimedia AIGC visual output',
  'Robot expression changes',
  'Robot arm and waist-twist interaction',
] as const

const robotSrc = `${import.meta.env.BASE_URL}ux-chain-top-left-v1.jpg`
const middleRobotSrc = `${import.meta.env.BASE_URL}ux-chain-middle-robot-v2.jpg`
const soundFieldSrc = `${import.meta.env.BASE_URL}ux-left-sound-field-v2.jpg`
const assembleEndSrc = `${import.meta.env.BASE_URL}page2-assemble-end.jpg`
const lightsSrc = `${import.meta.env.BASE_URL}page2-lights-on.jpg`
const expressionSrc = `${import.meta.env.BASE_URL}robot-expression-changes-v2.mp4`
const armSrc = `${import.meta.env.BASE_URL}triple-action-map-3s-v22.mp4`
const faceCloseupSrc = `${import.meta.env.BASE_URL}ux-chain-face-closeup-fabric-v3.jpg`
const MIC_CAPTION = 'Captures speech content and recognizes volume and emotion'
const FACE_CAPTION = 'Facial emotion recognition'
const AGENT_CAPTION = 'Agent processing'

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
  const y0 = Math.max(0, Math.min(edges.height - 1, Math.round(yFrac * (edges.height - 1))))
  const edgeAt = (y: number) => (side === 'left' ? edges.left[y] : side === 'mainRight' ? edges.mainRight[y] : edges.right[y])
  // A thumbnail can sit above or below the photo. Use the nearest row that still has artwork
  // so the dotted leader starts on the moved middle image.
  if (edgeAt(y0) >= 0) return edgeAt(y0) / edges.width
  for (let delta = 1; delta < edges.height; delta += 1) {
    const up = y0 - delta
    const down = y0 + delta
    if (up >= 0 && edgeAt(up) >= 0) return edgeAt(up) / edges.width
    if (down < edges.height && edgeAt(down) >= 0) return edgeAt(down) / edges.width
  }
  return null
}

function localBox(chain: HTMLElement) {
  const chainBox = chain.getBoundingClientRect()
  const scale = chain.offsetWidth > 0 ? chainBox.width / chain.offsetWidth : 1
  return { chainBox, scale }
}

function imageReady(img: HTMLImageElement) {
  return img.complete && img.naturalWidth > 0
}

function hideUnsettledLeaders(chain: HTMLElement) {
  chain.querySelectorAll('.ux-leader-reach').forEach((leader) => {
    if (leader instanceof HTMLElement) leader.style.width = '0px'
  })
  const merge = chain.querySelector('.ux-leader-merge')
  if (merge instanceof SVGSVGElement) {
    merge.querySelector('.ux-leader-merge-path')?.setAttribute('d', '')
    merge.querySelector('.ux-leader-merge-arrow')?.setAttribute('d', '')
  }
}

function placeLeaders(chain: HTMLElement) {
  chain.style.position = 'relative'
  const { chainBox, scale } = localBox(chain)
  const photo = chain.querySelector('.ux-chain-photo')
  const main = chain.querySelector('.ux-chain-main')
  const thumbs = chain.querySelectorAll('.ux-chain-side .ux-thumb')
  const leaders = chain.querySelectorAll('.ux-leader-reach')
  const slots = chain.querySelectorAll('.ux-leader-slot')

  // Hidden slot markers report a 0×0 box. Using that as the leader start
  // stretches the dotted lines across the whole chain until the photo can be sampled.
  if (photo instanceof HTMLImageElement && !imageReady(photo)) {
    hideUnsettledLeaders(chain)
    return
  }

  leaders.forEach((leader, index) => {
    if (!(leader instanceof HTMLElement) || !(thumbs[index] instanceof HTMLElement)) return
    const thumb = thumbs[index].getBoundingClientRect()
    const centerY = (thumb.top + thumb.bottom) / 2
    let start = slots[index]?.getBoundingClientRect().left ?? chainBox.left

    if (photo instanceof HTMLImageElement) {
      const photoBox = photo.getBoundingClientRect()
      const yFrac = photoBox.height > 0 ? (centerY - photoBox.top) / photoBox.height : 0
      const edge = artworkEdgeAt(photo, yFrac, index === 2 ? 'mainRight' : 'right')
      start = edge === null ? photoBox.right : photoBox.left + edge * photoBox.width
    } else if (main instanceof HTMLElement) {
      start = main.getBoundingClientRect().right
    }

    leader.style.left = `${(start - chainBox.left) / scale}px`
    leader.style.width = `${Math.max(0, thumb.left - start) / scale}px`
    leader.style.top = `${(centerY - chainBox.top) / scale}px`
  })

  const merge = chain.querySelector('.ux-leader-merge')
  if (merge instanceof SVGSVGElement) {
    placeMergedLeftLeader(chain, merge, chainBox, scale, photo, main)
    return
  }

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

function roundedArrowHead(tipX: number, y: number, width: number, height: number, radius: number) {
  const base = tipX - width
  const half = height / 2
  const points = [
    { x: base, y: y - half },
    { x: tipX, y },
    { x: base, y: y + half },
  ]

  const corners = points.map((vertex, index) => {
    const prev = points[(index + points.length - 1) % points.length]
    const next = points[(index + 1) % points.length]
    const prevDx = prev.x - vertex.x
    const prevDy = prev.y - vertex.y
    const nextDx = next.x - vertex.x
    const nextDy = next.y - vertex.y
    const prevLen = Math.hypot(prevDx, prevDy) || 1
    const nextLen = Math.hypot(nextDx, nextDy) || 1
    const prevUnit = { x: prevDx / prevLen, y: prevDy / prevLen }
    const nextUnit = { x: nextDx / nextLen, y: nextDy / nextLen }
    const dot = Math.max(-1, Math.min(1, prevUnit.x * nextUnit.x + prevUnit.y * nextUnit.y))
    const angle = Math.acos(dot)
    const maxRadius = Math.min(prevLen, nextLen) * 0.42 * Math.tan(angle / 2)
    const cornerRadius = Math.min(radius, maxRadius)
    const tangent = cornerRadius / Math.tan(angle / 2)
    return {
      radius: cornerRadius,
      start: {
        x: vertex.x + prevUnit.x * tangent,
        y: vertex.y + prevUnit.y * tangent,
      },
      end: {
        x: vertex.x + nextUnit.x * tangent,
        y: vertex.y + nextUnit.y * tangent,
      },
    }
  })

  const [rearTop, tip, rearBot] = corners
  const arc = (corner: (typeof corners)[number]) =>
    `A ${corner.radius} ${corner.radius} 0 0 1 ${corner.end.x} ${corner.end.y}`

  return [
    `M ${rearTop.end.x} ${rearTop.end.y}`,
    `L ${tip.start.x} ${tip.start.y}`,
    arc(tip),
    `L ${rearBot.start.x} ${rearBot.start.y}`,
    arc(rearBot),
    `L ${rearTop.start.x} ${rearTop.start.y}`,
    arc(rearTop),
    'Z',
  ].join(' ')
}

function placeMergedLeftLeader(
  chain: HTMLElement,
  merge: SVGSVGElement,
  chainBox: DOMRect,
  scale: number,
  photo: Element | null,
  main: Element | null,
) {
  const startFrame = chain.querySelector('.ux-chain-start-frame')
  const leftThumb = chain.querySelector('.ux-thumb-left')
  const path = merge.querySelector('.ux-leader-merge-path')
  const arrow = merge.querySelector('.ux-leader-merge-arrow')
  if (
    !(startFrame instanceof HTMLElement) ||
    !(leftThumb instanceof HTMLElement) ||
    !(path instanceof SVGPathElement) ||
    !(arrow instanceof SVGPathElement)
  ) {
    return
  }

  const startBox = startFrame.getBoundingClientRect()
  const leftBox = leftThumb.getBoundingClientRect()
  const upperY = (startBox.top + startBox.bottom) / 2
  const lowerY = (leftBox.top + leftBox.bottom) / 2
  const junctionY = (upperY + lowerY) / 2
  const faceIcon = chain.querySelector('.ux-merge-icon-face')
  const micIcon = chain.querySelector('.ux-merge-icon-mic')
  const agentIcon = chain.querySelector('.ux-merge-icon-agent')
  const agentCaption = chain.querySelector('.ux-merge-agent-caption')
  const iconGap = 7 * scale
  if (faceIcon instanceof HTMLElement) {
    const faceBox = faceIcon.getBoundingClientRect()
    faceIcon.style.left = `${(startBox.right + iconGap - chainBox.left) / scale}px`
    faceIcon.style.top = `${(upperY - faceBox.height / 2 - chainBox.top) / scale}px`
  }
  if (micIcon instanceof HTMLElement) {
    const micBox = micIcon.getBoundingClientRect()
    const faceBox = faceIcon instanceof HTMLElement ? faceIcon.getBoundingClientRect() : null
    const micLeft = faceBox
      ? (faceBox.left + faceBox.right) / 2 - micBox.width / 2
      : leftBox.right + iconGap
    micIcon.style.left = `${(micLeft - chainBox.left) / scale}px`
    micIcon.style.top = `${(lowerY - micBox.height / 2 - chainBox.top) / scale}px`
  }
  const faceRight = faceIcon instanceof HTMLElement ? faceIcon.getBoundingClientRect().right : startBox.right
  const micRight = micIcon instanceof HTMLElement ? micIcon.getBoundingClientRect().right : leftBox.right
  let end = chainBox.right
  if (photo instanceof HTMLImageElement) {
    const photoBox = photo.getBoundingClientRect()
    const yFrac = photoBox.height > 0 ? (junctionY - photoBox.top) / photoBox.height : 0
    const edge = artworkEdgeAt(photo, yFrac, 'left')
    end = edge === null ? photoBox.left : photoBox.left + edge * photoBox.width
  } else if (main instanceof HTMLElement) {
    end = main.getBoundingClientRect().left
  }

  const localX = (pageX: number) => (pageX - chainBox.left) / scale
  const localY = (pageY: number) => (pageY - chainBox.top) / scale
  // A 1px hairline stays dark only when its center sits on a half device pixel.
  const snapPage = (page: number) => {
    const dpr = window.devicePixelRatio || 1
    return (Math.round(page * dpr - 0.5) + 0.5) / dpr
  }
  const snapX = (pageX: number) => localX(snapPage(pageX))
  const snapY = (pageY: number) => localY(snapPage(pageY))
  const xTop = snapX(faceRight + iconGap)
  const xBot = snapX(micRight + iconGap)
  const yTop = snapY(upperY)
  const yBot = snapY(lowerY)
  const yMid = snapY(junctionY)
  const tip = snapX(end)
  const radius = 8
  const join = 8
  // Keep the rounded outline readable after the chain is scaled down on narrow screens.
  // Radius stays well below the arrow size so the tip and rear corners round without turning into a blob.
  const lineStart = Math.max(xTop, xBot)
  const agentWidth =
    agentIcon instanceof HTMLElement ? agentIcon.getBoundingClientRect().width / scale : 22.72
  const minSpine = lineStart + radius + 1
  const corridor = Math.max(0, tip - minSpine - join)
  let flowGap = 6
  let arrowW = Math.max(9.2, 12 / scale)
  let arrowH = Math.max(8.4, 11 / scale)
  let arrowRadius = Math.max(1.55, 1.85 / scale)
  const flowWidth = () => flowGap + arrowW + flowGap + agentWidth + flowGap + arrowW
  if (flowWidth() > corridor) flowGap = 3
  const minArrowW = 8 / scale
  while (flowWidth() > corridor && arrowW > minArrowW) {
    arrowW = Math.max(minArrowW, arrowW - 0.5 / scale)
    arrowH = arrowW * (11 / 12)
    arrowRadius = Math.max(1.2 / scale, arrowW * 0.16)
  }
  if (flowWidth() > corridor) flowGap = 2
  const afterJoin = flowWidth()
  const maxSpine = tip - join - afterJoin
  let spineTarget = Math.min(Math.max(minSpine, lineStart + 30), Math.max(minSpine, maxSpine))
  const captionGap = 5 / scale

  const placeAgent = (target: number) => {
    const spine = snapX(chainBox.left + target * scale)
    const joinEnd = spine + join
    const arrow1Tip = joinEnd + flowGap + arrowW
    const agentLeft = arrow1Tip + flowGap
    const agentRight = agentLeft + agentWidth
    const arrow2Base = agentRight + flowGap
    if (agentIcon instanceof HTMLElement) {
      const agentBox = agentIcon.getBoundingClientRect()
      agentIcon.style.left = `${agentLeft}px`
      agentIcon.style.top = `${(junctionY - agentBox.height / 2 - chainBox.top) / scale}px`
      if (agentCaption instanceof HTMLElement) {
        const placed = agentIcon.getBoundingClientRect()
        agentCaption.style.left = `${agentLeft + agentWidth / 2}px`
        agentCaption.style.top = `${(placed.bottom - chainBox.top) / scale + captionGap}px`
      }
    }
    return { spine, joinEnd, arrow1Tip, agentLeft, arrow2Base }
  }

  if (agentCaption instanceof HTMLElement) {
    agentCaption.classList.remove('is-wrapped')
    agentCaption.style.width = ''
    agentCaption.style.fontSize = ''
  }
  let flow = placeAgent(spineTarget)
  if (agentCaption instanceof HTMLElement && photo instanceof HTMLImageElement) {
    const artLeftAtCaption = () => {
      const captionBox = agentCaption.getBoundingClientRect()
      const photoBox = photo.getBoundingClientRect()
      let artLeft = photoBox.right
      const steps = 10
      for (let i = 0; i <= steps; i += 1) {
        const y = captionBox.top + (captionBox.height * i) / steps
        const yFrac = (y - photoBox.top) / photoBox.height
        const edge = artworkEdgeAt(photo, yFrac, 'left')
        const left = edge === null ? photoBox.left : photoBox.left + edge * photoBox.width
        artLeft = Math.min(artLeft, left)
      }
      return artLeft
    }
    const corridor = () => {
      const leftLimit = chainBox.left + flow.spine * scale + 4
      const rightLimit = artLeftAtCaption() - 4
      return { leftLimit, rightLimit, width: Math.max(0, rightLimit - leftLimit) }
    }
    const placeCaption = () => {
      const captionBox = agentCaption.getBoundingClientRect()
      const { leftLimit, rightLimit } = corridor()
      const iconCenter = chainBox.left + (flow.agentLeft + agentWidth / 2) * scale
      const half = captionBox.width / 2
      let center = iconCenter
      if (center - half < leftLimit) center = leftLimit + half
      if (center + half > rightLimit) center = rightLimit - half
      if (captionBox.width > rightLimit - leftLimit) center = (leftLimit + rightLimit) / 2
      agentCaption.style.left = `${(center - chainBox.left) / scale}px`
    }
    const fitsCorridor = () => agentCaption.getBoundingClientRect().width <= corridor().width + 0.5

    if (!fitsCorridor()) {
      agentCaption.classList.add('is-wrapped')
      const captionStyle = getComputedStyle(agentCaption)
      const probe = document.createElement('span')
      probe.textContent = 'processing'
      probe.style.cssText = `position:absolute;visibility:hidden;white-space:nowrap;font-family:${captionStyle.fontFamily};font-weight:${captionStyle.fontWeight};letter-spacing:${captionStyle.letterSpacing}`
      document.body.appendChild(probe)
      let wrapFont = 12
      let available = Math.max(24, corridor().width)
      while (wrapFont > 6.5) {
        probe.style.fontSize = `${wrapFont}px`
        available = Math.max(24, corridor().width)
        if (probe.getBoundingClientRect().width <= available) break
        wrapFont -= 0.5
      }
      probe.remove()
      const applyWrap = () => {
        available = Math.max(24, corridor().width)
        agentCaption.style.fontSize = `${wrapFont / scale}px`
        agentCaption.style.width = `${available / scale}px`
      }
      applyWrap()
      flow = placeAgent(spineTarget)
      applyWrap()
    }
    placeCaption()
  }

  const { spine, joinEnd, arrow1Tip, arrow2Base } = flow

  merge.setAttribute('viewBox', `0 0 ${chain.offsetWidth} ${chain.offsetHeight}`)
  path.setAttribute(
    'd',
    [
      `M ${xTop} ${yTop}`,
      `H ${spine - radius}`,
      `Q ${spine} ${yTop} ${spine} ${yTop + radius}`,
      `V ${yMid - join}`,
      `Q ${spine} ${yMid} ${spine + join} ${yMid}`,
      `M ${xBot} ${yBot}`,
      `H ${spine - radius}`,
      `Q ${spine} ${yBot} ${spine} ${yBot - radius}`,
      `V ${yMid + join}`,
      `Q ${spine} ${yMid} ${spine + join} ${yMid}`,
      `M ${joinEnd} ${yMid}`,
      `H ${Math.max(joinEnd, arrow1Tip - arrowW)}`,
      `M ${arrow2Base} ${yMid}`,
      `H ${Math.max(arrow2Base, tip - arrowW)}`,
    ].join(' '),
  )
  arrow.setAttribute(
    'd',
    [
      roundedArrowHead(arrow1Tip, yMid, arrowW, arrowH, arrowRadius),
      roundedArrowHead(tip, yMid, arrowW, arrowH, arrowRadius),
    ].join(' '),
  )
}

function FaceScanIcon() {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M10 22 V12 H20" />
        <path d="M44 12 H54 V22" />
        <path d="M54 42 V52 H44" />
        <path d="M20 52 H10 V42" />
        <circle cx="32" cy="30" r="11.5" />
        <path d="M21.5 46.5c3.4-5.2 17.6-5.2 21 0" />
      </g>
    </svg>
  )
}

function AgentIcon() {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M32 7.5 V14" />
        <circle cx="32" cy="6" r="2.3" />
        <rect x="13" y="16" width="38" height="27" rx="8" />
        <circle cx="24.5" cy="29.5" r="1.7" />
        <circle cx="39.5" cy="29.5" r="1.7" />
        <path d="M18 52 C23 46 41 46 46 52" />
      </g>
    </svg>
  )
}

function MicLogoIcon() {
  return (
    <svg viewBox="3524 2086 112 236" aria-hidden="true">
      <g fill="none" stroke="#3a3a3a" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3551" y="2096" width="56" height="122" rx="28" />
        <path d="M 3534 2168 L 3534 2224 A 45 42 0 0 0 3624 2224 L 3624 2168" />
        <line x1="3579" y1="2266" x2="3579" y2="2312" />
        <line x1="3558" y1="2312" x2="3600" y2="2312" />
      </g>
    </svg>
  )
}

function ArmThumb() {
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
    <span className="ux-thumb ux-thumb-arm" ref={frameRef}>
      <video
        ref={videoRef}
        src={near ? armSrc : undefined}
        muted
        loop
        autoPlay
        playsInline
        controls={false}
        controlsList="nodownload nofullscreen noremoteplayback"
        disablePictureInPicture
        disableRemotePlayback
        tabIndex={-1}
        preload={near ? 'auto' : 'none'}
        width={2432}
        height={1504}
        aria-hidden="true"
      />
    </span>
  )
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
        controls={false}
        controlsList="nodownload nofullscreen noremoteplayback"
        disablePictureInPicture
        disableRemotePlayback
        tabIndex={-1}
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
  const [chosen, setChosen] = useState<number | null>(null)
  const [faceCloseup, setFaceCloseup] = useState(false)
  const [facePulse, setFacePulse] = useState(false)
  const [faceSwitchRipple, setFaceSwitchRipple] = useState(false)
  const pulseTimer = useRef(0)
  const switchTimer = useRef(0)
  const faceRippleTimer = useRef(0)
  const switchPending = useRef(false)
  const faceCloseupRef = useRef(false)
  const placeholder = option !== 1

  const switchFace = () => {
    if (switchPending.current) return
    switchPending.current = true
    if (!faceCloseupRef.current) {
      window.clearTimeout(pulseTimer.current)
      setFacePulse(false)
      window.requestAnimationFrame(() => setFacePulse(true))
      pulseTimer.current = window.setTimeout(() => setFacePulse(false), 420)
    }
    window.clearTimeout(switchTimer.current)
    switchTimer.current = window.setTimeout(() => {
      const next = !faceCloseupRef.current
      faceCloseupRef.current = next
      setFaceCloseup(next)
      window.clearTimeout(faceRippleTimer.current)
      if (next) {
        setFaceSwitchRipple(true)
        faceRippleTimer.current = window.setTimeout(() => setFaceSwitchRipple(false), 3400)
      } else {
        setFaceSwitchRipple(false)
      }
      switchPending.current = false
    }, 180)
  }

  useEffect(() => () => {
    window.clearTimeout(pulseTimer.current)
    window.clearTimeout(switchTimer.current)
    window.clearTimeout(faceRippleTimer.current)
  }, [])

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
    const markPhoto = () => {
      if (!(photo instanceof HTMLImageElement)) return
      photo.classList.toggle('is-pending', !imageReady(photo))
    }
    const onPhotoReady = () => {
      markPhoto()
      fit()
    }
    markPhoto()
    photo?.addEventListener('load', onPhotoReady)
    if (photo instanceof HTMLImageElement && !imageReady(photo)) {
      void photo.decode().then(onPhotoReady).catch(() => {})
    }
    const torso = chain.querySelector('.ux-thumb-left img')
    torso?.addEventListener('load', fit)
    const onTransitionEnd = () => placeLeaders(chain)
    chain.addEventListener('transitionend', onTransitionEnd)

    let frame = 0
    const started = performance.now()
    const follow = (now: number) => {
      placeLeaders(chain)
      const waitingForPhoto = photo instanceof HTMLImageElement && !imageReady(photo)
      if (now - started < 520 || (waitingForPhoto && now - started < 8000)) {
        frame = requestAnimationFrame(follow)
      }
    }
    frame = requestAnimationFrame(follow)

    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      window.removeEventListener('resize', fit)
      photo?.removeEventListener('load', onPhotoReady)
      torso?.removeEventListener('load', fit)
      chain.removeEventListener('transitionend', onTransitionEnd)
      panel.style.height = ''
    }
  }, [active, chosen, faceCloseup])

  const rightClass = (index: number) => {
    if (chosen === null) return 'ux-thumb-choice'
    return chosen === index ? 'ux-thumb-choice is-on' : 'ux-thumb-choice is-dim'
  }

  return (
    <div
      className="ux-chain"
      data-chain={option}
      ref={ref}
    >
      <div className="ux-chain-robot is-idle">
        {placeholder ? (
          <>
            <div className="ux-left-choice">
              <span className="ux-left-frame ux-chain-start-frame ux-side-placeholder" aria-hidden="true" />
            </div>
            <div className="ux-left-choice">
              <span className="ux-left-frame ux-thumb-left ux-side-placeholder" aria-hidden="true" />
            </div>
          </>
        ) : (
          <>
            <div className="ux-left-choice">
              <span className="ux-left-frame ux-chain-start-frame">
                <img
                  className={faceCloseup ? 'ux-chain-start is-closeup' : 'ux-chain-start'}
                  src={faceCloseup ? faceCloseupSrc : robotSrc}
                  alt=""
                  width={faceCloseup ? 2851 : 5754}
                  height={faceCloseup ? 3339 : 4646}
                />
                <button
                  type="button"
                  className={`${faceCloseup ? 'ux-hotspot ux-hotspot-face' : 'ux-hotspot ux-hotspot-robot'}${!faceCloseup && facePulse ? ' is-pressed' : ''}`}
                  aria-pressed={faceCloseup}
                  aria-label={faceCloseup ? 'Show the original photo' : 'Show the face close-up'}
                  onClick={switchFace}
                />
                {faceCloseup && faceSwitchRipple ? (
                  <span className="ux-face-switch-ripple" aria-hidden="true" />
                ) : null}
              </span>
              <span className="ux-thumb-caption ux-left-caption">{FACE_CAPTION}</span>
            </div>
            <div className="ux-left-choice">
              <span className="ux-left-frame ux-thumb-left">
                <img className="ux-thumb-left-waves" src={soundFieldSrc} alt="Nomo sound field" width={5156} height={2970} loading="lazy" />
              </span>
              <span className="ux-thumb-caption ux-left-caption">{MIC_CAPTION}</span>
            </div>
          </>
        )}
      </div>
      <span className="ux-leader ux-leader-link-slot" aria-hidden="true" />
      {option === 1 ? (
        <>
          <span className="ux-merge-icon ux-merge-icon-face" aria-hidden="true">
            <FaceScanIcon />
          </span>
          <span className="ux-merge-icon ux-merge-icon-mic" aria-hidden="true">
            <MicLogoIcon />
          </span>
          <span className="ux-merge-icon ux-merge-icon-agent" aria-hidden="true">
            <AgentIcon />
          </span>
          <span className="ux-merge-agent-caption">{AGENT_CAPTION}</span>
          <svg className="ux-leader-merge" aria-hidden="true">
            <path className="ux-leader-merge-path" />
            <path className="ux-leader-merge-arrow" />
          </svg>
        </>
      ) : (
        <span className="ux-leader ux-leader-link" aria-hidden="true" />
      )}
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
      {option === 1 ? (
        <>
          <img className="ux-face-preload" src={faceCloseupSrc} alt="" width={2851} height={3339} />
          <img className="ux-face-preload" src={soundFieldSrc} alt="" width={5156} height={2970} />
        </>
      ) : null}
      <div className={chosen === null ? 'ux-chain-side' : 'ux-chain-side has-choice'}>
        {placeholder
          ? THUMB_CAPTIONS.map((caption, index) => (
              <button
                key={caption}
                type="button"
                className={rightClass(index)}
                aria-pressed={chosen === index}
                onClick={() => setChosen(index)}
              >
                <span className="ux-thumb ux-side-placeholder" />
              </button>
            ))
          : THUMB_CAPTIONS.map((caption, index) => (
              <button
                key={caption}
                type="button"
                className={index === 1 ? `${rightClass(index)} ux-expression-choice` : rightClass(index)}
                aria-pressed={chosen === index}
                onClick={() => setChosen(index)}
              >
                {index === 0 ? (
                  <span className="ux-thumb ux-thumb-fade">
                    <img src={assembleEndSrc} alt="" width={3840} height={2160} loading="lazy" />
                    <img className="ux-thumb-lights" src={lightsSrc} alt="" width={3840} height={2160} loading="lazy" />
                  </span>
                ) : index === 1 ? (
                  <ExpressionThumb />
                ) : (
                  <ArmThumb />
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
      {option === 1 ? null : <span className="ux-leader ux-leader-left-reach" aria-hidden="true" />}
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
  const reduceMotion = useReducedMotion()
  const [selected, setSelected] = useState<(typeof OPTIONS)[number]>(1)
  const [shown, setShown] = useState<(typeof OPTIONS)[number]>(1)
  const [phase, setPhase] = useState<'idle' | 'out' | 'in'>('idle')
  const switchTimer = useRef(0)
  const settleTimer = useRef(0)
  const before = OPTIONS.filter((option) => option < selected)
  const after = OPTIONS.filter((option) => option > selected)

  const selectOption = (option: (typeof OPTIONS)[number]) => {
    if (option === selected) return
    window.clearTimeout(switchTimer.current)
    window.clearTimeout(settleTimer.current)
    setSelected(option)
    if (reduceMotion) {
      setShown(option)
      setPhase('idle')
      return
    }
    setPhase('out')
    switchTimer.current = window.setTimeout(() => {
      setShown(option)
      setPhase('in')
      settleTimer.current = window.setTimeout(() => setPhase('idle'), 280)
    }, 180)
  }

  useEffect(() => () => {
    window.clearTimeout(switchTimer.current)
    window.clearTimeout(settleTimer.current)
  }, [])

  return (
    <section className="ux-split" aria-labelledby="ux-split-title">
      <h2 id="ux-split-title">Human-Computer Interaction UX Breakdown</h2>
      <div className="ux-split-options" role="tablist" aria-label="Human-Computer Interaction UX Breakdown">
        <div className="ux-split-side left">
          {before.map((option) => (
            <OptionButton key={option} option={option} selected={false} onSelect={selectOption} />
          ))}
        </div>
        <div className="ux-split-center">
          <OptionButton option={selected} selected onSelect={selectOption} />
        </div>
        <div className="ux-split-side right">
          {after.map((option) => (
            <OptionButton key={option} option={option} selected={false} onSelect={selectOption} />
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
          <div
            key={option}
            hidden={shown !== option}
            className={
              shown !== option
                ? 'ux-split-stage'
                : phase === 'out'
                  ? 'ux-split-stage is-out'
                  : phase === 'in'
                    ? 'ux-split-stage is-in'
                    : 'ux-split-stage'
            }
          >
            <UxChain option={option} active={shown === option} />
          </div>
        ))}
      </div>
    </section>
  )
}
