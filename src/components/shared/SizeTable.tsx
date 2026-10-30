type SizeTableRow = {
  size: string
  measurements: string[]
}

type SizeTableProps = {
  measurementColumns: string[]
  rows: SizeTableRow[]
  note?: string
}

export function SizeTable({
  measurementColumns,
  rows,
  note,
}: SizeTableProps) {
  return (
    <div className="size-table-wrap">
      <table className="size-table">
        <thead>
          <tr>
            <th scope="col">TAMANHO</th>
            {measurementColumns.map((column) => (
              <th scope="col" key={column}>
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.size}>
              <th scope="row">{row.size}</th>
              {row.measurements.map((measurement, index) => (
                <td key={`${row.size}-${index}`}>{measurement}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {note && <p>{note}</p>}
    </div>
  )
}
