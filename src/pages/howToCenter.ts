/**
 * True-center crossing for the How-to card row (#cards).
 *
 * delta = (row.top + row.height / 2) - (viewportHeight / 2)
 * viewportHeight is visualViewport.height when present, else innerHeight.
 *
 * Fire each time delta crosses 0 (sign change, including a fast scroll that
 * skips the exact pixel), or |delta| <= 1 after a previous off-center sample.
 * Sitting at center does not keep firing. After a fire, disarm; the next
 * off-center sample re-arms so a later crossing fires again.
 *
 * The first sample never fires. If it lands at center (hash/jump), wait
 * until the row leaves center and later crosses back.
 * Being two-thirds visible or intersecting is not enough.
 */

export const HOW_TO_CENTER_EPS = 1

export type HowToCenterState = {
  prev: number | null
  armed: boolean
}

export function initialHowToCenterState(): HowToCenterState {
  return { prev: null, armed: false }
}

export function howToViewportHeight(win: {
  innerHeight: number
  visualViewport?: { height: number } | null
}): number {
  const visual = win.visualViewport?.height
  return typeof visual === 'number' && visual > 0 ? visual : win.innerHeight
}

export function howToCenterDelta(rowTop: number, rowHeight: number, viewportHeight: number): number {
  return rowTop + rowHeight / 2 - viewportHeight / 2
}

export function stepHowToCenter(
  state: HowToCenterState,
  delta: number,
  centerEpsilon = HOW_TO_CENTER_EPS,
): { state: HowToCenterState; justFired: boolean } {
  const atCenter = Math.abs(delta) <= centerEpsilon

  if (state.prev === null) {
    return {
      state: { prev: delta, armed: !atCenter },
      justFired: false,
    }
  }

  let { armed } = state
  let justFired = false

  if (atCenter) {
    if (armed) {
      justFired = true
      armed = false
    }
  } else {
    const wasArmed = armed
    const prevSign = Math.sign(state.prev)
    const nextSign = Math.sign(delta)
    if (wasArmed && prevSign !== 0 && prevSign !== nextSign) {
      justFired = true
      armed = false
    } else {
      armed = true
    }
  }

  return {
    state: { prev: delta, armed },
    justFired,
  }
}
