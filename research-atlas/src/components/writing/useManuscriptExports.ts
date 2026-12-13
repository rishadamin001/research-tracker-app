import { useState } from 'react';
import type { Project } from '@/lib/model';
import { styledManuscriptMarkdown } from '@/lib/csl-bibliography';
import { manuscriptDocx } from '@/lib/writing-docx';
import { manuscriptMarkdown } from '@/lib/writing-studio';

export function useManuscriptExports(project: Project, manuscriptTitle: string, docxStyle: NonNullable<Project['writingStudio']>['citationStyle'] & string) {
  const [preview, setPreview] = useState<string>();
  const [includeEvidenceAppendix, setIncludeEvidenceAppendix] = useState(false);
  const [docxError, setDocxError] = useState('');
  function exportMarkdown() {
    return docxStyle === 'draft' ? manuscriptMarkdown(project, undefined, includeEvidenceAppendix) : styledManuscriptMarkdown(project, docxStyle, includeEvidenceAppendix);
  }
  function exportDocx() {
    setDocxError('');
    try {
      const bytes = manuscriptDocx(manuscriptTitle, exportMarkdown());
      const url = URL.createObjectURL(new Blob([bytes.slice().buffer], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }));
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = 'manuscript-draft.docx';
      anchor.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      setDocxError(error instanceof Error ? error.message : 'Could not export the Word draft.');
    }
  }
  function focusExports() {
    const heading = document.getElementById('writing-exports');
    heading?.focus();
    heading?.scrollIntoView({ block: 'center' });
  }
  function openPreview() {
    try { setPreview(exportMarkdown()); setDocxError(''); }
    catch (error) { setDocxError(error instanceof Error ? error.message : 'Could not preview the manuscript.'); }
  }
  return {
    preview, setPreview, includeEvidenceAppendix, setIncludeEvidenceAppendix, docxError, setDocxError,
    exportMarkdown, exportDocx, focusExports, openPreview
  };
}
