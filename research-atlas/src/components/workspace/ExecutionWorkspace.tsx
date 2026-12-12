import { WritingStudio, WritingLoadBoundary } from '@/components/writing/WritingLoader';
import type { Props } from './execution-workspace-types';
import { DataWorkspace } from '@/components/planning/DataWorkspace';
import { PublicationWorkspace } from '@/components/publishing/PublicationWorkspace';

export function ExecutionWorkspace({ project, update, mode, interfaceMode, initialSelection, defaultCitation, onNote, saveState, onEditingChange, headerTools }: Props) {
  switch (mode) {
    case 'data': return <DataWorkspace project={project} update={update} interfaceMode={interfaceMode} />;
    case 'writing': return <WritingLoadBoundary><WritingStudio defaultCitation={defaultCitation} key={`${project.id}-${initialSelection?.paperId ?? ''}-${initialSelection?.claimId ?? ''}`} project={project} update={update} interfaceMode={interfaceMode} initialSelection={initialSelection} onNote={onNote} saveState={saveState} onEditingChange={onEditingChange} headerTools={headerTools} /></WritingLoadBoundary>;
    case 'publication': return <PublicationWorkspace key={project.id} project={project} update={update} />;
  }
}
