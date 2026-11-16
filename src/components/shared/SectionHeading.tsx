import type { ReactNode } from 'react'
import { ChevronDown } from 'lucide-react'

type SectionHeadingProps = {
  eyebrow: string
  title: ReactNode
  headingLevel?: 'h1' | 'h2'
  description?: string
  indicator?: string
  layout?: 'split' | 'stacked'
  tone?: 'default' | 'light'
  className?: string
  descriptionClassName?: string
}

export function SectionHeading({
  eyebrow,
  title,
  headingLevel = 'h2',
  description,
  indicator,
  layout = 'split',
  tone = 'default',
  className = '',
  descriptionClassName = '',
}: SectionHeadingProps) {
  const HeadingTag = headingLevel
  const classes = [
    layout === 'split' ? 'section-heading' : 'section-heading--stacked',
    className,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div className={classes}>
      <div>
        <span className={`section-index${tone === 'light' ? ' light' : ''}`}>
          <i /> {eyebrow}
        </span>
        <HeadingTag>{title}</HeadingTag>
        {layout === 'stacked' && description && (
          <p className={`section-heading-description ${descriptionClassName}`}>
            {description}
          </p>
        )}
      </div>
      {layout === 'split' && description && (
        <div className="section-side">
          <p>{description}</p>
          {indicator && (
            <span>
              {indicator} <ChevronDown size={16} />
            </span>
          )}
        </div>
      )}
    </div>
  )
}
