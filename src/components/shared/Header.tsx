import { ArrowUpRight, Menu, X } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'

interface HeaderProps {
  cartCount: number
  onCartOpen: () => void
}

const navigation = [
  { label: 'Início', href: '/' },
  { label: 'Produtos', href: '/catalogo' },
  { label: 'Sobre o modelo', href: '/#medidas' },
  { label: 'Minha conta', href: '/minha-conta' },
]

export function Header({ cartCount, onCartOpen }: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <header className="border-border bg-background/95 sticky top-0 z-50 border-b backdrop-blur-sm">
      <nav
        aria-label="Navegação principal"
        className="mx-auto flex h-18 max-w-7xl items-center justify-between px-5 sm:px-8 lg:px-12"
      >
        <a
          href="/"
          className="shrink-0 text-lg font-black tracking-tight sm:text-xl"
          aria-label="Bryan Sports — início"
        >
          BRYAN <span className="text-primary">SPORTS</span>
        </a>

        <div className="hidden items-center gap-8 md:flex">
          {navigation.map((item) =>
            item.href.startsWith('/#') ? (
              <a
                key={item.href}
                href={item.href}
                className="text-muted-foreground hover:text-primary text-sm font-medium transition-colors"
              >
                {item.label}
              </a>
            ) : (
              <Link
                key={item.href}
                to={item.href}
                className="text-muted-foreground hover:text-primary text-sm font-medium transition-colors"
              >
                {item.label}
              </Link>
            ),
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onCartOpen}
            aria-label={`Abrir sacola${cartCount > 0 ? `, ${cartCount} ${cartCount === 1 ? 'item' : 'itens'}` : ''}`}
            title="Sacola de compras"
            className="border-border bg-card hover:border-primary hover:text-primary relative inline-flex size-10 items-center justify-center rounded-full border transition-colors"
          >
            <svg
              aria-hidden="true"
              xmlns="http://www.w3.org/2000/svg"
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M5 8h14l1 13H4L5 8Z" />
              <path d="M9 8V6a3 3 0 0 1 6 0v2" />
            </svg>
            {cartCount > 0 && (
              <span className="cart-count" aria-hidden="true">
                {cartCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-label={menuOpen ? 'Fechar menu' : 'Abrir menu'}
            aria-expanded={menuOpen}
            className="border-border bg-card hover:border-primary hover:text-primary inline-flex size-10 items-center justify-center rounded-full border transition-colors md:hidden"
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </nav>
      {menuOpen && (
        <nav
          id="mobile-navigation"
          aria-label="Menu móvel"
          className="border-border bg-background border-t px-5 py-3 sm:px-8 md:hidden"
        >
          <div className="mx-auto flex max-w-7xl flex-col">
            {navigation.map((item) =>
              item.href.startsWith('/#') ? (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className="text-muted-foreground hover:text-primary flex items-center justify-between py-3 text-sm font-medium transition-colors"
                >
                  {item.label}
                  <ArrowUpRight size={17} aria-hidden="true" />
                </a>
              ) : (
                <Link
                  key={item.href}
                  to={item.href}
                  onClick={() => setMenuOpen(false)}
                  className="text-muted-foreground hover:text-primary flex items-center justify-between py-3 text-sm font-medium transition-colors"
                >
                  {item.label}
                  <ArrowUpRight size={17} aria-hidden="true" />
                </Link>
              ),
            )}
          </div>
        </nav>
      )}
    </header>
  )
}
