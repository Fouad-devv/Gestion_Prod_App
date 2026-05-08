export function Table({ columns, rows, onAction }) {
  const safeRows = Array.isArray(rows) ? rows : [];

  return (
    <div className="overflow-x-auto w-full">
      <table className="w-full text-sm min-w-max">
        <thead>
          <tr style={{ borderBottom: "1px solid rgba(255,255,255,0.07)" }}>
            {columns.map(col => (
              <th
                key={col.key}
                className="px-4 py-3 text-left whitespace-nowrap"
                style={{ fontSize: 10, fontWeight: 600, color: "#475569", letterSpacing: "0.08em", textTransform: "uppercase" }}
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
              style={{ borderBottom: "1px solid rgba(255,255,255,0.04)", transition: "background 0.15s" }}
              onMouseEnter={e => e.currentTarget.style.background = "rgba(255,255,255,0.025)"}
              onMouseLeave={e => e.currentTarget.style.background = "transparent"}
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
                className="px-4 text-center"
                style={{ padding: "48px 16px", color: "#334155", fontSize: 13 }}
              >
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
                  <span style={{ fontSize: 28, opacity: 0.4 }}>⊘</span>
                  <span>Aucune donnée à afficher</span>
                </div>
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
