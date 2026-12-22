import { useState } from 'react'

const OPTIONS = [1, 2, 3] as const

const ROWS = [
  { size: 'small', bar: '' },
  { size: 'small', bar: 'mid' },
  { size: 'small', bar: 'short' },
  { size: 'large', bar: 'long' },
] as const

export function UxSplitPlaceholder() {
  const [selected, setSelected] = useState<(typeof OPTIONS)[number]>(1)

  return (
    <section className="ux-split" aria-labelledby="ux-split-title">
      <h2 id="ux-split-title">Human-Computer Interaction UX Breakdown</h2>
      <div className="ux-split-options" role="tablist" aria-label="Human-Computer Interaction UX Breakdown">
        {OPTIONS.map((option) => {
          const on = selected === option
          return (
            <button
              key={option}
              type="button"
              role="tab"
              id={`ux-split-tab-${option}`}
              aria-selected={on}
              aria-controls="ux-split-panel"
              className={on ? 'ux-split-option on' : 'ux-split-option'}
              onClick={() => setSelected(option)}
            >
              {option}
            </button>
          )
        })}
      </div>
      <div
        className="ux-split-panel"
        id="ux-split-panel"
        role="tabpanel"
        aria-labelledby={`ux-split-tab-${selected}`}
      >
        {ROWS.map((row, index) => (
          <div className="ux-split-row" key={`${row.size}-${index}`}>
            <div className="ux-split-mark">
              {index > 0 ? <span className="ux-joint" aria-hidden="true" /> : null}
              <span className={row.size === 'large' ? 'ux-diamond large' : 'ux-diamond small'} aria-hidden="true" />
            </div>
            <span className="ux-leader" aria-hidden="true" />
            <span className={row.bar ? `ux-bar ${row.bar}` : 'ux-bar'} aria-hidden="true" />
          </div>
        ))}
      </div>
    </section>
  )
}
