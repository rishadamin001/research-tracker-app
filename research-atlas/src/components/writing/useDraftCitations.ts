import { useState } from 'react';
import type { Project } from '@/lib/model';
import { changeWritingBody, linkWritingEvidence, prepareWritingCitationGroup, type WritingTarget } from '@/lib/writing-studio';
import { type CitationChoice } from './CitationGroupDialog';
import { type ManuscriptEditorHandle } from './ManuscriptEditor';
import type { useDraftEditor } from './useDraftEditor';

type CitationAnchor = { marker: string; position?: number; target: WritingTarget };

export function useDraftCitations(
  { target, editor, legacyEditor, focusDraft }: ReturnType<typeof useDraftEditor>,
  project: Project, update: (patch: Partial<Project>) => void, setNotice: (message: string) => void,
  paperId: string, claimId: string,
) {
  const [citationDetail, setCitationDetail] = useState<CitationAnchor>();
  const [editCitation, setEditCitation] = useState<CitationAnchor>();
  const [showCitationGroup, setShowCitationGroup] = useState(false);
  function insert(withEvidence: boolean, source = paperId, evidence = claimId) {
    try {
      const field = target === 'legacy' ? legacyEditor.current : editor.current;
      let insertion: ReturnType<ManuscriptEditorHandle['prepareInsertion']>;
      const result = linkWritingEvidence(project, target, source, withEvidence ? evidence : undefined, undefined, undefined, undefined, (text, citation) => {
        insertion = field?.prepareInsertion(text, new Set([citation.number]));
        if (!insertion) throw Error('Open a manuscript section before inserting a citation.');
        return insertion.body;
      });
      update(result.patch);
      insertion!.apply();
      setNotice(withEvidence ? 'Source summary and citation inserted. The evidence location and review snapshot are linked below.' : 'Numbered citation inserted and its bibliography record saved.');
      focusDraft();
    } catch (error) { setNotice(error instanceof Error ? error.message : 'The insertion could not be completed.'); }
  }
  function insertCitationGroup(items: CitationChoice[]) {
    const group = prepareWritingCitationGroup(project, items);
    const destination = editCitation?.target ?? target;
    const field = destination === 'legacy' ? legacyEditor.current : editor.current;
    const insertion = editCitation && editCitation.position !== undefined
      ? field?.prepareCitationEdit(editCitation.position, editCitation.marker, group.marker)
      : field?.prepareInsertion(group.marker, group.numbers);
    if (!insertion) throw Error('The citation position changed. Reopen the citation before editing it.');
    const patch = changeWritingBody({ ...project, writingStudio: group.writingStudio }, destination, insertion.body);
    update({ writingStudio: group.writingStudio, ...patch });
    insertion.apply();
    setShowCitationGroup(false);
    setNotice(editCitation ? 'Citation updated.' : 'Citation group inserted. Each source retains its own bibliography record.');
    setEditCitation(undefined);
    focusDraft();
  }
  return {
    citationDetail, setCitationDetail, editCitation, setEditCitation, showCitationGroup,
    setShowCitationGroup, insert, insertCitationGroup
  };
}
