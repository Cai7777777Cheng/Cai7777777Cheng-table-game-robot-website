import { useState } from 'react'

const OPTIONS = [1, 2, 3] as const

const OPTION_TITLES = {
  1: 'Shared Board-Game Atmosphere',
  2: 'Beginner Guidance',
  3: 'Private Emotion Sharing',
} as const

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
            <UxChain option={option} />
          </div>
        ))}
      </div>
    </section>
  )
}
