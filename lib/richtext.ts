import type { RichTextDoc, RichTextMark, RichTextNode } from "@/db/json";

export const EMPTY_RICH_TEXT_DOC: RichTextDoc = {
  type: "doc",
  content: [{ type: "paragraph" }],
};

export function isRichTextDocEmpty(doc: RichTextDoc | null | undefined): boolean {
  return richTextDocToText(doc).trim().length === 0;
}

/**
 * Converts a plain-text or multi-line string into a valid TipTap JSON AST
 * conforming to `RichTextDoc`.
 */
export function textToRichTextDoc(text: string): RichTextDoc {
  const paragraphs = text
    .split(/\r?\n\r?\n/)
    .map((p) => p.trim())
    .filter((p) => p.length > 0);

  if (paragraphs.length === 0) {
    return {
      type: "doc",
      content: [
        {
          type: "paragraph",
          content: [{ type: "text", text: text.trim() || "No description provided." }],
        },
      ],
    };
  }

  const content: RichTextNode[] = paragraphs.map((p) => ({
    type: "paragraph",
    content: [{ type: "text", text: p }],
  }));

  return {
    type: "doc",
    content,
  };
}

function extractPlainFromNode(node: RichTextNode): string {
  switch (node.type) {
    case "text":
      return node.text;
    case "hardBreak":
      return "\n";
    case "paragraph":
    case "heading":
    case "codeBlock":
      return node.content?.map(extractPlainFromNode).join("") ?? "";
    case "bulletList":
    case "orderedList":
      return node.content.map(extractPlainFromNode).filter(Boolean).join("\n");
    case "listItem":
    case "blockquote":
      return node.content.map(extractPlainFromNode).filter(Boolean).join("\n");
    default:
      return "";
  }
}

/**
 * Extracts plain text from a `RichTextDoc` for editing in standard inputs/textareas
 * or rendering compact previews.
 */
export function richTextDocToText(doc: RichTextDoc | null | undefined): string {
  if (!doc || !Array.isArray(doc.content)) return "";
  return doc.content.map(extractPlainFromNode).filter(Boolean).join("\n\n");
}

function parseInlineMarks(text: string): RichTextNode[] {
  const nodes: RichTextNode[] = [];
  const tokenPattern = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g;
  let lastIndex = 0;

  for (const match of text.matchAll(tokenPattern)) {
    const idx = match.index ?? 0;
    if (idx > lastIndex) {
      nodes.push({ type: "text", text: text.slice(lastIndex, idx) });
    }

    const token = match[0];
    if (token.startsWith("**") && token.endsWith("**")) {
      nodes.push({
        type: "text",
        text: token.slice(2, -2),
        marks: [{ type: "bold" }],
      });
    } else if (token.startsWith("*") && token.endsWith("*")) {
      nodes.push({
        type: "text",
        text: token.slice(1, -1),
        marks: [{ type: "italic" }],
      });
    } else if (token.startsWith("`") && token.endsWith("`")) {
      nodes.push({
        type: "text",
        text: token.slice(1, -1),
        marks: [{ type: "code" }],
      });
    } else if (token.startsWith("[")) {
      const linkMatch = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(token);
      if (linkMatch) {
        nodes.push({
          type: "text",
          text: linkMatch[1],
          marks: [{ type: "link", attrs: { href: linkMatch[2] } }],
        });
      } else {
        nodes.push({ type: "text", text: token });
      }
    }

    lastIndex = idx + token.length;
  }

  if (lastIndex < text.length) {
    nodes.push({ type: "text", text: text.slice(lastIndex) });
  }

  return nodes.length > 0 ? nodes : [{ type: "text", text }];
}

function makeParagraph(text: string): Extract<RichTextNode, { type: "paragraph" }> {
  return {
    type: "paragraph",
    content: parseInlineMarks(text),
  };
}

/**
 * Parses lightweight Markdown (headings, bullet/numbered lists, blockquotes,
 * horizontal rules, paragraphs, and inline bold/italic/code/links) into a `RichTextDoc`.
 */
