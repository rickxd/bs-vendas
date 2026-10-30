import { Header } from '@/components/shared/Header'
import './App.css'
// import model1 from './assets/model1.jpeg'
// import model2 from './assets/model2.jpeg'
// import { ProductCatalog } from './components/Features/Catalog/ProductCatalog'
// import { ModelingSection } from './components/Features/ModelingSelection'
// import { Hero } from './components/shared/Hero'
import Home from './components/page'

// const products = [
//   {
//     id: 'alvinegro-1910',
//     name: 'Alvinegro 1910',
//     price: 80,
//     image: model1,
//     imageAlt: 'Mockup da camisa Alvinegro 1910',
//   },
//   {
//     id: 'alvinegro-listrada',
//     name: 'Alvinegro Listrada',
//     price: 80,
//     image: model2,
//     imageAlt: 'Mockup da camisa Alvinegro Listrada',
//   },
// ]

function App() {
  return (
    <>
      <Header />
      {/* <main>
        <section
          id="inicio"
          className="flex min-h-[70vh] items-center justify-center px-6"
        >
          <Hero
            id="inicio"
            title="Vista a paixão pelo seu time."
            subtitle="Uniformes esportivos com personalidade, qualidade e resistência para quem entra em campo para vencer."
            image={model1}
            imageAlt="Mockup da camisa esportiva Alvinegro da Bryan Sports"
          >
            <a
              href="#produto"
              className="bg-primary text-primary-foreground inline-flex items-center justify-center rounded-full px-7 py-3.5 font-semibold transition-opacity hover:opacity-90"
            >
              Conheça a coleção
            </a>
          </Hero>
        </section>

        <section id="produto" className="min-h-screen px-6 py-20">
          <ProductCatalog products={products} />
        </section>

        <section id="sobre" className="min-h-screen px-6 py-20">
          <h2 className="text-3xl font-bold">Sobre o modelo</h2>
        </section>
        <ModelingSection />
      </main> */}
      <Home />
    </>
  )
}

export default App
