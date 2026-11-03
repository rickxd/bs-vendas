'use client'

import {
  ArrowUpRight,
  ChevronDown,
  Clock3,
  Ruler,
  ShieldCheck,
  Truck,
} from 'lucide-react'
import { useCallback, useState } from 'react'
import { FaWhatsapp } from 'react-icons/fa'
import model1 from '../assets/model1.jpeg'
import model2 from '../assets/model2.jpeg'
import { ProductCatalog } from './Features/Catalog/ProductCatalog'
import {
  ProductModal,
  type ProductModalProduct,
} from './Features/Catalog/ProductModal'
import { LaunchHero } from './shared/LaunchHero'
import { SectionHeading } from './shared/SectionHeading'
import { SizeTable } from './shared/SizeTable'

const products: ProductModalProduct[] = [
  {
    id: '1910',
    title: 'ALVINEGRO 1910',
    image: model1,
    prices: { pix: 80, creditCard: 90 },
    saleEnabled: true,
    description:
      'Tradição e atitude em cada detalhe. Uma leitura marcante do preto e branco na modelagem Elite.',
  },
  {
    id: 'listrada',
    title: 'ALVINEGRO LISTRADA',
    image: model2,
    prices: { pix: 80, creditCard: 90 },
    saleEnabled: false,
    description:
      'O contraste clássico das listras e a paixão que não se explica, feita para vestir a sua identidade.',
  },
]
const sizes = [
  ['P', '67', '54,5'],
  ['M', '71,5', '56,5'],
  ['G', '72,5', '59'],
  ['GG', '75,5', '61,5'],
  ['EXG', '79,5', '64,5'],
  ['EXGG', '84,5', '67,5'],
]

function Logo() {
  return (
    <a href="#inicio" className="brand" aria-label="Bryan Sports - início">
      <span className="brand-symbol">
        B<span>↗</span>
      </span>
      <span className="brand-name">
        <b>BRYAN</b>
        <strong>SPORTS</strong>
      </span>
    </a>
  )
}

interface HomeProps {
  onAddToCart: (product: ProductModalProduct, size: string) => void
}

