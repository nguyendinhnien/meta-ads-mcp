import type React from "react";

export const markdownComponents: Record<string, React.FC<React.HTMLAttributes<HTMLElement>>> = {
  table: ({ children, ...props }) => (
    <div className="my-1 overflow-x-auto">
      <table className="w-full border-collapse text-xs" {...props}>
        {children}
      </table>
    </div>
  ),
  th: ({ children, ...props }) => (
    <th className="border-border text-muted-foreground border-b px-2 py-1 text-left font-medium" {...props}>
      {children}
    </th>
  ),
  td: ({ children, ...props }) => (
    <td className="border-border/50 border-b px-2 py-1" {...props}>
      {children}
    </td>
  ),
  pre: ({ children, ...props }) => (
    <pre className="bg-muted my-1 overflow-x-auto rounded p-2 text-xs" {...props}>
      {children}
    </pre>
  ),
  code: ({ children, className, ...props }) => {
    const isBlock = className?.includes("language-");
    if (isBlock)
      return (
        <code className={className} {...props}>
          {children}
        </code>
      );
    return (
      <code className="bg-muted rounded px-1 py-0.5 text-xs" {...props}>
        {children}
      </code>
    );
  },
  ul: ({ children, ...props }) => (
    <ul className="my-1 list-disc pl-4 text-xs" {...props}>
      {children}
    </ul>
  ),
  ol: ({ children, ...props }) => (
    <ol className="my-1 list-decimal pl-4 text-xs" {...props}>
      {children}
    </ol>
  ),
  p: ({ children, ...props }) => (
    <p className="mb-1.5 last:mb-0" {...props}>
      {children}
    </p>
  ),
  a: ({ children, ...props }) => (
    <a className="text-primary underline" target="_blank" rel="noopener noreferrer" {...props}>
      {children}
    </a>
  ),
  strong: ({ children, ...props }) => (
    <strong className="font-semibold" {...props}>
      {children}
    </strong>
  ),
};
