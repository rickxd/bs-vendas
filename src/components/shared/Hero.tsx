import type { PropsWithChildren } from 'react'

interface HeroProps {
  id: string
  title: string
  subtitle: string
  image: string
  imageAlt: string
}

export function Hero({
  id,
  title,
  subtitle,
  image,
  imageAlt,
  children,
}: PropsWithChildren<HeroProps>) {
  return (
    <section
      id={id}
      className="mx-auto grid max-w-7xl items-center gap-10 px-5 py-16 sm:px-8 sm:py-20 md:grid-cols-2 lg:px-12 lg:py-24"
    >
      <div className="flex flex-col items-start">
        <span className="text-primary mb-4 text-sm font-bold tracking-widest uppercase">
          Bryan Sports
        </span>

        <h1 className="mb-5 text-4xl leading-tight font-black tracking-tight sm:text-5xl lg:text-6xl">
          {title}
        </h1>

        <p className="text-muted-foreground mb-8 max-w-lg text-base leading-relaxed sm:text-lg">
          {subtitle}
        </p>

        {children}
      </div>

      <div className="flex items-center justify-center">
        <img
          src={image}
          alt={imageAlt}
          className="h-auto max-h-[520px] w-full max-w-lg object-contain"
        />
      </div>
    </section>
  )
}
