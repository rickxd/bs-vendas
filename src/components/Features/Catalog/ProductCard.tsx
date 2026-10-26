interface ProductCardProps {
  name: string
  price: number
  image: string
  imageAlt: string
}

export function ProductCard({
  name,
  price,
  image,
  imageAlt,
}: ProductCardProps) {
  const formattedPrice = price.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  })

  return (
    <article className="border-border bg-card overflow-hidden rounded-2xl border transition-shadow hover:shadow-lg">
      <div className="bg-secondary flex aspect-[4/5] items-center justify-center p-5">
        <img
          src={image}
          alt={imageAlt}
          loading="lazy"
          className="h-full w-full object-contain"
        />
      </div>

      <div className="p-5">
        <h3 className="text-lg font-bold">{name}</h3>

        <p className="text-foreground mt-2 text-xl font-black">
          {formattedPrice}
        </p>

        <button
          type="button"
          disabled
          title="Funcionalidade ainda não disponível"
          className="bg-primary text-primary-foreground mt-5 flex w-full cursor-not-allowed items-center justify-center gap-2 rounded-full px-4 py-3 font-semibold opacity-80"
        >
          <span>Adicionar à sacola</span>
        </button>
      </div>
    </article>
  )
}
