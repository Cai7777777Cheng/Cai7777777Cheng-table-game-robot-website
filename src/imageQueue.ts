type QueueJob = {
  el: HTMLImageElement
  src: string
  grant: (resolvedSrc: string) => void
  abort: () => void
  started: boolean
  done: boolean
  aborted: boolean
  controller?: AbortController
  objectUrl?: string
}

const waiting: QueueJob[] = []
const active = new Set<QueueJob>()
const idleWaiters = new Set<() => void>()
let scrollBound = false

function boxOf(el: HTMLImageElement) {
  const rect = el.getBoundingClientRect()
  if (rect.width >= 1 || rect.height >= 1) return rect
  return el.parentElement?.getBoundingClientRect() ?? rect
}

function isHidden(el: HTMLImageElement) {
  if (el.closest('[hidden]')) return true
  const style = getComputedStyle(el)
  if (style.display === 'none' || style.visibility === 'hidden') return true
  const rect = boxOf(el)
  return rect.width < 1 && rect.height < 1
}

function isInView(el: HTMLImageElement) {
  if (isHidden(el)) return false
  const rect = boxOf(el)
  const view = window.innerHeight || 1
  return rect.bottom > 0 && rect.top < view
}

function isFar(el: HTMLImageElement) {
  const rect = boxOf(el)
  const view = window.innerHeight || 1
  return rect.bottom < -view * 0.5 || rect.top > view * 1.5
}

function priority(el: HTMLImageElement) {
  if (isHidden(el)) return 1_000_000
  const rect = boxOf(el)
  const view = window.innerHeight || 1
  if (rect.bottom > 0 && rect.top < view) return Math.max(0, rect.top)
  if (rect.top >= view) return 10_000 + (rect.top - view)
  return 10_000 + -rect.bottom
}

function visibleImagesBusy() {
  return [...active].some((job) => isInView(job.el) && !job.done)
}

function notifyIdle() {
  if (visibleImagesBusy()) return
  idleWaiters.forEach((waiter) => waiter())
}

function finish(job: QueueJob) {
  if (job.done) return
  job.done = true
  active.delete(job)
  pump()
  notifyIdle()
}

function start(job: QueueJob) {
  job.started = true
  job.done = false
  job.aborted = false
  job.controller = new AbortController()
  active.add(job)
  fetch(job.src, { signal: job.controller.signal, credentials: 'same-origin' })
    .then(async (response) => {
      if (!response.ok) throw new Error(String(response.status))
      const blob = await response.blob()
      if (job.aborted) return
      job.objectUrl = URL.createObjectURL(blob)
      job.grant(job.objectUrl)
    })
    .catch(() => {
      if (job.aborted) return
      job.grant(job.src)
    })
    .finally(() => {
      if (!job.aborted) finish(job)
    })
}

function abortFarJobs() {
  for (const job of [...active]) {
    if (job.done || !isFar(job.el)) continue
    job.aborted = true
    job.controller?.abort()
    job.el.src = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw=='
    if (job.objectUrl) URL.revokeObjectURL(job.objectUrl)
    job.objectUrl = undefined
    job.started = false
    job.done = false
    active.delete(job)
    job.abort()
    waiting.push(job)
  }
}

function pump() {
  abortFarJobs()
  waiting.sort((a, b) => priority(a.el) - priority(b.el))

  let inViewActive = [...active].filter((job) => isInView(job.el)).length
  for (let i = 0; i < waiting.length && inViewActive < 1; ) {
    const job = waiting[i]
    if (!isInView(job.el)) {
      i += 1
      continue
    }
    waiting.splice(i, 1)
    start(job)
    inViewActive += 1
  }

  if (visibleImagesBusy()) return

  while (active.size < 1 && waiting.length) {
    const nextIndex = waiting.findIndex((job) => !isHidden(job.el) && priority(job.el) < 10_000)
    if (nextIndex < 0) break
    const [next] = waiting.splice(nextIndex, 1)
    start(next)
  }
  notifyIdle()
}

function bindScroll() {
  if (scrollBound || typeof window === 'undefined') return
  scrollBound = true
  const refresh = () => pump()
  window.addEventListener('scroll', refresh, { passive: true })
  window.addEventListener('resize', refresh)
}

export function requestImageSlot(
  el: HTMLImageElement,
  src: string,
  grant: (resolvedSrc: string) => void,
  abort: () => void,
) {
  bindScroll()
  const job: QueueJob = { el, src, grant, abort, started: false, done: false, aborted: false }
  waiting.push(job)
  pump()
  return () => {
    const index = waiting.indexOf(job)
    if (index >= 0) waiting.splice(index, 1)
    if (job.started && !job.done) {
      job.aborted = true
      job.controller?.abort()
      job.el.src = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw=='
      if (job.objectUrl) URL.revokeObjectURL(job.objectUrl)
      job.objectUrl = undefined
      finish(job)
    }
  }
}

export function whenVisibleImagesIdle(callback: () => void) {
  if (!visibleImagesBusy()) {
    callback()
    return () => {}
  }
  idleWaiters.add(callback)
  return () => {
    idleWaiters.delete(callback)
  }
}
