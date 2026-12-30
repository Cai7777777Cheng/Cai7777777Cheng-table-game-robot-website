import { useRef } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { DeferredImg } from '../useNear.tsx'

const gymSrc = `${import.meta.env.BASE_URL}nomo-gym-25d.jpg`
const photo65Src = `${import.meta.env.BASE_URL}stat-65-bastard-v1.jpg`
const photo75Src = `${import.meta.env.BASE_URL}stat-75-vending-v5.jpg`
const photo64Src = `${import.meta.env.BASE_URL}stat-64-phone-v3.jpg`

const ease = [0.22, 1, 0.36, 1] as const

function StoryPhoto({
  src,
  alt,
  width,
  height,
}: {
  src: string
  alt: string
  width: number
  height: number
}) {
  const tries = useRef(0)
  return (
    <DeferredImg
      src={src}
      alt={alt}
      width={width}
      height={height}
      onError={(event) => {
        const img = event.currentTarget
        if (tries.current >= 2) return
        tries.current += 1
        img.src = `${src}${src.includes('?') ? '&' : '?'}try=${tries.current}`
      }}
    />
  )
}

export function ProjectStory() {
  const reduce = useReducedMotion()
  const rise = (delay = 0) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0, y: 18 },
          whileInView: { opacity: 1, y: 0 },
          viewport: { once: true, margin: '-10% 0px' },
          transition: { duration: 0.8, delay, ease },
        }

  return (
    <>
      <section className="project-intro" aria-label="Project">
        <div className="inset">
          <motion.h2 {...rise()}>Nomo</motion.h2>
          <motion.p className="project-duration" {...rise(0.04)}>
            June 2026 – Present.
          </motion.p>
          <motion.div className="about-chips" {...rise(0.08)}>
            <span>Industrial Design</span>
            <span>Interaction Design</span>
          </motion.div>
          <motion.p className="project-lede" {...rise(0.12)}>
            Nomo is a tabletop companion robot to enhance board game social interaction and gameplay experience.
          </motion.p>
        </div>
      </section>

      <section className="gym-scene" aria-label="Card gym">
        <div className="gym-frame">
          <DeferredImg
            src={gymSrc}
            alt="A 2.5D card gym: two players sit face to face at a white table, with a playmat and vertical cards between them"
            width={2560}
            height={1440}
          />
        </div>
      </section>

      <section className="story-split" aria-label="Trend">
        <figure className="story-pane story-photo photo-65 scrim">
          <StoryPhoto
            src={photo65Src}
            alt="Two players at a card-shop table, with empty orange chairs in the foreground"
            width={2572}
            height={2858}
          />
          <p className="story-source">Source: Financial Models Lab, Board Game Cafe Financial Model</p>
          <div className="stat-photo-copy">
            <p className="stat-num">65%</p>
            <p className="stat-line stat-two">
              tabletop gym seats sit empty — even at peak hours.
            </p>
          </div>
        </figure>
        <div className="story-pane story-copy">
          <motion.p className="story-label" {...rise()}>
            Trend
          </motion.p>
          <motion.p className="story-body" {...rise(0.06)}>
            In China in 2026, a large number of seats in board game venues sit empty even at peak hours.
          </motion.p>
          <motion.p className="story-body" {...rise(0.08)}>
            This stands in sharp contrast to the industry's boom two to three years ago. Fewer and fewer newcomers are willing to try games that have a barrier to entry, and veteran players are walking away from titles with narrow, unappealing gameplay.
          </motion.p>
          <div className="story-keywords">
            <motion.p className="story-label" {...rise(0.1)}>
              Keyword
            </motion.p>
            <motion.div className="about-chips" {...rise(0.12)}>
              <span>Beginner-friendly</span>
            </motion.div>
          </div>
        </div>
      </section>

      <section className="story-split wide-right" aria-label="Challenge">
        <div className="story-pane story-copy">
          <motion.p className="story-label" {...rise()}>
            Challenge
          </motion.p>
          <motion.p className="story-body" {...rise(0.04)}>
            Circana’s March 2025 survey found that only a quarter of adults who bought Pokémon cards for themselves actually play the game; most collect, display, or resell them.
          </motion.p>
          <motion.p className="story-body" {...rise(0.05)}>
            The tabletop community has a social problem too. At Pokémon gyms, many people are unwilling to form a play group or team with strangers.
          </motion.p>
          <motion.p className="story-body" {...rise(0.08)}>
            Many players line up at the shop door to buy cards, but few actually sit down and play together.
          </motion.p>
          <div className="story-keywords">
            <motion.p className="story-label" {...rise(0.1)}>
              Keyword
            </motion.p>
            <motion.div className="about-chips" {...rise(0.12)}>
              <span>Social</span>
              <span>Ice-breaking</span>
            </motion.div>
          </div>
        </div>
        <figure className="story-pane story-photo scrim">
          <StoryPhoto
            src={photo75Src}
            alt="Pokémon TCG Official Gym in Shanghai: the storefront sign, a crowded shop, and people playing at tables."
            width={3240}
            height={3600}
          />
          <p className="story-source">Source: Circana, March 2025</p>
          <div className="stat-photo-copy">
            <p className="stat-num">75%</p>
            <p className="stat-line stat-two">
              of adult Pokémon card buyers collect — but they don't play because of social anxiety.
            </p>
          </div>
        </figure>
      </section>

      <section className="story-split" aria-label="Challenge">
        <figure className="story-pane story-photo photo-64 scrim">
          <StoryPhoto
            src={photo64Src}
            alt="Four friends playing UNO around a wooden table in a warm evening living room"
            width={2916}
            height={3240}
          />
          <p className="story-source">Source: Deloitte Digital Consumer Trends, 2024</p>
          <div className="stat-photo-copy">
            <p className="stat-num">74%</p>
            <p className="stat-line">of Gen Z think in-person experiences are more important than digital ones.</p>
          </div>
        </figure>
        <div className="story-pane story-copy">
          <motion.p className="story-label" {...rise()}>
            Challenge
          </motion.p>
          <motion.p className="story-body" {...rise(0.05)}>
            Online competitors have greater visual appeal. In the short term, they are a strong rival to offline products and can attract a large number of users.
          </motion.p>
          <motion.p className="story-body" {...rise(0.08)}>
            Because they lack a sense of companionship and atmosphere, mid-term churn in online products is also high.
          </motion.p>
          <div className="story-keywords">
            <motion.p className="story-label" {...rise(0.1)}>
              Keyword
            </motion.p>
            <motion.div className="about-chips" {...rise(0.12)}>
              <span>Visual appeal</span>
              <span>Companionship</span>
            </motion.div>
          </div>
        </div>
      </section>
    </>
  )
}
