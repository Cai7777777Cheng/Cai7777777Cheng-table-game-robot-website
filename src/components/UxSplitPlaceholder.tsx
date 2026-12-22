import { useLayoutEffect, useRef, useState } from 'react'

const OPTIONS = [1, 2, 3] as const

const OPTION_TITLES = {
  1: 'Shared Game Atmosphere',
  2: 'Beginner Guidance',
  3: 'Private Emotion Sharing',
} as const

const robotSrc = `${import.meta.env.BASE_URL}ux-chain-start-robot.jpg`
const middleRobotSrc = `${import.meta.env.BASE_URL}ux-chain-middle-robot-v1.png`

// Rightmost visible artwork in ux-chain-middle-robot-v1.png, at the vertical
// centers of the three gray blocks.
const CHAIN_ONE_ART_RIGHT = [0.894, 0.7023, 0.7128] as const

function placeChainOneLeaders(chain: HTMLElement) {
  if (chain.dataset.chain !== '1') return
  const photo = chain.querySelector('.ux-chain-photo')
  const leaders = chain.querySelectorAll('.ux-leader-reach')
  const thumbs = chain.querySelectorAll('.ux-thumb')
  if (!(photo instanceof HTMLElement) || leaders.length !== 3 || thumbs.length !== 3) return

  chain.style.position = 'relative'
  const chainBox = chain.getBoundingClientRect()
  const scale = chain.offsetWidth > 0 ? chainBox.width / chain.offsetWidth : 1
  const photoBox = photo.getBoundingClientRect()

  leaders.forEach((leader, index) => {
    if (!(leader instanceof HTMLElement)) return
    const thumb = thumbs[index].getBoundingClientRect()
    const start = photoBox.left + CHAIN_ONE_ART_RIGHT[index] * photoBox.width
    const end = thumb.left
    const centerY = (thumb.top + thumb.bottom) / 2
    leader.style.left = `${(start - chainBox.left) / scale}px`
    leader.style.width = `${Math.max(0, end - start) / scale}px`
    leader.style.top = `${(centerY - chainBox.top) / scale}px`
  })
}

function UxChain({ option, active }: { option: (typeof OPTIONS)[number]; active: boolean }) {
  const ref = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    if (!active) return
    const chain = ref.current
    const panel = chain?.closest('.ux-split-panel')
    if (!chain || !(panel instanceof HTMLElement)) return

    const fit = () => {
      const leftCard = document.querySelector('#cards .card.how-left')
      const rightCard = document.querySelector('#cards .card.how-locked')
      chain.style.transform = 'none'
      const chainBox = chain.getBoundingClientRect()
      const natural = chainBox.width
      if (!leftCard || !rightCard || natural <= 0) return
      const targetLeft = leftCard.getBoundingClientRect().left
      const targetRight = rightCard.getBoundingClientRect().right
      const scale = (targetRight - targetLeft) / natural
      const dx = targetLeft - chainBox.left
      chain.style.transform = `translateX(${dx}px) scale(${scale})`
      panel.style.height = `${chain.offsetHeight * scale}px`
      placeChainOneLeaders(chain)
    }

    fit()
    const observer = new ResizeObserver(fit)
    observer.observe(panel)
    window.addEventListener('resize', fit)
    const photo = chain.querySelector('.ux-chain-photo')
    photo?.addEventListener('load', fit)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', fit)
      photo?.removeEventListener('load', fit)
      panel.style.height = ''
    }
  }, [active])

  return (
    <div className="ux-chain" data-chain={option} ref={ref}>
      <div className="ux-chain-robot">
        <img className="ux-chain-start" src={robotSrc} alt="" />
      </div>
      <span className="ux-leader ux-leader-link" aria-hidden="true" />
      {option === 1 ? (
        <img
          className="ux-chain-photo"
          src={middleRobotSrc}
          alt=""
          width={3510}
          height={3889}
          loading="lazy"
        />
      ) : (
        <span className="ux-chain-main" aria-hidden="true" />
      )}
      <div className="ux-chain-side" aria-hidden="true">
        {option === 1 ? (
          <>
            <span className="ux-leader ux-leader-slot" />
            <span className="ux-thumb" />
            <span className="ux-leader ux-leader-slot" />
            <span className="ux-thumb" />
            <span className="ux-leader ux-leader-slot" />
            <span className="ux-thumb" />
            <span className="ux-leader ux-leader-reach" />
            <span className="ux-leader ux-leader-reach" />
            <span className="ux-leader ux-leader-reach" />
          </>
        ) : (
          <>
            <span className="ux-leader" />
            <span className="ux-thumb" />
            <span className="ux-leader" />
            <span className="ux-thumb" />
            <span className="ux-leader" />
            <span className="ux-thumb" />
          </>
        )}
      </div>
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
