import type { ReactNode } from "react";
import type { Components } from "react-markdown";

function nodeToText(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map((item) => nodeToText(item)).join(" ");
  return "";
}

function isNumericLike(value: string): boolean {
  const cleaned = value
    .replace(/[$,%]/g, "")
    .replace(/,/g, "")
    .replace(/\/day/gi, "")
    .trim();
  return cleaned !== "" && !Number.isNaN(Number(cleaned));
}

export const markdownComponents: Components = {
  h1: ({ children, ...props }) => (
    <h1 className="mb-2 text-base font-semibold leading-tight" {...props}>
      {children}
    </h1>
  ),
  h2: ({ children, ...props }) => (
    <h2 className="mb-2 text-sm font-semibold leading-tight" {...props}>
      {children}
    </h2>
  ),
  h3: ({ children, ...props }) => (
    <h3 className="mb-1.5 text-sm font-medium leading-tight" {...props}>
      {children}
    </h3>
  ),
  p: ({ children, ...props }) => (
    <p className="mb-1.5 whitespace-pre-wrap last:mb-0" {...props}>
      {children}
    </p>
  ),
  hr: (props) => <hr className="border-border my-2" {...props} />,
  blockquote: ({ children, ...props }) => (
    <blockquote className="text-muted-foreground border-l-2 border-amber-400/60 pl-3 italic" {...props}>
      {children}
    </blockquote>
  ),
  ul: ({ children, ...props }) => (
    <ul className="my-1 list-disc space-y-0.5 pl-4 text-sm" {...props}>
      {children}
    </ul>
  ),
  ol: ({ children, ...props }) => (
    <ol className="my-1 list-decimal space-y-0.5 pl-4 text-sm" {...props}>
      {children}
    </ol>
  ),
  li: ({ children, ...props }) => (
    <li className="leading-relaxed" {...props}>
      {children}
    </li>
  ),
  table: ({ children, ...props }) => (
    <div className="my-2 overflow-x-auto rounded-md border border-border/70">
      <table className="w-full min-w-[520px] border-collapse text-xs" {...props}>
        {children}
      </table>
    </div>
  ),
  thead: ({ children, ...props }) => (
    <thead className="bg-muted/60" {...props}>
      {children}
    </thead>
  ),
  tbody: ({ children, ...props }) => (
    <tbody className="divide-y divide-border/60" {...props}>
      {children}
    </tbody>
  ),
  tr: ({ children, ...props }) => (
    <tr className="even:bg-muted/20" {...props}>
      {children}
    </tr>
  ),
  th: ({ children, ...props }) => (
    <th className="text-muted-foreground border-border/70 border-b px-2 py-1.5 text-left text-[11px] font-semibold" {...props}>
      {children}
    </th>
  ),
  td: ({ children, ...props }) => {
    const raw = nodeToText(children).trim();
    const alignNumeric = isNumericLike(raw);
    return (
      <td
        className={`border-border/50 border-b px-2 py-1.5 align-top ${alignNumeric ? "text-right tabular-nums" : "text-left"}`}
        {...props}
      >
        <span className="break-words whitespace-pre-wrap">{children}</span>
      </td>
    );
  },
  code: ({ children, className, ...props }) => {
    const isBlock = className?.includes("language-");
    if (isBlock) {
      return (
        <code className={className} {...props}>
          {children}
        </code>
      );
    }
    return (
      <code className="bg-muted rounded px-1 py-0.5 text-[11px]" {...props}>
        {children}
      </code>
    );
  },
  pre: ({ children, ...props }) => (
    <pre className="bg-muted my-2 overflow-x-auto rounded-md p-2 text-xs leading-relaxed" {...props}>
      {children}
    </pre>
  ),
  a: ({ children, ...props }) => (
    <a className="text-primary underline underline-offset-2" target="_blank" rel="noopener noreferrer" {...props}>
      {children}
    </a>
  ),
  strong: ({ children, ...props }) => (
    <strong className="font-semibold" {...props}>
      {children}
    </strong>
  ),
  em: ({ children, ...props }) => (
    <em className="italic" {...props}>
      {children}
    </em>
  ),
  del: ({ children, ...props }) => (
    <del className="text-muted-foreground" {...props}>
      {children}
    </del>
  ),
};
