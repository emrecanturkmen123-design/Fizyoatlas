import type { ReactNode } from 'react';

export type ComparisonRow = { label: string; values: readonly [ReactNode, ReactNode]; /** One text holds for both. */ same?: boolean };

export default function ComparisonTable({ caption, names, rows }: { caption: string; names: readonly [string, string]; rows: readonly ComparisonRow[] }) {
  return <table className="cmp-table"><caption>{caption}</caption>
    <thead><tr><th scope="col" data-side="a">{names[0]}</th><th scope="col" data-side="b">{names[1]}</th></tr></thead>
    {rows.map(row => <tbody key={row.label}>
      <tr><th scope="rowgroup" colSpan={2}>{row.label}</th></tr>
      <tr>{row.same ? <td colSpan={2}><em>İkisinde de aynı</em>{row.values[0]}</td>
        : row.values.map((value, i) => <td key={i}>{value}</td>)}</tr>
    </tbody>)}
  </table>;
}
