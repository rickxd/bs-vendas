import { ChevronDown } from 'lucide-react'

export function SectionHero() {
  return (
    <div className="section-heading">
      <div>
        <span className="section-index">
          <i /> DROP 001 — A ESTREIA
        </span>
        <h2>
          DUAS PEÇAS.
          <br />
          <span>UMA IDENTIDADE.</span>
        </h2>
      </div>
      <div className="section-side">
        <p>
          Os primeiros modelos da nossa coleção exclusiva. Escolha o seu estilo
          e prepare-se para a abertura da pré-venda.
        </p>
        <span>
          01 — 02 <ChevronDown size={16} />
        </span>
      </div>
    </div>
  )
}
