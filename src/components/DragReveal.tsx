import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { IMAGE_PLACEHOLDER, useNearElement, useQueuedSrc } from '../useNear.tsx'

type DragRevealProps = {
  src: string
  alt: string
  coverSrc?: string
}

export function DragReveal({ src, alt, coverSrc }: DragRevealProps) {
  const frameRef = useRef<HTMLDivElement>(null)
  const valueRef = useRef(68.0)
  const grabOffsetRef = useRef(0)
  const draggingRef = useRef(false)
  const [value, setValue] = useState(68.0)
  const photosReady = useNearElement(frameRef, '240px 0px')
  const photoRef = useRef<HTMLImageElement>(null)
  const coverRef = useRef<HTMLImageElement>(null)
  const queuedSrc = useQueuedSrc(photoRef, src, photosReady)
  const queuedCoverSrc = useQueuedSrc(coverRef, coverSrc, photosReady && Boolean(coverSrc))

  const commit = (next: number) => {
    const clamped = Math.min(100, Math.max(0, next))
    valueRef.current = clamped
    setValue(clamped)
  }

  const percentFromClientX = (clientX: number) => {
    const frame = frameRef.current
    if (!frame) return valueRef.current
    const rect = frame.getBoundingClientRect()
    if (rect.width <= 0) return valueRef.current
    if (clientX >= rect.right - 24) return 100
    if (clientX <= rect.left + 24) return 0
    const x = clientX - grabOffsetRef.current - rect.left
    return (x / rect.width) * 100
  }

  const onPointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    const frame = frameRef.current
    if (!frame) return
    const rect = frame.getBoundingClientRect()
    const splitX = rect.left + (valueRef.current / 100) * rect.width
    grabOffsetRef.current = event.clientX - splitX
    draggingRef.current = true
    event.currentTarget.setPointerCapture(event.pointerId)
    event.preventDefault()
  }

  const onPointerMove = (event: PointerEvent<HTMLButtonElement>) => {
    if (!draggingRef.current) return
    commit(percentFromClientX(event.clientX))
  }

  const endDrag = (event: PointerEvent<HTMLButtonElement>) => {
    draggingRef.current = false
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
  }

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const step = event.shiftKey ? 10 : 2
    if (event.key === 'ArrowRight' || event.key === 'ArrowUp') {
      event.preventDefault()
      commit(valueRef.current + step)
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') {
      event.preventDefault()
      commit(valueRef.current - step)
    } else if (event.key === 'Home') {
      event.preventDefault()
      commit(0)
    } else if (event.key === 'End') {
      event.preventDefault()
      commit(100)
    }
  }

  return (
    <div className="reveal" ref={frameRef}>
      <img ref={photoRef} className="reveal-photo" src={queuedSrc ?? IMAGE_PLACEHOLDER} alt={alt} width={4087} height={2304} decoding="async" />
      <div
        className="reveal-cover"
        style={{ clipPath: `inset(0 ${100 - value}% 0 0)` }}
        aria-hidden="true"
      >
        {coverSrc ? (
          <img ref={coverRef} className="reveal-photo" src={queuedCoverSrc ?? IMAGE_PLACEHOLDER} alt="" width={4087} height={2304} decoding="async" />
        ) : (
          <div className="reveal-placeholder" />
        )}
      </div>
      <div className="reveal-line" style={{ left: `${value}%` }} />
      <button
        type="button"
        className="reveal-handle"
        style={{ left: `clamp(22px, ${value}%, calc(100% - 22px))` }}
        role="slider"
        aria-label="Drag to reveal comparison"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(value)}
        aria-valuetext={`${Math.round(value)} percent revealed`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onKeyDown={onKeyDown}
      >
        <svg
          className="reveal-arrow"
          viewBox="0 0 17 8"
          aria-hidden="true"
        >
          <path d="M0 4 L5 0 V3 H12 V0 L17 4 L12 8 V5 H5 V8 Z" />
        </svg>
      </button>
    </div>
  )
}