export function markdownToRichTextDoc(markdown: string): RichTextDoc {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const content: RichTextNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const raw = lines[i];
    const trimmed = raw.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    if (/^---+$/.test(trimmed)) {
      content.push({ type: "horizontalRule" });
      i += 1;
      continue;
    }

    const headingMatch = /^(#{1,4})\s+(.+)$/.exec(trimmed);
    if (headingMatch) {
      const level = Math.min(4, headingMatch[1].length) as 1 | 2 | 3 | 4;
      content.push({
        type: "heading",
        attrs: { level },
        content: parseInlineMarks(headingMatch[2].trim()),
      });
      i += 1;
      continue;
    }

    if (trimmed.startsWith(">")) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith(">")) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ""));
        i += 1;
      }
      const quoteText = quoteLines.join(" ").trim();
      if (quoteText) {
        content.push({
          type: "blockquote",
          content: [makeParagraph(quoteText)],
        });
      }
      continue;
    }

    if (/^[-*]\s+/.test(trimmed)) {
      const items: Extract<RichTextNode, { type: "listItem" }>[] = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        const itemText = lines[i].trim().replace(/^[-*]\s+/, "").trim();
        if (itemText) {
          items.push({ type: "listItem", content: [makeParagraph(itemText)] });
        }
        i += 1;
      }
      if (items.length > 0) {
        content.push({ type: "bulletList", content: items });
      }
      continue;
    }

    if (/^\d+\.\s+/.test(trimmed)) {
      const items: Extract<RichTextNode, { type: "listItem" }>[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        const itemText = lines[i].trim().replace(/^\d+\.\s+/, "").trim();
        if (itemText) {
          items.push({ type: "listItem", content: [makeParagraph(itemText)] });
        }
        i += 1;
      }
      if (items.length > 0) {
        content.push({ type: "orderedList", content: items });
      }
      continue;
    }

    const paragraphLines: string[] = [];
    while (i < lines.length) {
      const line = lines[i].trim();
      if (
        !line ||
        /^---+$/.test(line) ||
        /^(#{1,4})\s+/.test(line) ||
        line.startsWith(">") ||
        /^[-*]\s+/.test(line) ||
        /^\d+\.\s+/.test(line)
      ) {
        break;
      }
      paragraphLines.push(line);
      i += 1;
    }
    const paragraphText = paragraphLines.join(" ").trim();
    if (paragraphText) {
      content.push(makeParagraph(paragraphText));
    }
  }

  return { type: "doc", content };
}

function serializeMarks(text: string, marks?: RichTextMark[]): string {
  if (!marks || marks.length === 0) return text;
  return marks.reduce((acc, mark) => {
    switch (mark.type) {
      case "bold":
        return `**${acc}**`;
      case "italic":
        return `*${acc}*`;
      case "code":
        return `\`${acc}\``;
      case "link":
        return `[${acc}](${mark.attrs.href})`;
      default:
        return acc;
    }
  }, text);
}

function serializeInline(nodes?: RichTextNode[]): string {
  if (!nodes) return "";
  return nodes
    .map((node) => {
      if (node.type === "text") return serializeMarks(node.text, node.marks);
      if (node.type === "hardBreak") return "\n";
      return "";
    })
    .join("");
}

function serializeBlock(node: RichTextNode): string {
  switch (node.type) {
    case "heading": {
      const prefix = "#".repeat(node.attrs.level);
      return `${prefix} ${serializeInline(node.content)}`;
    }
    case "paragraph":
      return serializeInline(node.content);
    case "blockquote":
      return node.content
        .map((child) => serializeBlock(child))
        .filter(Boolean)
        .map((line) => `> ${line}`)
        .join("\n");
    case "bulletList":
      return node.content
        .map((item) => {
          const text =
            item.type === "listItem"
              ? item.content.map(serializeBlock).filter(Boolean).join(" ")
              : serializeBlock(item);
          return `- ${text}`;
        })
        .join("\n");
    case "orderedList":
      return node.content
        .map((item, idx) => {
          const text =
            item.type === "listItem"
              ? item.content.map(serializeBlock).filter(Boolean).join(" ")
              : serializeBlock(item);
          return `${idx + 1}. ${text}`;
        })
        .join("\n");
    case "horizontalRule":
      return "---";
    case "codeBlock":
      return `\`\`\`\n${serializeInline(node.content)}\n\`\`\``;
    default:
      return "";
  }
}

/**
 * Serializes a `RichTextDoc` into readable Markdown so structured articles
 * can be round-tripped in dashboard forms without losing headings, lists, or quotes.
 */
export function richTextDocToMarkdown(doc: RichTextDoc | null | undefined): string {
  if (!doc || !Array.isArray(doc.content)) return "";
  return doc.content.map(serializeBlock).filter(Boolean).join("\n\n");
}
