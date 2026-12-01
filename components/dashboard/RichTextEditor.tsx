"use client";

import { Placeholder } from "@tiptap/extensions";
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import { StarterKit } from "@tiptap/starter-kit";
import {
  Bold,
  Code,
  Heading2,
  Heading3,
  Italic,
  Link2,
  List,
  ListOrdered,
  Minus,
  Pilcrow,
  Quote,
  Redo2,
  Strikethrough,
  Underline,
  Undo2,
  Unlink,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { type RichTextDoc, richTextDoc } from "@/db/json";
import { EMPTY_RICH_TEXT_DOC } from "@/lib/richtext";
import { cn } from "@/lib/utils";

interface ToolbarButtonProps {
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}

function toolbarButtonClass(active?: boolean) {
  return cn(
    "size-8 rounded-lg",
    active
      ? "bg-primary/15 text-primary hover:bg-primary/20"
      : "text-muted-foreground hover:text-foreground",
  );
}

function ToolbarButton({ label, active, disabled, onClick, children }: ToolbarButtonProps) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          type="button"
          variant={active ? "secondary" : "ghost"}
          size="icon-sm"
          disabled={disabled}
          aria-label={label}
          aria-pressed={active}
          onMouseDown={(e) => e.preventDefault()}
          onClick={onClick}
          className={toolbarButtonClass(active)}
        >
          {children}
        </Button>
      </TooltipTrigger>
      <TooltipContent side="top" className="text-[11px]">
        {label}
      </TooltipContent>
    </Tooltip>
  );
}

function LinkPopover({
  editor,
  active,
  currentHref,
}: {
  editor: Editor;
  active: boolean;
  currentHref: string;
}) {
  const [open, setOpen] = useState(false);
  const [href, setHref] = useState("");

  function handleOpenChange(next: boolean) {
    if (next) {
      setHref(currentHref || "https://");
    }
    setOpen(next);
  }

  function applyLink() {
    const trimmed = href.trim();
    if (!trimmed) {
      editor.chain().focus().unsetLink().run();
      setOpen(false);
      return;
    }
    const normalized =
      trimmed.startsWith("http://") ||
      trimmed.startsWith("https://") ||
      trimmed.startsWith("mailto:") ||
      trimmed.startsWith("/")
        ? trimmed
        : `https://${trimmed}`;

    editor.chain().focus().extendMarkRange("link").setLink({ href: normalized }).run();
    setOpen(false);
  }

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <Tooltip>
        <TooltipTrigger asChild>
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant={active ? "secondary" : "ghost"}
              size="icon-sm"
              aria-label="Insert or edit link"
              aria-pressed={active}
              onMouseDown={(e) => e.preventDefault()}
              className={toolbarButtonClass(active)}
            >
              <Link2 className="size-3.5" />
            </Button>
          </PopoverTrigger>
        </TooltipTrigger>
        <TooltipContent side="top" className="text-[11px]">
          Add link
        </TooltipContent>
      </Tooltip>

      <PopoverContent align="start" className="w-72 rounded-xl p-3">
        <div className="flex flex-col gap-2">
          <span className="text-xs font-medium text-foreground">Link URL</span>
          <Input
            type="url"
            placeholder="https://example.com"
            value={href}
            onChange={(e) => setHref(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                applyLink();
              }
            }}
            className="h-8 text-xs"
          />
          <div className="flex items-center justify-end gap-1.5">
            {active ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-7 px-2 text-xs text-destructive hover:text-destructive"
                onClick={() => {
                  editor.chain().focus().unsetLink().run();
                  setOpen(false);
                }}
              >
                Remove
              </Button>
            ) : null}
            <Button type="button" size="sm" className="h-7 px-3 text-xs" onClick={applyLink}>
              Apply
            </Button>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}

