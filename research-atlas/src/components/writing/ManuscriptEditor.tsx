import './writing-studio.css';
import { useLayoutEffect, useImperativeHandle, useRef, useState, type Ref } from 'react';
import { EditorContent, useEditor, useEditorState } from '@tiptap/react';
import { Slice } from '@tiptap/pm/model';
import { Plugin, Selection, TextSelection, type Transaction } from '@tiptap/pm/state';
import { closeHistory } from '@tiptap/pm/history';
import { Extension, type Editor } from '@tiptap/core';
import { Bold, BookOpen, Heading3, Heading4, Italic, List, ListOrdered, Quote, Redo2, Table2, Terminal, Undo2 } from 'lucide-react';
import { AtlasDialog } from '@/components/shared/AtlasDialog';
import { manuscriptContent, manuscriptExtensions, manuscriptSource } from './manuscript-editor-content';
import type { TableAlignment } from '@/lib/manuscript-table';

export type ManuscriptEditorHandle = {
  focus: () => void;
  prepareInsertion: (text: string, citations?: ReadonlySet<number>) => { body: string; apply: () => void } | undefined;
  prepareCitationEdit: (position: number, original: string, marker: string) => { body: string; apply: () => void } | undefined;
};
type ResearchCommand = 'cite' | 'paper' | 'evidence' | 'note' | 'guide' | 'review';
type Props = {
  ref: Ref<ManuscriptEditorHandle>;
  body: string;
  citations: ReadonlySet<number>;
  label: string;
  active?: boolean;
  onChange: (body: string) => void;
  onFocus: () => void;
  onCitation: (marker: string, position: number | undefined) => void;
  openSources?: () => void;
  openGuide?: () => void;
  onCommand?: (command: ResearchCommand) => void;
  onEditorNotice?: (message: string) => void;
  limitReached: () => void;
};

const formattingGroups = [
  { label: 'Heading style', tools: [
    { name: 'Nested heading', icon: Heading4, active: 'heading', apply: (ed: Editor) => ed.chain().focus().toggleHeading({level: 4}).run() },
    { name: 'Heading', icon: Heading3, active: 'heading', apply: (ed: Editor) => ed.chain().focus().toggleHeading({ level: 3 }).run() },
  ] },
  { label: 'Text emphasis', tools: [
    { name: 'Bold', icon: Bold, active: 'bold', apply: (ed: Editor) => ed.chain().focus().toggleBold().run() },
    { name: 'Italic', icon: Italic, active: 'italic', apply: (ed: Editor) => ed.chain().focus().toggleItalic().run() },
  ] },
  { label: 'Paragraph structure', tools: [
    { name: 'Bulleted list', icon: List, active: 'bulletList', apply: (ed: Editor) => ed.chain().focus().toggleBulletList().run() },
    { name: 'Numbered list', icon: ListOrdered, active: 'orderedList', apply: (ed: Editor) => ed.chain().focus().toggleOrderedList().run() },
    { name: 'Quotation', icon: Quote, active: 'blockquote', apply: (ed: Editor) => ed.chain().focus().toggleBlockquote().run() },
  ] },
];
const noCitations = new Set<number>();

function tableSelection(editor: Editor) {
  const { $from } = editor.state.selection;
  for (let depth = $from.depth; depth >= 1; depth--) {
    if ($from.node(depth).type.name === 'table') {
      return { table: $from.node(depth), position: $from.before(depth), column: $from.index(depth + 1) };
    }
  }
}

function insertText(editor: Editor, source: string, citations: ReadonlySet<number>, atEnd: boolean) {
  const content = manuscriptContent(source.replace(/\r\n/g, '\n'), citations, true);
  const doc = editor.schema.nodeFromJSON(content);
  const transaction = editor.state.tr;
  if (atEnd) transaction.setSelection(Selection.atEnd(transaction.doc));
  return closeHistory(transaction.replaceSelection(Slice.maxOpen(doc.content)));
}

