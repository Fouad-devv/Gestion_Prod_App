export function Table({ columns, rows, onAction }) {
  const safeRows = Array.isArray(rows) ? rows : [];

  return (
    <div className="overflow-x-auto w-full">
      <table className="w-full text-sm min-w-max">
        <thead>
          <tr className="border-b border-zinc-800">
            {columns.map(col => (
              <th
                key={col.key}
                className="px-4 py-3 text-left text-xs font-semibold text-zinc-500 uppercase tracking-wider whitespace-nowrap"
              >
                {col.label}
              </th>
            ))}
            {onAction && <th className="px-4 py-3" />}
          </tr>
        </thead>
        <tbody>
          {safeRows.map((row, i) => (
            <tr
              key={row._id ?? i}
              className="border-b border-zinc-800/50 hover:bg-zinc-800/30 transition-colors"
            >
              {columns.map(col => (
                <td key={col.key} className="px-4 py-3 text-zinc-300">
                  {col.render ? col.render(row) : row[col.key]}
                </td>
              ))}
              {onAction && (
                <td className="px-4 py-3 text-right whitespace-nowrap">
                  {onAction(row)}
                </td>
              )}
            </tr>
          ))}
          {safeRows.length === 0 && (
            <tr>
              <td
                colSpan={columns.length + (onAction ? 1 : 0)}
                className="px-4 py-8 text-center text-zinc-600"
              >
                Aucune donnée
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
