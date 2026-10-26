const measurements = [
  { size: 'P', height: 67, width: 54.5 },
  { size: 'M', height: 71.5, width: 56.5 },
  { size: 'G', height: 72.5, width: 59 },
  { size: 'GG', height: 75.5, width: 61.5 },
  { size: 'EXG', height: 79.5, width: 64.5 },
  { size: 'EXGG', height: 84.5, width: 67.5 },
]

export function ModelingSection() {
  return (
    <section
      id="sobre"
      className="border-border border-t px-5 py-16 sm:px-8 sm:py-20 lg:px-12 lg:py-24"
    >
      <div className="mx-auto grid max-w-7xl items-start gap-10 lg:grid-cols-2 lg:gap-16">
        <div className="lg:sticky lg:top-28">
          <p className="text-primary mb-3 text-sm font-bold tracking-widest uppercase">
            Encontre seu tamanho
          </p>

          <h2 className="text-3xl leading-tight font-black tracking-tight sm:text-4xl">
            Modelagem pensada para você
          </h2>

          <p className="text-muted-foreground mt-5 leading-relaxed">
            Escolher o tamanho certo faz toda a diferença. Consulte nossa tabela
            de medidas para encontrar a opção mais adequada para você.
          </p>

          <div className="border-border bg-secondary mt-6 rounded-xl border p-4">
            <p className="text-muted-foreground text-sm leading-relaxed">
              <strong className="text-foreground">Atenção:</strong> as medidas
              podem apresentar uma variação de até 2 cm. Recomendamos conferir a
              tabela antes de escolher seu tamanho.
            </p>
          </div>
        </div>

        <div className="border-border bg-card overflow-hidden rounded-2xl border">
          <div className="border-border border-b px-5 py-5 sm:px-6">
            <h3 className="text-lg font-bold">Tabela de medidas</h3>
            <p className="text-muted-foreground mt-1 text-sm">
              Medidas em centímetros (cm)
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-secondary">
                <tr>
                  <th className="px-4 py-4 font-semibold sm:px-6">Tamanho</th>
                  <th className="px-4 py-4 font-semibold sm:px-6">
                    Comprimento
                  </th>
                  <th className="px-4 py-4 font-semibold sm:px-6">Largura</th>
                </tr>
              </thead>

              <tbody>
                {measurements.map((measurement, index) => (
                  <tr
                    key={measurement.size}
                    className={
                      index !== measurements.length - 1
                        ? 'border-border border-b'
                        : ''
                    }
                  >
                    <td className="px-4 py-4 font-bold sm:px-6">
                      {measurement.size}
                    </td>
                    <td className="px-4 py-4 tabular-nums sm:px-6">
                      {measurement.height.toLocaleString('pt-BR')}
                    </td>
                    <td className="px-4 py-4 tabular-nums sm:px-6">
                      {measurement.width.toLocaleString('pt-BR')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="text-muted-foreground px-5 py-4 text-xs sm:px-6">
            Confira as medidas antes de finalizar seu pedido.
          </p>
        </div>
      </div>
    </section>
  )
}
