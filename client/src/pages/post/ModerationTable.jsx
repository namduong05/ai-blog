const dateTime = new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "short" });

export function ModerationTime({ value }) {
  return value ? <time dateTime={value}>{dateTime.format(new Date(value))}</time> : "—";
}

export default function ModerationTable({ label, columns, children }) {
  return (
    <div className="surface overflow-x-auto" role="region" aria-label={label} tabIndex={0}>
      <table className="w-full min-w-[960px] text-left text-sm [&_td]:p-3 [&_td]:align-top [&_th]:p-3">
        <caption className="sr-only">{label}</caption>
        <thead className="border-b border-line bg-soft">
          <tr>{columns.map((column) => <th key={column} scope="col">{column}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-line">{children}</tbody>
      </table>
    </div>
  );
}
