import type { ReactNode } from 'react'
import { ArrowDown, ArrowUpRight } from 'lucide-react'

type HeroImage = {
  src: string
  alt: string
}

type HeroAction = {
  label: string
  href: string
}

type LaunchHeroProps = {
  eyebrow: string
  titleId?: string
  title: ReactNode
  description: string
  primaryAction: HeroAction
  secondaryAction: HeroAction
  notes: string[]
  mainImage: HeroImage
  secondaryImage: HeroImage
  sticker: {
    label: string
    title: string
    detail: string
  }
  caption: string
  scrollLink: HeroAction
  outlineNumber: string
}

export function LaunchHero({
  eyebrow,
  titleId = 'launch-hero-title',
  title,
  description,
  primaryAction,
  secondaryAction,
  notes,
  mainImage,
  secondaryImage,
  sticker,
  caption,
  scrollLink,
  outlineNumber,
}: LaunchHeroProps) {
  return (
    <section className="hero" aria-labelledby={titleId}>
      <div className="hero-grid" aria-hidden="true" />
      <span className="hero-outline" aria-hidden="true">
        {outlineNumber}
      </span>
      <div className="hero-inner container">
        <div className="hero-copy">
          <span className="eyebrow">
            <i /> {eyebrow}
          </span>
          <h1 id={titleId}>{title}</h1>
          <p>{description}</p>
          <div className="hero-buttons">
            <a className="button button-orange" href={primaryAction.href}>
              {primaryAction.label} <ArrowUpRight size={20} />
            </a>
            <a href={secondaryAction.href} className="link-arrow">
              {secondaryAction.label} <ArrowDown size={16} />
            </a>
          </div>
          <div className="hero-bottom-note">
            {notes.map((note, index) => (
              <span className="contents" key={`${note}-${index}`}>
                {index > 0 && <b aria-hidden="true" />}
                {note}
              </span>
            ))}
          </div>
        </div>
        <div className="hero-visual">
          <div className="hero-halo" />
          <div className="hero-photo hero-photo-main">
            <img src={mainImage.src} alt={mainImage.alt} />
          </div>
          <div className="hero-photo hero-photo-secondary">
            <img src={secondaryImage.src} alt={secondaryImage.alt} />
          </div>
          <div className="hero-sticker">
            <span>{sticker.label}</span>
            <b>{sticker.title}</b>
            <small>{sticker.detail}</small>
          </div>
          <span className="hero-caption">{caption}</span>
        </div>
      </div>
      <a href={scrollLink.href} className="hero-scroll">
        {scrollLink.label} <ArrowDown size={17} />
      </a>
    </section>
  )
}
