import { render } from "@testing-library/react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { describe, expect, it } from "vitest";
import { markdownComponents } from "./chat-markdown";

function renderMarkdown(markdown: string) {
  return render(
    <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
      {markdown}
    </ReactMarkdown>,
  );
}

describe("global chat markdown overflow policy", () => {
  it("wraps long paragraph tokens instead of widening the bubble", () => {
    const longToken = "x".repeat(240);
    const { container } = renderMarkdown(`Paragraph ${longToken}`);
    const paragraph = container.querySelector("p");
    expect(paragraph?.className).toContain("break-words");
    expect(paragraph?.className).toContain("[overflow-wrap:anywhere]");
  });

  it("keeps wide tables in local horizontal scroll containers", () => {
    const { container } = renderMarkdown("| Header |\n| --- |\n| Value |");
    const table = container.querySelector("table");
    const wrapper = table?.parentElement;
    expect(wrapper?.className).toContain("overflow-x-auto");
    expect(wrapper?.className).toContain("max-w-full");
    expect(table?.className).toContain("w-max");
    expect(table?.className).toContain("min-w-full");
  });

  it("keeps fenced code blocks locally scrollable", () => {
    const { container } = renderMarkdown(
      "```ts\nconst longLine = 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa';\n```",
    );
    const pre = container.querySelector("pre");
    expect(pre?.className).toContain("overflow-x-auto");
    expect(pre?.className).toContain("max-w-full");
  });

  it("applies aggressive wrapping to long links", () => {
    const { container } = renderMarkdown(
      "[link](https://example.com/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa)",
    );
    const anchor = container.querySelector("a");
    expect(anchor?.className).toContain("[overflow-wrap:anywhere]");
  });
});
