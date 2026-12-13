import { useRef, useState } from 'react';
import type { Project } from '@/lib/model';
import { changeWritingBody, type WritingSectionId, type WritingTarget } from '@/lib/writing-studio';
import { type ManuscriptEditorHandle } from './ManuscriptEditor';

export function useDraftEditor(project: Project, update: (patch: Partial<Project>) => void, setNotice: (message: string) => void, mobile: boolean, setShowDesk: (show: boolean) => void) {
  const [sectionId, setSectionId] = useState<WritingSectionId>('introduction');
  const [showLegacy, setShowLegacy] = useState(Boolean(project.manuscript.trim()));
  const [showAllLinks, setShowAllLinks] = useState(false);
  const [target, setTarget] = useState<WritingTarget>('introduction');
  const editor = useRef<ManuscriptEditorHandle>(null), legacyEditor = useRef<ManuscriptEditorHandle>(null);
  function focusDraft() {
    if (mobile) setShowDesk(false);
    requestAnimationFrame(() => (target === 'legacy' ? legacyEditor.current : editor.current)?.focus());
  }
  function insertText(text: string) {
    try {
      const insertion = (target === 'legacy' ? legacyEditor.current : editor.current)?.prepareInsertion(text);
      if (!insertion) return;
      update(changeWritingBody(project, target, insertion.body)); setNotice('');
      insertion.apply();
      focusDraft();
    } catch (error) { setNotice(error instanceof Error ? error.message : 'The text could not be inserted.'); }
  }
  function openSection(id: WritingTarget) {
    if (id === 'legacy') { setShowLegacy(true); setTarget('legacy'); requestAnimationFrame(() => legacyEditor.current?.focus()); }
    else {
      setSectionId(id); setTarget(id); setShowAllLinks(false);
      requestAnimationFrame(() => {
        document.getElementById('draft-' + id)?.scrollIntoView({ block: 'start' });
        editor.current?.focus();
      });
    }
  }
  return {
    sectionId, setSectionId, showLegacy, setShowLegacy, showAllLinks, setShowAllLinks, target, setTarget,
    editor, legacyEditor, focusDraft, insertText, openSection
  };
}