export default function Home({ onAddToCart }: HomeProps) {
  const [product, setProduct] = useState<ProductModalProduct | null>(null)

  const openProduct = (item: ProductModalProduct) => setProduct(item)
  const closeProduct = useCallback(() => setProduct(null), [])

  return (
    <main id="inicio">
      <div className="announcement">
        <span className="orange-dot" /> NOVA COLEÇÃO NO RADAR{' '}
        <span className="slashed">/</span> PRÉ-VENDA EM BREVE{' '}
        <ArrowUpRight size={13} />
      </div>

      <LaunchHero
        eyebrow="PRIMEIRO DROP / BRYAN SPORTS"
        title={
          <>
            NÃO É SÓ
            <br />
            <em>VESTIR.</em>
            <br />É <span>SOFRER.</span>
          </>
        }
        description="Uma coleção feita para quem carrega a paixão na pele. A estreia da linha Alvinegro chegou para marcar presença."
        primaryAction={{ label: 'EXPLORAR A COLEÇÃO', href: '#colecao' }}
        secondaryAction={{ label: 'ENTENDA A PRÉ-VENDA', href: '#pre-venda' }}
        notes={['EDIÇÃO DE ESTREIA', 'MODELO ELITE', '2026']}
        mainImage={{
          src: products[0].image,
          alt: 'Camiseta Alvinegro 1910: frente e costas',
        }}
        secondaryImage={{
          src: products[1].image,
          alt: 'Camiseta Alvinegro Listrada: frente e costas',
        }}
        sticker={{ label: 'NEW', title: 'DROP', detail: '01/26' }}
        caption="DESIGN QUE CARREGA HISTÓRIA ↗"
        scrollLink={{ label: 'ROLE PARA EXPLORAR', href: '#colecao' }}
        outlineNumber="01"
      />

      <div
        className="ticker"
        aria-label="Não fazemos apenas uniformes. Criamos identidades!"
      >
        <div className="ticker-track" aria-hidden="true">
          {[0, 1, 2, 3].map((i) => (
            <span key={i}>
              NÃO FAZEMOS APENAS UNIFORMES <b>✳</b> CRIAMOS IDENTIDADES <b>✳</b>
            </span>
          ))}
        </div>
      </div>

      <section id="produto" className="collection section-pad">
        <div className="container">
          <SectionHeading
            eyebrow="DROP 001 — A ESTREIA"
            title={
              <>
                DUAS PEÇAS.
                <br />
                <span>UMA IDENTIDADE.</span>
              </>
            }
            description="Os primeiros modelos da nossa coleção exclusiva. Escolha o seu estilo e prepare-se para a abertura da pré-venda."
            indicator="01 — 02"
          />
          <ProductCatalog
            embedded
            products={products.map((product, index) => ({
              id: product.id,
              name: product.title,
              price: product.prices.pix,
              image: product.image,
              imageAlt: `Camiseta ${product.title}: frente e costas`,
              collectionLabel: `${String(index + 1).padStart(2, '0')} / COLEÇÃO ALVINEGRO`,
              subtitle: 'MODELO ELITE · P AO EXGG',
              availabilityLabel: product.saleEnabled
                ? 'DISPONÍVEL'
                : 'PRÉ-VENDA EM BREVE',
              priceLabel: 'PREÇO DE LANÇAMENTO',
              paymentLabel: 'À VISTA NO PIX',
              actionLabel: 'VER DETALHES',
            }))}
            onProductSelect={(selectedProduct) => {
              const product = products.find(
                (item) => item.id === selectedProduct.id,
              )
              if (product) openProduct(product)
            }}
            disclaimer="* Os produtos marcados como disponíveis podem ser adicionados à sacola. Nenhuma compra ou cobrança é realizada nesta prévia."
          />
        </div>
      </section>

      <section className="manifesto">
        <div className="manifesto-inner container">
          <SectionHeading
            layout="stacked"
            tone="light"
            className="manifesto-heading"
            eyebrow="MAIS QUE UMA CAMISETA"
            title={
              <>
                A PAIXÃO NÃO SE
                <br />
                <span>EXPLICA.</span> SE VESTE.
              </>
            }
          />
          <div className="manifesto-bottom">
            <p>
              Na Bryan Sports, cada peça conta uma história. Essa é só a
              primeira página da nossa.
            </p>
            <span>✳</span>
          </div>
        </div>
      </section>

      <section id="pre-venda" className="process section-pad">
        <div className="container">
          <SectionHeading
            eyebrow="SIMPLES E TRANSPARENTE"
            title={
              <>
                FEITO PARA VOCÊ.
                <br />
                <span>NO TEMPO CERTO.</span>
              </>
            }
            description="Vamos produzir por demanda. Assim, reunimos os pedidos da coleção antes de iniciar a confecção."
          />
          <div className="steps-grid">
            <div className="step">
              <span className="step-number">01</span>
              <Clock3 size={32} strokeWidth={1.5} />
              <h3>
                ABERTURA DA
                <br />
                PRÉ-VENDA
              </h3>
              <p>
                Você escolhe seu modelo e tamanho durante a campanha, com janela
                prevista de 20 a 30 dias.
              </p>
            </div>
            <div className="step">
              <span className="step-number">02</span>
              <ShieldCheck size={32} strokeWidth={1.5} />
              <h3>
                PRODUÇÃO
                <br />
                SOB DEMANDA
              </h3>
              <p>
                Depois do encerramento, produzimos os pedidos. Prazo planejado
                de até 30 dias para a confecção.
              </p>
            </div>
            <div className="step">
              <span className="step-number">03</span>
              <Truck size={32} strokeWidth={1.5} />
              <h3>
                ENTREGA
                <br />
                ATÉ VOCÊ
              </h3>
              <p>
                Seu pedido segue para envio. O prazo e o valor do frete
                dependerão do seu CEP.
              </p>
            </div>
          </div>
          <div className="process-note">
            <strong>IMPORTANTE</strong>
            <p>
              O prazo total considera a janela de pré-venda + a produção + o
              transporte. As datas definitivas serão apresentadas antes da
              abertura dos pedidos.
            </p>
            <ArrowUpRight size={23} />
          </div>
        </div>
      </section>

      <section id="medidas" className="size-section">
        <div className="size-inner container">
          <div className="size-copy">
            <SectionHeading
              layout="stacked"
              tone="light"
              className="size-heading"
              eyebrow="ESCOLHA COM CONFIANÇA"
              title={
                <>
                  O CAIMENTO
                  <br />
                  <span>FAZ PARTE.</span>
                </>
              }
              description="Confira as medidas aproximadas da modelagem Elite para encontrar o tamanho ideal."
              descriptionClassName="size-description"
            />
            <div className="size-tip">
              <Ruler size={24} />
              <span>
                Compare as medidas com uma camiseta sua que já vista bem.
              </span>
            </div>
          </div>
          <SizeTable
            measurementColumns={['COMPRIMENTO', 'LARGURA']}
            rows={sizes.map(([size, ...measurements]) => ({
              size,
              measurements: measurements.map(
                (measurement) => `${measurement} cm`,
              ),
            }))}
            note="Medidas em centímetros. Variação possível de até 2 cm."
          />
        </div>
      </section>

      <section className="faq-section section-pad">
        <div className="faq-inner container">
          <SectionHeading
            layout="stacked"
            className="faq-heading"
            eyebrow="TIRE SUAS DÚVIDAS"
            title={
              <>
                AINDA TEM
                <br />
                <span>PERGUNTAS?</span>
              </>
            }
            description="Reunimos as principais informações sobre nossa primeira pré-venda."
            descriptionClassName="faq-heading-description"
          />
          <div className="faq-list">
            <details>
              <summary>
                As camisetas já estão à venda? <ChevronDown size={19} />
              </summary>
              <p>
                Ainda não. Estamos preparando o lançamento e anunciaremos a data
                de abertura pelos canais oficiais.
              </p>
            </details>
            <details>
              <summary>
                Qual será o prazo de entrega? <ChevronDown size={19} />
              </summary>
              <p>
                A previsão é de 20 a 30 dias de pré-venda, até 30 dias de
                produção e o prazo de transporte para seu CEP. Os prazos
                definitivos serão confirmados no lançamento.
              </p>
            </details>
            <details>
              <summary>
                Quais serão as formas de pagamento? <ChevronDown size={19} />
              </summary>
              <p>
                Estamos preparando pagamento por Pix com confirmação automática.
                A cobrança só será disponibilizada após a conclusão dos testes.
              </p>
            </details>
            <details>
              <summary>
                Quais são os tamanhos disponíveis? <ChevronDown size={19} />
              </summary>
              <p>P, M, G, GG, EXG e EXGG. Confira a tabela de medidas acima.</p>
            </details>
          </div>
        </div>
      </section>

      <section className="footer-cta">
        <div className="footer-cta-inner container">
          <div>
            <span>SEU PROJETO, DO SEU JEITO.</span>
            <h2>
              PRODUTOS
              <br />
              PERSONALIZADOS.
            </h2>
            <p>
              Está procurando uniformes ou produtos personalizados? Fale com a
              nossa equipe pelo WhatsApp.
            </p>
          </div>
          <a
            href="https://wa.me/5500000000000"
            target="_blank"
            rel="noopener noreferrer"
            className="button button-dark"
          >
            FALE PELO WHATSAPP <FaWhatsapp size={20} aria-hidden="true" />
          </a>
        </div>
      </section>
      <footer className="footer">
        <div className="footer-main container">
          <Logo />
          <p>
            Não fazemos apenas uniformes.
            <br />
            Criamos identidades!
          </p>
          <div>
            <a href="#inicio">VOLTAR AO TOPO ↑</a>
            <a
              href="https://www.instagram.com/bryansportsoficial/"
              target="_blank"
              rel="noreferrer"
            >
              INSTAGRAM ↗
            </a>
          </div>
        </div>
        <div className="footer-bottom container">
          <span>© 2026 BRYAN SPORTS. TODOS OS DIREITOS RESERVADOS.</span>
          <span>PRÉVIA DA LOJA • COMPRAS AINDA NÃO HABILITADAS</span>
        </div>
      </footer>

      {product && (
        <ProductModal
          product={product}
          sizes={sizes.map(([size]) => size)}
          onClose={closeProduct}
          onPurchase={(size) => {
            onAddToCart(product, size)
            closeProduct()
          }}
        />
      )}
    </main>
  )
}
