import React, { useCallback, useEffect, useState, useRef } from 'react';
import {
  BoldIcon,
  ItalicIcon,
  StrikethroughIcon,
  ListIcon,
  ListOrderedIcon,
  Heading2Icon,
  QuoteIcon,
  CodeIcon } from
'lucide-react';
interface RichTextNotesProps {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  minHeight?: string;
}
const toolbarButtons = [
{
  command: 'bold',
  icon: BoldIcon,
  title: 'Bold (Ctrl+B)'
},
{
  command: 'italic',
  icon: ItalicIcon,
  title: 'Italic (Ctrl+I)'
},
{
  command: 'strikeThrough',
  icon: StrikethroughIcon,
  title: 'Strikethrough'
},
{
  command: 'divider' as const
},
{
  command: 'insertUnorderedList',
  icon: ListIcon,
  title: 'Bullet list'
},
{
  command: 'insertOrderedList',
  icon: ListOrderedIcon,
  title: 'Numbered list'
},
{
  command: 'divider' as const
},
{
  command: 'formatBlock:h3',
  icon: Heading2Icon,
  title: 'Heading'
},
{
  command: 'formatBlock:blockquote',
  icon: QuoteIcon,
  title: 'Quote'
},
{
  command: 'formatBlock:pre',
  icon: CodeIcon,
  title: 'Code block'
}] as
const;
export function RichTextNotes({
  value,
  onChange,
  placeholder = 'Add notes for AI context...',
  minHeight = '140px'
}: RichTextNotesProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const isInternalChange = useRef(false);
  // Sync external value changes
  useEffect(() => {
    if (editorRef.current && !isInternalChange.current) {
      if (editorRef.current.innerHTML !== value) {
        editorRef.current.innerHTML = value || '';
      }
    }
    isInternalChange.current = false;
  }, [value]);
  const handleInput = useCallback(() => {
    if (editorRef.current) {
      isInternalChange.current = true;
      onChange(editorRef.current.innerHTML);
    }
  }, [onChange]);
  const execCommand = useCallback(
    (command: string) => {
      // Ensure focus is on the editor
      editorRef.current?.focus();
      if (command.startsWith('formatBlock:')) {
        const tag = command.split(':')[1];
        // Toggle: if already in that block, revert to paragraph
        const current = document.queryCommandValue('formatBlock');
        if (current.toLowerCase() === tag.toLowerCase()) {
          document.execCommand('formatBlock', false, 'p');
        } else {
          document.execCommand('formatBlock', false, tag);
        }
      } else {
        document.execCommand(command, false);
      }
      // Trigger change
      if (editorRef.current) {
        isInternalChange.current = true;
        onChange(editorRef.current.innerHTML);
      }
    },
    [onChange]
  );
  const isActive = useCallback((command: string): boolean => {
    if (command.startsWith('formatBlock:')) {
      const tag = command.split(':')[1];
      const current = document.queryCommandValue('formatBlock');
      return current.toLowerCase() === tag.toLowerCase();
    }
    return document.queryCommandState(command);
  }, []);
  // Force re-render on selection change to update active states
  const [, forceUpdate] = useState(0);
  useEffect(() => {
    const handler = () => forceUpdate((n) => n + 1);
    document.addEventListener('selectionchange', handler);
    return () => document.removeEventListener('selectionchange', handler);
  }, []);
  return (
    <div className="flex flex-col rounded-lg border border-border bg-card overflow-hidden">
      {/* Toolbar */}
      <div className="flex items-center gap-0.5 px-1.5 py-1 border-b border-border bg-muted/30 flex-wrap">
        {toolbarButtons.map((btn, i) => {
          if (btn.command === 'divider') {
            return <div key={i} className="w-px h-5 bg-border mx-0.5" />;
          }
          const Icon = btn.icon!;
          const active = isActive(btn.command);
          return (
            <button
              key={btn.command}
              onMouseDown={(e) => {
                e.preventDefault(); // Prevent losing editor focus
                e.stopPropagation();
                execCommand(btn.command);
              }}
              className={`w-7 h-7 rounded flex items-center justify-center transition-colors ${active ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'}`}
              title={btn.title}>

              <Icon className="w-3.5 h-3.5" />
            </button>);

        })}
      </div>

      {/* Editor */}
      <div className="relative">
        <div
          ref={editorRef}
          contentEditable
          onInput={handleInput}
          onMouseDown={(e) => e.stopPropagation()}
          onKeyDown={(e) => e.stopPropagation()}
          className="nodrag nopan nowheel rich-text-editor outline-none text-sm text-foreground p-3 overflow-y-auto"
          style={{
            minHeight,
            maxHeight: '300px'
          }}
          suppressContentEditableWarning
          data-placeholder={placeholder} />

      </div>
    </div>);

}