export function ManuscriptEditor({ ref, ...props }: Props) {
  const callbacks = useRef(props);
  useLayoutEffect(() => { callbacks.current = props; }, [props]);
  const lastSource = useRef(props.body);
  const hasFocused = useRef(false);
  const [commands, setCommands] = useState(false);
  const [query, setQuery] = useState('');
  function openCommands() { setQuery(''); setCommands(true); }
  const editor = useEditor({
    extensions: [...manuscriptExtensions, Extension.create({
      name: 'atlasManuscriptLimit',
      addProseMirrorPlugins() {
        return [new Plugin({ filterTransaction(transaction) {
          if (!transaction.docChanged) return true;
          if (manuscriptSource(transaction.doc.toJSON()).length > 20000) {
            queueMicrotask(() => callbacks.current.limitReached());
            return false;
          }
          let oversized = false;
          transaction.doc.descendants(node => {
            if (node.type.name === 'table' && (node.childCount > 40 || (node.firstChild?.childCount ?? 0) > 12)) oversized = true;
          });
          if (oversized) {
            queueMicrotask(() => callbacks.current.onEditorNotice?.('A table can contain up to 40 rows and 12 columns.'));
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
          if (view.state.selection.$from.parent.type.name === 'paragraph' && /[\r\n]/.test(plain)
              && Array.from({ length: view.state.selection.$from.depth }, (_, i) => view.state.selection.$from.node(i + 1))
                .some(node => node.type.name === 'table')) {
            callbacks.current.onEditorNotice?.('Paste one line at a time into table cells.');
            return true;
          }
          const doc = view.state.schema.nodeFromJSON(manuscriptContent(plain.replace(/\r\n/g, '\n'), noCitations, true));
          view.dispatch(closeHistory(view.state.tr.replaceSelection(Slice.maxOpen(doc.content))));
        }
        return true;
      },
      handleKeyDown(view, event) {
        const selection = view.state.selection;
        if (!event.isComposing && event.key === '/' && selection.empty && selection.$from.parent.type.name === 'paragraph' && !selection.$from.parent.textContent) {
          openCommands();
          return true;
        }
        if ((event.ctrlKey || event.metaKey) && event.shiftKey && event.key.toLowerCase() === 'k') {
          if (!callbacks.current.openSources) return false;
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
  // Apply external revisions before the next input event. A deferred sync can
  // otherwise replace a newer keystroke with the previous render's body.
  useLayoutEffect(() => {
    if (editor && props.body !== lastSource.current) {
      lastSource.current = props.body;
      editor.commands.setContent(manuscriptContent(props.body, props.citations), { emitUpdate: false });
    }
  }, [editor, props.body, props.citations]);
  useImperativeHandle(ref, () => ({
    focus: () => { editor?.commands.focus(undefined, { scrollIntoView: false }); },
    prepareInsertion: (text, citations = noCitations) => {
      if (!editor) return;
      const transaction = insertText(editor, text, citations, !hasFocused.current);
      const body = manuscriptSource(transaction.doc.toJSON());
      return { body, apply: () => editor.view.dispatch(transaction.setMeta('atlas-insertion', true)) };
    },
    prepareCitationEdit: (position, original, marker) => {
      if (!editor) return;
      const node = editor.state.doc.nodeAt(position);
      if (node?.type.name !== 'atlasCitation' || node.attrs.marker !== original) return;
      const transaction = closeHistory(editor.state.tr.setNodeMarkup(position, undefined, { marker }, node.marks));
      return { body: manuscriptSource(transaction.doc.toJSON()), apply: () => editor.view.dispatch(transaction.setMeta('atlas-insertion', true)) };
    },
  }), [editor]);

  const state = useEditorState({ editor, selector: ({ editor: current }) => current && ({
    active: formattingGroups.flatMap(group => group.tools.filter(tool => tool.active === 'heading' ? current.isActive('heading', { level: tool.name === 'Heading' ? 3 : 4 }) : current.isActive(tool.active)).map(tool => tool.name)),
    undo: current.can().undo(), redo: current.can().redo(), table: current.isActive('table'),
    alignment: (() => {
      const selected = tableSelection(current);
      return selected ? selected.table.firstChild?.maybeChild(selected.column)?.attrs.atlasAlignment ?? '' : '';
    })(),
  }) });
  if (!editor) return null;
  function insertTable() {
    editor.chain().focus().insertTable({ rows: 3, cols: 2, withHeaderRow: true }).run();
  }
  function alignColumn(alignment: TableAlignment) {
    const selected = tableSelection(editor!);
    if (!selected) return;
    const { table, position, column } = selected;
    const { tr } = editor!.state;
    table.forEach((row, rowOffset) => row.forEach((cell, cellOffset, index) => {
      if (index === column) tr.setNodeMarkup(position + rowOffset + cellOffset + 2, undefined, { ...cell.attrs, atlasAlignment: alignment });
    }));
    editor!.view.dispatch(closeHistory(tr));
    editor!.view.focus();
  }
  function moveTableCursor(transaction: Transaction, position: number) {
    const { view } = editor!;
    view.dispatch(closeHistory(transaction.setSelection(TextSelection.create(transaction.doc, position)).scrollIntoView()));
    view.focus();
  }
  function addCaption() {
    const selected = tableSelection(editor!);
    if (!selected) return;
    const { position } = selected;
    const { doc, schema, tr } = editor!.state;
    let number = 1;
    doc.nodesBetween(0, position, node => { if (node.type.name === 'table') number++; });
    const prefix = 'Table ' + number + '. ';
    const previous = doc.resolve(position).nodeBefore;
    if (previous && /^Table \d+\./.test(previous.textContent)) {
      moveTableCursor(tr, position - 1);
    } else {
      tr.insert(position, schema.nodes.paragraph.create(null, schema.text(prefix)));
      moveTableCursor(tr, position + prefix.length + 1);
    }
  }
  function writeAfterTable() {
    const selected = tableSelection(editor!);
    if (!selected) return;
    const { tr, schema } = editor!.state;
    const end = selected.position + selected.table.nodeSize;
    const following = tr.doc.nodeAt(end);
    if (!following?.type.isTextblock) tr.insert(end, schema.nodes.paragraph.create());
    moveTableCursor(tr, end + 1);
  }
  const researchCommands = [
    ['cite', 'Cite saved sources'], ['paper', 'Find papers'], ['evidence', 'Browse evidence'],
    ['note', 'Open research notes'], ['guide', 'Open Writing Mentor'], ['review', 'Review manuscript'],
  ] as const;
  const commandsList = [
    ...(props.onCommand ? researchCommands.map(([name, label]) => ({ name, label, act: () => props.onCommand?.(name) })) : []),
    ...(!state?.table ? [{ name: 'table', label: 'Insert a table', act: insertTable }] : []),
    { name: '/', label: 'Type a slash', act: () => editor.chain().focus().insertContent('/').run() },
  ].filter(item => (item.name + ' ' + item.label).toLowerCase().includes(query.trim().replace(/^\//, '').toLowerCase()));
  function runCommand(act: () => void) {
    setCommands(false);
    requestAnimationFrame(act);
  }
  return <>
    {props.active !== false && <><div className="manuscript-format" role="group" aria-label="Manuscript formatting" tabIndex={0} data-tour="writing-format">
      {props.openSources && <div className="manuscript-format-group" role="group" aria-label="Citations">
        <button type="button" className="button secondary small" data-tour="writing-citation" aria-keyshortcuts="Control+Shift+K Meta+Shift+K" onClick={props.openSources}>Cite</button>
      </div>}
      {formattingGroups.map(({ label, tools }) => <div key={label} className="manuscript-format-group" role="group" aria-label={label}>
        {tools.map(({ name, icon: Icon, apply }) => <button key={name} type="button" className="icon-button"
          aria-label={name} title={name} aria-pressed={state?.active.includes(name) ?? false} disabled={state?.table && name !== 'Bold' && name !== 'Italic'} onMouseDown={event => event.preventDefault()}
          onClick={() => {
            editor.view.dispatch(closeHistory(editor.state.tr));
            apply(editor);
          }}><Icon size={18} aria-hidden="true" /></button>)}
      </div>)}
      <div className="manuscript-format-group" role="group" aria-label="Edit history">
        <button type="button" className="icon-button" aria-label="Undo edit" title="Undo edit" disabled={!state?.undo}
          onClick={() => editor.chain().focus().undo().run()}><Undo2 size={18} aria-hidden="true" /></button>
        <button type="button" className="icon-button" aria-label="Redo edit" title="Redo edit" disabled={!state?.redo}
          onClick={() => editor.chain().focus().redo().run()}><Redo2 size={18} aria-hidden="true" /></button>
      </div>
      <div className="manuscript-format-group" role="group" aria-label="Document tools">
        <button type="button" className="icon-button" title="Insert table" aria-label="Insert table" disabled={state?.table} onClick={insertTable}><Table2 size={18} aria-hidden="true" /></button>
        <button type="button" className="icon-button" title="Writing commands" aria-label="Writing commands" data-tour="writing-commands" aria-haspopup="dialog" onClick={openCommands}><Terminal size={18} aria-hidden="true" /></button>
        {props.openGuide && <button type="button" className="button secondary small manuscript-guide-trigger" onClick={props.openGuide}><BookOpen size={15} aria-hidden="true" />Writing guide</button>}
      </div>
    </div>
    <small className="manuscript-format-hint">Swipe or scroll for more formatting tools <span aria-hidden="true">↔</span></small></>}
    {props.active !== false && state?.table && <div role="group" aria-label="Table editing" className="manuscript-table-actions button-row"
      onMouseDown={event => { if (event.target instanceof Element && event.target.closest('button')) event.preventDefault(); }}>
      <button type="button" className="button secondary small" onClick={() => editor.chain().focus().addRowAfter().run()}>Add row</button>
      <button type="button" className="button secondary small" onClick={() => editor.chain().focus().addColumnAfter().run()}>Add column</button>
      <button type="button" className="button secondary small" onClick={addCaption}>Table caption</button>
      <button type="button" className="button secondary small" onClick={writeAfterTable}>Write after table</button>
      <button type="button" className="button secondary small" onClick={() => editor.chain().focus().deleteRow().run()}>Delete row</button>
      <button type="button" className="button secondary small" onClick={() => editor.chain().focus().deleteColumn().run()}>Delete column</button>
      <button type="button" className="button secondary small" onClick={() => editor.chain().focus().deleteTable().run()}>Delete table</button>
      <label>Column alignment <select value={state.alignment} onChange={event => alignColumn((event.target.value || null) as TableAlignment)}>
        <option value="">Default</option><option value="left">Left</option><option value="center">Center</option><option value="right">Right</option>
      </select></label>
    </div>}
    <EditorContent editor={editor} className="manuscript-canvas" onClick={event => {
      const button = event.target instanceof Element ? event.target.closest<HTMLButtonElement>('button[data-citation-marker]') : null;
      if (button?.dataset.citationMarker) {
        const marker = button.dataset.citationMarker;
        const offset = editor.view.posAtDOM(button, 0);
        const position = [offset, offset - 1].filter(pos => pos >= 0)
          .find(pos => editor.state.doc.nodeAt(pos)?.attrs.marker === marker && editor.view.nodeDOM(pos) === button);
        props.onCitation(marker, position);
      }
    }} />
    {commands && <AtlasDialog title="Writing commands" sheet onClose={() => setCommands(false)}>
      <label className="field"><span>Find a command</span><input type="search" data-initial-focus value={query}
        placeholder="Try table, cite or note" onChange={event => setQuery(event.target.value)} onKeyDown={event => {
          if (event.key === 'Enter' && commandsList[0]) { event.preventDefault(); runCommand(commandsList[0].act); }
        }} /></label>
      <ul className="manuscript-command-list">{commandsList.map(item => <li key={item.name}>
        <button type="button" className="button secondary" onClick={() => runCommand(item.act)}><code>{item.name === '/' ? '/' : '/' + item.name}</code>{item.label}</button>
      </li>)}</ul>
      {!commandsList.length && <p>No commands match.</p>}
    </AtlasDialog>}
  </>;
}
