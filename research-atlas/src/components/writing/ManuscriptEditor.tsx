import { useEffect, useImperativeHandle, useRef, type Ref } from 'react';
import { EditorContent, useEditor, useEditorState } from '@tiptap/react';
import { Slice } from '@tiptap/pm/model';
import { Plugin, Selection } from '@tiptap/pm/state';
import { closeHistory } from '@tiptap/pm/history';
import { Extension, type Editor } from '@tiptap/core';
import { Bold, BookOpen, Heading3, Italic, List, ListOrdered, Quote, Redo2, Undo2 } from 'lucide-react';
import { manuscriptContent, manuscriptExtensions, manuscriptSource } from './manuscript-editor-content';

export type ManuscriptEditorHandle = {
  focus: () => void;
  prepareInsertion: (text: string, citation?: number) => { body: string; apply: () => void } | undefined;
};
type Props = {
  ref: Ref<ManuscriptEditorHandle>;
  body: string;
  citations: ReadonlySet<number>;
  label: string;
  onChange: (body: string) => void;
  onFocus: () => void;
  onCitation: (number: number) => void;
  openSources: () => void;
  openGuide?: () => void;
  limitReached: () => void;
};

const formatting = [
  { name: 'Heading', icon: Heading3, active: 'heading', apply: (ed: Editor) => ed.chain().focus().toggleHeading({ level: 3 }).run() },
  { name: 'Bold', icon: Bold, active: 'bold', apply: (ed: Editor) => ed.chain().focus().toggleBold().run() },
  { name: 'Italic', icon: Italic, active: 'italic', apply: (ed: Editor) => ed.chain().focus().toggleItalic().run() },
  { name: 'Bulleted list', icon: List, active: 'bulletList', apply: (ed: Editor) => ed.chain().focus().toggleBulletList().run() },
  { name: 'Numbered list', icon: ListOrdered, active: 'orderedList', apply: (ed: Editor) => ed.chain().focus().toggleOrderedList().run() },
  { name: 'Quotation', icon: Quote, active: 'blockquote', apply: (ed: Editor) => ed.chain().focus().toggleBlockquote().run() },
];
const noCitations = new Set<number>();

function insertText(editor: Editor, source: string, citation: number | undefined, atEnd: boolean) {
  const content = manuscriptContent(source.replace(/\r\n/g, '\n'), citation ? new Set([citation]) : noCitations, true);
  const doc = editor.schema.nodeFromJSON(content);
  const transaction = editor.state.tr;
  if (atEnd) transaction.setSelection(Selection.atEnd(transaction.doc));
  return closeHistory(transaction.replaceSelection(Slice.maxOpen(doc.content)));
}

export function ManuscriptEditor({ ref, ...props }: Props) {
  const callbacks = useRef(props);
  useEffect(() => { callbacks.current = props; }, [props]);
  const lastSource = useRef(props.body);
  const hasFocused = useRef(false);
  const editor = useEditor({
    extensions: [...manuscriptExtensions, Extension.create({
      name: 'atlasManuscriptLimit',
      addProseMirrorPlugins() {
        return [new Plugin({ filterTransaction(transaction) {
          if (transaction.docChanged && manuscriptSource(transaction.doc.toJSON()).length > 20000) {
            queueMicrotask(() => callbacks.current.limitReached());
            return false;
          }
          return true;
        } })];
      },
    })],
    content: manuscriptContent(props.body, props.citations),
    injectCSS: false,
    enableInputRules: false,
    enablePasteRules: false,
    editorProps: {
      attributes: { 'aria-label': props.label, role: 'textbox', 'aria-multiline': 'true',
        'data-tour': props.label === 'Section draft' ? 'writing-draft' : '' },
      handlePaste(view, event) {
        const plain = event.clipboardData?.getData('text/plain');
        if (plain) {
          const doc = view.state.schema.nodeFromJSON(manuscriptContent(plain.replace(/\r\n/g, '\n'), noCitations, true));
          view.dispatch(closeHistory(view.state.tr.replaceSelection(Slice.maxOpen(doc.content))));
        }
        return true;
      },
      handleKeyDown(_view, event) {
        if ((event.ctrlKey || event.metaKey) && event.shiftKey && event.key.toLowerCase() === 'k') {
          callbacks.current.openSources();
          return true;
        }
        return false;
      },
    },
    onUpdate: ({ editor: current, transaction }) => {
      const source = manuscriptSource(current.getJSON());
      lastSource.current = source;
      if (!transaction.getMeta('atlas-insertion')) callbacks.current.onChange(source);
    },
    onFocus: () => { hasFocused.current = true; callbacks.current.onFocus(); },
  });
  useEffect(() => {
    if (editor && props.body !== lastSource.current) {
      lastSource.current = props.body;
      editor.commands.setContent(manuscriptContent(props.body, props.citations), { emitUpdate: false });
    }
  }, [editor, props.body, props.citations]);
  useImperativeHandle(ref, () => ({
    focus: () => { editor?.commands.focus(undefined, { scrollIntoView: false }); },
    prepareInsertion: (text, citation) => {
      if (!editor) return;
      const transaction = insertText(editor, text, citation, !hasFocused.current);
      const body = manuscriptSource(transaction.doc.toJSON());
      return { body, apply: () => editor.view.dispatch(transaction.setMeta('atlas-insertion', true)) };
    },
  }), [editor]);

  const state = useEditorState({ editor, selector: ({ editor: current }) => current && ({
    active: formatting.map(tool => current.isActive(tool.active)),
    undo: current.can().undo(), redo: current.can().redo(),
  }) });
  if (!editor) return null;
  return <>
    <div className="manuscript-format" role="group" aria-label="Manuscript formatting" data-tour="writing-format">
      <button type="button" className="text-button" data-tour="writing-citation" aria-keyshortcuts="Control+Shift+K Meta+Shift+K" onClick={props.openSources}>Cite</button>
      {formatting.map(({ name, icon: Icon, apply }, index) => <button key={name} type="button" className="icon-button"
        aria-label={name} title={name} aria-pressed={state?.active[index] ?? false} onMouseDown={event => event.preventDefault()}
        onClick={() => {
          editor.view.dispatch(closeHistory(editor.state.tr));
          apply(editor);
        }}><Icon size={18} aria-hidden="true" /></button>)}
      <button type="button" className="icon-button" aria-label="Undo edit" title="Undo edit" disabled={!state?.undo}
        onClick={() => editor.chain().focus().undo().run()}><Undo2 size={18} aria-hidden="true" /></button>
      <button type="button" className="icon-button" aria-label="Redo edit" title="Redo edit" disabled={!state?.redo}
        onClick={() => editor.chain().focus().redo().run()}><Redo2 size={18} aria-hidden="true" /></button>
      {props.openGuide && <button type="button" className="text-button manuscript-guide-trigger" onClick={props.openGuide}><BookOpen size={15} aria-hidden="true" />Writing guide</button>}
    </div>
    <EditorContent editor={editor} className="manuscript-canvas" onClick={event => {
      const button = event.target instanceof Element ? event.target.closest<HTMLButtonElement>('button[data-citation-number]') : null;
      if (button) props.onCitation(Number(button.dataset.citationNumber));
    }} />
  </>;
}
