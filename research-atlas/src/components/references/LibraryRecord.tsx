import {useStudyLabels} from '@/components/guided/studyLabels';
import { useRef, useState } from 'react';
import { useGuided } from '@/components/guided/context';
import { Link2 } from 'lucide-react';
import { paperSchema, type Paper } from '@/lib/model';
import { linkLibraryEntry, parseLibraryTags, updateLibraryEntry, type LibraryEntry, type LibraryLink } from '@/lib/atlas-library';
import { ConfirmRemoval } from '@/components/shared/ConfirmRemoval';
import { GuidedReading } from './GuidedReading';
import { External } from '@/components/shared/External';
import { RelatedDiscovery } from '@/components/discovery/RelatedDiscovery';
import { PaperImpact, PublicationIdentity } from '@/components/shared/publication/RankingControls';
import type { Props } from './atlas-library-props';
import { removeLibraryReferenceFiles } from '@/lib/storage';
import { LibraryPdf } from './LibraryPdf';
import { ReferenceMetadataEditor } from './ReferenceMetadataEditor';

export function LibraryRecord({ entry, projects, retained, onChangeRetained, onSaveLibraryPapers, activeProjectId, onFindPapers, onCreateProject, onChangeProjects, onOpenProject, notify }: Props & { entry: LibraryEntry }) {
  const studyLabel=useStudyLabels();
  const {active:guided,bn}=useGuided();
  const [preview,setPreview]=useState(false);
  const [linking,setLinking]=useState(false);
  const [details,setDetails]=useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const linkPanel=useRef<HTMLDivElement>(null);
  const [target, setTarget] = useState(activeProjectId);
  const savedTags = entry.tags.join(', ');
  const [tagDraft, setTagDraft] = useState<{ value: string; base: string } | null>(null);
  const [metadataTarget, setMetadataTarget] = useState<LibraryLink | null>(null);
  const metadataSummary = useRef<HTMLElement>(null);
  const tags = tagDraft?.value ?? savedTags;
  const tagsChanged = tagDraft !== null && tagDraft.base !== savedTags;
  const linkedIds = new Set(entry.links.map(link => link.projectId));
  const statuses = [...new Set(entry.links.map(link => link.paper.readingStatus ?? 'unread'))];
  const standalone = entry.links.length === 0;
  const readingStatus = standalone ? entry.paper.readingStatus ?? 'unread' : statuses.length === 1 ? statuses[0] : '';
  const activeProject = projects.find(project => project.id === activeProjectId);
  const metadataVaries = entry.links.some(link => ['title', 'authors', 'year', 'journal', 'publisher'].some(field => link.paper[field as keyof Paper] !== entry.paper[field as keyof Paper]));
  function apply(patch: Pick<Partial<Paper>, 'readingStatus' | 'tags'>) {
    try {
      if (standalone) {
        const paper = paperSchema.parse({ ...entry.paper, ...patch });
        onChangeRetained(retained.map(record => record.key === entry.key ? { ...record, paper } : record));
      } else {
        onChangeProjects(updateLibraryEntry(projects, entry.key, patch));
      }
      if(!guided)notify('Library organization updated.');
      return true;
    }
    catch (error) { notify(error instanceof Error ? error.message : 'Could not update this reference.'); return false; }
  }
  function closeMetadataEditor() {
    setMetadataTarget(null);
    metadataSummary.current?.focus();
  }
  const linkControl = <div className="library-link-control"><label className="field"><span>{studyLabel("Link reference to project")}</span><select value={target} onChange={event => setTarget(event.target.value)}><option value="">{studyLabel("Choose project")}</option>{projects.map(project => <option key={project.id} value={project.id}>{project.title}{linkedIds.has(project.id) ? (bn?' · যুক্ত আছে':' · already linked') : ''}</option>)}</select></label><button type="button" className="button secondary" disabled={!target || linkedIds.has(target)} onClick={() => { try { onChangeProjects(linkLibraryEntry(projects, entry, target)); if(!guided)notify('Reference linked. Screen it within the destination project before relying on it.'); } catch (error) { notify(error instanceof Error ? error.message : 'Could not link this reference.'); } }}><Link2 size={15} aria-hidden="true" />{studyLabel("Link reference")}</button></div>;
  return <article data-tour="library-entry" className="panel library-record" aria-label={(bn?'লাইব্রেরির লেখা · ':'Library reference: ')+entry.paper.title}>
    <button className="text-button" aria-pressed={entry.tags.includes('Favorite')} onClick={() => apply({
      tags: entry.tags.includes('Favorite') ? entry.tags.filter(tag => tag !== 'Favorite') : [...entry.tags, 'Favorite']
    })}>{entry.tags.includes('Favorite') ? (bn?'★ পছন্দে আছে':'★ Favorited') : (bn?'☆ পছন্দে রাখুন':'☆ Favorite')}</button>
    <div className="library-record-heading"><div><span className="eyebrow">{entry.paper.publicationDate ?? entry.paper.year ?? (bn?'তারিখ জানা নেই':'DATE UNKNOWN')}</span><h2>{entry.paper.title}</h2><p>{entry.paper.authors || (bn?'লেখকের নাম নেই':'Authors unavailable')}</p></div><span className="tag">{linkedIds.size}{bn?'টি প্রকল্প':linkedIds.size===1?' project':' projects'}</span></div>
    <PublicationIdentity title={entry.paper.journal} publisher={entry.paper.publisher} type={entry.paper.venueType} />
    {guided && <>
      <p>{entry.sources.join(' · ')}</p>
      {entry.paper.isRetracted && <p className="error">{bn?'উৎস অনুযায়ী লেখাটি প্রত্যাহার করা হয়েছে। প্রকাশকের বিজ্ঞপ্তি দেখুন।':'The source flags this paper as retracted. Check the publisher’s notice.'}</p>}
      <div className="button-row">
        <button className="button secondary" type="button" aria-expanded={preview} onClick={()=>setPreview(!preview)}>{bn?'সারাংশ দেখুন':'Preview'}</button>
        <button className="button" type="button" aria-expanded={linking} onClick={()=>setLinking(!linking)}>{bn?'আমার গবেষণায় ব্যবহার করুন':'Use in my research'}</button>
        <button className="text-button" type="button" aria-expanded={details} onClick={()=>setDetails(!details)}>{bn?'তথ্য ও অন্যান্য কাজ':'Details & tools'}</button>
      </div>
      {preview && <GuidedReading key={activeProjectId} entry={entry} project={activeProject} screen={onOpenProject} link={()=>{
        setLinking(true);
        requestAnimationFrame(()=>linkPanel.current?.focus());
      }}/>}
      {linking && <div tabIndex={-1} ref={linkPanel}>
        {entry.links.map((link,i)=><button className="text-button" type="button" key={i} onClick={()=>onOpenProject(link.projectId, link.paperId)}>{bn?'প্রকল্প খুলুন':'Open project'} · {link.projectTitle}</button>)}
        {projects.length>0 && linkControl}
        <button type="button" className="text-button" onClick={()=>onCreateProject(setTarget)}>{bn?'নতুন প্রকল্প তৈরি করুন':'Create project'}</button>
        <p>{bn?'যাত্রায় ব্যবহার করতে সাহিত্য ধাপে রাখা গবেষণাপত্র বেছে নিন।':'For Atlas Journey, choose Use saved papers in the Literature step.'} <a href="#primer">{bn?'অ্যাটলাস যাত্রা':'Atlas Journey'}</a></p>
      </div>}
      <RelatedDiscovery guided paper={entry.paper} project={activeProject} update={activeProject ? patch => onChangeProjects(projects.map(project => project.id === activeProject.id ? { ...project, ...patch } : project)) : undefined} notify={notify} onFindPapers={onFindPapers}/>
    </>}
    <div className="library-tools" hidden={guided && !details}>
    <PaperImpact paper={entry.paper} compact />
    <p className="muted">{bn?'উৎস':'Source'} · {entry.sources.join(' · ')}{entry.paper.doi ? ` · DOI ${entry.paper.doi}` : ` · Record ${entry.paper.id}`}</p>
    <div className="button-row"><External href={entry.paper.url}>{bn?'উৎস খুলুন':'Open source'}</External>{entry.paper.oa && entry.paper.oa !== entry.paper.url && <External href={entry.paper.oa}>{bn?'বিনামূল্যে পড়ুন':'Read open copy'}</External>}</div>
    <details><summary>{bn?'সংযুক্ত PDF':'PDF attachment'}</summary><LibraryPdf referenceKey={entry.key} manage onAttached={entry.key.startsWith('unidentified:') ? undefined : () => onSaveLibraryPapers([entry.paper])} /></details>
    {!standalone && <div className="library-project-links"><strong>{studyLabel("Screen this source in")}</strong>{[...linkedIds].map(id => { const link = entry.links.find(item => item.projectId === id)!; return <button type="button" className="text-button" key={id} onClick={() => onOpenProject(id, link.paperId)}>{studyLabel("Open")} {link.projectTitle}</button>; })}</div>}
    {!standalone && <details><summary ref={metadataSummary}>{studyLabel("Edit reference details")}</summary>
      {metadataTarget ? <ReferenceMetadataEditor link={metadataTarget} projects={projects} onCancel={closeMetadataEditor} onSave={items => {
        onChangeProjects(items);
        closeMetadataEditor();
        notify(`Reference details updated in ${metadataTarget.projectTitle}.`);
      }} /> : <div className="button-row">{entry.links.map((link, index) => <button type="button" className="button secondary" key={`${link.projectId}-${link.paperId}-${index}`} onClick={() => setMetadataTarget(link)}>{bn?'সম্পাদনা করুন · ':'Edit in '}{link.projectTitle}</button>)}</div>}
    </details>}
    <details><summary>{studyLabel("Organize this reference")}</summary><p>{bn?'পড়ার অবস্থা ও ট্যাগ সব যুক্ত কপিতে বদলাবে। প্রমাণ, নোট ও সিদ্ধান্ত প্রতিটি প্রকল্পে আলাদা থাকবে।':'Reading status and tags apply to all linked copies. Evidence, notes, and screening decisions remain specific to each project.'}</p>
      <div className="two-col"><label className="field"><span>{studyLabel("Reading status")}</span><select value={readingStatus} onChange={event => apply({ readingStatus: event.target.value as Paper['readingStatus'] })}>{readingStatus === '' && <option value="">{studyLabel("Different statuses across projects")}</option>}<option value="unread">{studyLabel("Unread")}</option><option value="reading">{studyLabel("Reading")}</option><option value="read">{studyLabel("Read")}</option></select></label>
      <div><label className="field"><span>{studyLabel("Tags, separated by commas")}</span><input value={tags} maxLength={1250} onChange={event => setTagDraft({ value: event.target.value, base: tagDraft?.base ?? savedTags })} placeholder="Methods, housing, Bangladesh" /></label><button type="button" className="button secondary small" disabled={tagsChanged} onClick={() => { if (apply({ tags: parseLibraryTags(tags) })) setTagDraft(null); }}>{studyLabel("Save tags")}</button>{tagsChanged && <p role="status">The saved tags changed while you were editing. Keep a copy of your draft before <button type="button" className="text-button" onClick={() => setTagDraft(null)}>{studyLabel("Load current tags")}</button>.</p>}</div></div>
      <h3>{studyLabel("Link to another project")}</h3><p>{bn?'প্রকল্পের তালিকায় শুধু লেখার পরিচিতি যোগ হবে। সিদ্ধান্ত ও নোট নতুন করে দেবেন।':'Copy bibliographic information into the project’s reference list. The new project starts with an unreviewed decision and empty evidence notes.'}</p>
      {!guided && linkControl}
      {standalone ? <button type="button" className="text-button danger" aria-haspopup="dialog" onClick={() => setConfirmRemove(true)}>{studyLabel("Remove from Library")}</button> : <><h3>{studyLabel("Project-specific records")}</h3>{metadataVaries && <p>Some linked copies contain different bibliographic values. Atlas displays one project copy above and retains each project’s original metadata below; it does not silently reconcile them.</p>}<ul>{entry.links.map((link, index) => <li key={`${link.projectId}-${link.paperId}-${index}`}><strong>{link.projectTitle}</strong>: {link.paper.decision} · {link.paper.evidenceClaims?.length ?? 0} evidence claims{link.paper.libraryLinkProvenance && <> · linked from {link.paper.libraryLinkProvenance.fromProjectTitle} on {new Date(link.paper.libraryLinkProvenance.linkedAt).toLocaleDateString()}</>}{metadataVaries && <p className="muted">{link.paper.title} · {link.paper.authors} · {link.paper.year ?? 'Year unknown'} · {link.paper.journal}</p>}</li>)}</ul></>}
    </details>
    {confirmRemove && <ConfirmRemoval title={bn?'লাইব্রেরি থেকে এই লেখাটি সরাবেন?':'Remove this Library reference?'} confirmLabel={bn?'লেখাটি সরান':'Remove reference'} onCancel={() => setConfirmRemove(false)} onConfirm={() => {
      void removeLibraryReferenceFiles(entry.key).then(() => {
        onChangeRetained(retained.filter(record => record.key !== entry.key));
        setConfirmRemove(false);
        if(!guided)notify('Reference removed from the Library.');
      }).catch(() => notify(bn?'লেখা ও PDF সরানো যায়নি।':'Could not remove the reference and its PDF attachment.'));
    }}><p>{entry.paper.title}</p><p>{bn?'সংরক্ষিত লেখা, সংযুক্ত PDF ও সব পৃষ্ঠার নোট মুছে যাবে।':'This removes the saved reference, its PDF attachment and all its page notes.'}</p></ConfirmRemoval>}
    {!guided && <div className="library-connections"><RelatedDiscovery paper={entry.paper} project={activeProject} update={activeProject ? patch => onChangeProjects(projects.map(project => project.id === activeProject.id ? { ...project, ...patch } : project)) : undefined} notify={notify} /></div>}
    </div>
  </article>;
}
