import type { ReactNode } from 'react'
import { ChevronDown } from 'lucide-react'

type SectionHeadingProps = {
  eyebrow: string
  title: ReactNode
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
  description,
  indicator,
  layout = 'split',
  tone = 'default',
  className = '',
  descriptionClassName = '',
}: SectionHeadingProps) {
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
        <h2>{title}</h2>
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
