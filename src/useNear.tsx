import { useEffect, useRef, useState, type ImgHTMLAttributes } from 'react'

export function useNearElement(
  ref: { current: HTMLElement | null },
  rootMargin: string,
) {
  const [near, setNear] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el || near) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return
        observer.disconnect()
        setNear(true)
      },
      { rootMargin },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [ref, near, rootMargin])
  return near
}

type DeferredImgProps = ImgHTMLAttributes<HTMLImageElement> & {
  src: string
  rootMargin?: string
}

export function DeferredImg({ src, rootMargin = '240px 0px', ...rest }: DeferredImgProps) {
  const ref = useRef<HTMLImageElement>(null)
  const near = useNearElement(ref, rootMargin)
  return <img ref={ref} src={near ? src : undefined} decoding="async" {...rest} />
}