function EditorToolbar({ editor }: { editor: Editor }) {
  const state = useEditorState({
    editor,
    selector: (ctx) => ({
      isParagraph: ctx.editor.isActive("paragraph"),
      isH2: ctx.editor.isActive("heading", { level: 2 }),
      isH3: ctx.editor.isActive("heading", { level: 3 }),
      isBold: ctx.editor.isActive("bold"),
      isItalic: ctx.editor.isActive("italic"),
      isUnderline: ctx.editor.isActive("underline"),
      isStrike: ctx.editor.isActive("strike"),
      isCode: ctx.editor.isActive("code"),
      isBulletList: ctx.editor.isActive("bulletList"),
      isOrderedList: ctx.editor.isActive("orderedList"),
      isBlockquote: ctx.editor.isActive("blockquote"),
      isLink: ctx.editor.isActive("link"),
      linkHref: String(ctx.editor.getAttributes("link").href ?? ""),
      canUndo: ctx.editor.can().chain().undo().run(),
      canRedo: ctx.editor.can().chain().redo().run(),
    }),
  });

  return (
    <TooltipProvider delayDuration={300}>
      <div className="flex flex-wrap items-center gap-0.5 border-b bg-muted/35 px-2 py-1.5">
        <ToolbarButton
          label="Normal text"
          active={state.isParagraph}
          onClick={() => editor.chain().focus().setParagraph().run()}
        >
          <Pilcrow className="size-3.5" />
        </ToolbarButton>
        <ToolbarButton
          label="Section heading (H2)"
          active={state.isH2}
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
        >
          <Heading2 className="size-3.5" />
        </ToolbarButton>
        <ToolbarButton
          label="Subheading (H3)"
          active={state.isH3}
          onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
        >
          <Heading3 className="size-3.5" />
        </ToolbarButton>

        <span className="mx-1 h-4 w-px bg-border" aria-hidden="true" />

        <ToolbarButton
          label="Bold"
          active={state.isBold}
          onClick={() => editor.chain().focus().toggleBold().run()}
        >
          <Bold className="size-3.5" />
        </ToolbarButton>
        <ToolbarButton
          label="Italic"
          active={state.isItalic}
          onClick={() => editor.chain().focus().toggleItalic().run()}
        >
          <Italic className="size-3.5" />
        </ToolbarButton>
        <ToolbarButton
          label="Underline"
          active={state.isUnderline}
          onClick={() => editor.chain().focus().toggleUnderline().run()}
        >
          <Underline className="size-3.5" />
        </ToolbarButton>
        <ToolbarButton
          label="Strikethrough"
          active={state.isStrike}
          onClick={() => editor.chain().focus().toggleStrike().run()}
        >
          <Strikethrough className="size-3.5" />
        </ToolbarButton>
        <ToolbarButton
          label="Inline code"
          active={state.isCode}
          onClick={() => editor.chain().focus().toggleCode().run()}
        >
          <Code className="size-3.5" />
        </ToolbarButton>

        <span className="mx-1 h-4 w-px bg-border" aria-hidden="true" />

        <ToolbarButton
          label="Bullet list"
          active={state.isBulletList}
          onClick={() => editor.chain().focus().toggleBulletList().run()}
        >
          <List className="size-3.5" />
        </ToolbarButton>
        <ToolbarButton
          label="Numbered list"
          active={state.isOrderedList}
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
        >
          <ListOrdered className="size-3.5" />
        </ToolbarButton>
        <ToolbarButton
          label="Pull quote"
          active={state.isBlockquote}
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
        >
          <Quote className="size-3.5" />
        </ToolbarButton>
        <ToolbarButton
          label="Divider line"
          onClick={() => editor.chain().focus().setHorizontalRule().run()}
        >
          <Minus className="size-3.5" />
        </ToolbarButton>

        <span className="mx-1 h-4 w-px bg-border" aria-hidden="true" />

        <LinkPopover editor={editor} active={state.isLink} currentHref={state.linkHref} />
        {state.isLink ? (
          <ToolbarButton
            label="Remove link"
            onClick={() => editor.chain().focus().unsetLink().run()}
          >
            <Unlink className="size-3.5" />
          </ToolbarButton>
        ) : null}

        <div className="ml-auto flex items-center gap-0.5">
          <ToolbarButton
            label="Undo"
            disabled={!state.canUndo}
            onClick={() => editor.chain().focus().undo().run()}
          >
            <Undo2 className="size-3.5" />
          </ToolbarButton>
          <ToolbarButton
            label="Redo"
            disabled={!state.canRedo}
            onClick={() => editor.chain().focus().redo().run()}
          >
            <Redo2 className="size-3.5" />
          </ToolbarButton>
        </div>
      </div>
    </TooltipProvider>
  );
}

export interface RichTextEditorProps {
  value: RichTextDoc | null | undefined;
  onChange: (doc: RichTextDoc) => void;
  placeholder?: string;
  minHeightClassName?: string;
  className?: string;
  disabled?: boolean;
}

/**
 * Visual TipTap WYSIWYG editor outputting validated `RichTextDoc` JSON so contributors
 * and admins can format headings, lists, quotes, bold/italic text, and links without Markdown.
 */
export function RichTextEditor({
  value,
  onChange,
  placeholder = "Start writing your article...",
  minHeightClassName = "min-h-[220px]",
  className,
  disabled = false,
}: RichTextEditorProps) {
  const normalizedInitial =
    value && value.content.length > 0 ? value : EMPTY_RICH_TEXT_DOC;
  const lastSerializedRef = useRef<string>(JSON.stringify(normalizedInitial));

  const editor = useEditor({
    immediatelyRender: false,
    editable: !disabled,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3, 4] },
        link: {
          openOnClick: false,
          autolink: true,
          defaultProtocol: "https",
        },
      }),
      Placeholder.configure({ placeholder }),
    ],
    content: normalizedInitial,
    onUpdate: ({ editor: activeEditor }) => {
      const parsed = richTextDoc.safeParse(activeEditor.getJSON());
      if (!parsed.success) return;
      lastSerializedRef.current = JSON.stringify(parsed.data);
      onChange(parsed.data);
    },
    editorProps: {
      attributes: {
        class: cn(
          "prose-clean max-w-none px-4 py-3 text-sm focus:outline-none",
          minHeightClassName,
        ),
      },
    },
  });

  useEffect(() => {
    if (!editor) return;
    editor.setEditable(!disabled);
  }, [editor, disabled]);

  useEffect(() => {
    if (!editor) return;
    const nextDoc = value && value.content.length > 0 ? value : EMPTY_RICH_TEXT_DOC;
    const nextSerialized = JSON.stringify(nextDoc);
    if (nextSerialized !== lastSerializedRef.current) {
      lastSerializedRef.current = nextSerialized;
      editor.commands.setContent(nextDoc, { emitUpdate: false });
    }
  }, [editor, value]);

  return (
    <div
      className={cn(
        "overflow-hidden rounded-xl border border-input bg-background shadow-2xs transition-colors focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/20",
        disabled && "cursor-not-allowed opacity-60",
        className,
      )}
    >
      {editor ? <EditorToolbar editor={editor} /> : null}
      <EditorContent
        editor={editor}
        onClick={(event) => {
          if (editor && event.target === event.currentTarget) {
            editor.commands.focus("end");
          }
        }}
      />
    </div>
  );
}
