import { useRef, useState } from 'react';
import { FlaskConical, FolderOpen, Plus } from 'lucide-react';
import type { Project } from '@/lib/model';
import { AtlasDialog } from '@/components/shared/AtlasDialog';
import { ManuscriptEditor, type ManuscriptEditorHandle } from './ManuscriptEditor';

const none = new Set<number>();
export function ManuscriptEntry({ projects, close, create, select }: {
  projects: Project[]; close: () => void; create: () => void; select: (id: string) => void;
}) {
  const [demo, setDemo] = useState(false);
  const [selected, setSelected] = useState('');
  const [body, setBody] = useState('### Practice a research introduction\nExplain what you want to understand and why it matters.');
  const [notice, setNotice] = useState('');
  const editor = useRef<ManuscriptEditorHandle>(null);
  return <AtlasDialog title={demo ? 'Practice in Manuscript Studio' : 'Open Manuscript Studio'} sheet onClose={close}>
    {demo ? <>
      <p>Try the formatting tools in this sample document. Your practice text is discarded when you close it.</p>
      <ManuscriptEditor ref={editor} body={body} citations={none} label="Practice draft" onChange={setBody}
        onFocus={() => undefined} onCitation={() => undefined} limitReached={() => setNotice('The demo has reached its draft limit.')} />
      {notice && <p role="status">{notice}</p>}
    </> : <div className="manuscript-entry-actions">
      <button className="button" type="button" onClick={create} disabled={projects.length >= 100}><Plus size={18} aria-hidden="true" />Create a project</button>
      {projects.length > 0 && <div>
        <label className="field"><span>Choose a saved project</span><select value={selected} onChange={event => setSelected(event.target.value)}>
          <option value="">Choose a project</option>{projects.map(project => <option key={project.id} value={project.id}>{project.title}</option>)}
        </select></label>
        <button className="button secondary" type="button" disabled={!selected} onClick={() => select(selected)}><FolderOpen size={18} aria-hidden="true" />Open selected manuscript</button>
      </div>}
      <button className="button secondary" type="button" onClick={() => setDemo(true)}><FlaskConical size={18} aria-hidden="true" />Try a private demo</button>
    </div>}
  </AtlasDialog>;
}
