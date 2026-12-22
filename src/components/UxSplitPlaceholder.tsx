import { useState } from 'react'

const OPTIONS = [1, 2, 3] as const

const STAGES = [
  { size: 'small', bar: '' },
  { size: 'small', bar: 'mid' },
  { size: 'large', bar: 'long' },
] as const

const robotSrc = `${import.meta.env.BASE_URL}ux-chain-start-robot.jpg`

function UxChain({ option }: { option: (typeof OPTIONS)[number] }) {
  return (
    <div className="ux-chain" data-chain={option}>
      <div className="ux-split-row">
        <div className="ux-split-mark">
          <img className="ux-chain-start" src={robotSrc} alt="" />
        </div>
        <span className="ux-leader" aria-hidden="true" />
        <span className="ux-bar" aria-hidden="true" />
      </div>
      {STAGES.map((stage) => (
        <div className="ux-split-row" key={stage.size + stage.bar}>
          <div className="ux-split-mark">
            <span className="ux-joint" aria-hidden="true" />
            <span className={stage.size === 'large' ? 'ux-diamond large' : 'ux-diamond small'} aria-hidden="true" />
          </div>
          <span className="ux-leader" aria-hidden="true" />
          <span className={stage.bar ? `ux-bar ${stage.bar}` : 'ux-bar'} aria-hidden="true" />
        </div>
      ))}
    </div>
  )
}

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
        {OPTIONS.map((option) => (
          <div key={option} hidden={selected !== option}>
            <UxChain option={option} />
          </div>
        ))}
      </div>
    </section>
  )
}
