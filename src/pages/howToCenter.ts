/**
 * True-center crossing for the How-to card row (#cards).
 *
 * delta = (row.top + row.height / 2) - (viewportHeight / 2)
 * viewportHeight is visualViewport.height when present, else innerHeight,
 * so a mobile URL bar that changes the visible height moves the center.
 *
 * Fire once the first time delta crosses 0 (sign change, including a fast
 * scroll that skips the exact pixel). |delta| <= 1 is treated as at-center
 * when a previous sample was already off-center.
 *
 * The first sample never fires. If it lands at center (hash/jump), wait
 * until the row leaves center and later crosses back. If it starts
 * off-center (typical: still below), fire on the first later crossing.
 * Being two-thirds visible or intersecting is not enough.
 */

export const HOW_TO_CENTER_EPS = 1

export type HowToCenterState = {
  prev: number | null
  armed: boolean
  fired: boolean
}

export function initialHowToCenterState(): HowToCenterState {
  return { prev: null, armed: false, fired: false }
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
  if (state.fired) {
    return { state, justFired: false }
  }

  const atCenter = Math.abs(delta) <= centerEpsilon

  if (state.prev === null) {
    return {
      state: { prev: delta, armed: !atCenter, fired: false },
      justFired: false,
    }
  }

  let { armed } = state
  let justFired = false

  if (atCenter) {
    if (armed) justFired = true
  } else {
    const wasArmed = armed
    armed = true
    const prevSign = Math.sign(state.prev)
    const nextSign = Math.sign(delta)
    if (wasArmed && prevSign !== 0 && prevSign !== nextSign) justFired = true
  }

  return {
    state: { prev: delta, armed, fired: justFired },
    justFired,
  }
}
