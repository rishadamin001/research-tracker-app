import {useMemo,useRef,useState} from 'react';
import {ArrowLeft,BookMarked,BookOpen,Download,FolderPlus,Import,PenLine,Plus,Quote,Trash2} from 'lucide-react';
import type {Project} from '@/lib/model';
import type {RetainedReference} from '@/lib/atlas-library';
import {emptyManager,referenceManagerSchema,type Reference,type ReferenceManager as Manager} from '@/lib/reference-manager';
import {correct,detailFields,duplicateIndex,fieldLabels,nameText,needsReview,referenceLabels,referenceList,type ReferenceRow} from '@/lib/reference-list';
import {referenceStyles,type ReferenceOptions} from '@/lib/reference-csl';
import {AtlasDialog} from '../shared/AtlasDialog';
import {EditReference} from './EditReference';
import {ImportReferences} from './ImportReferences';
import {Comparison,ExportReferences,LearnCitations,Preview,StylePicker} from './CitationTools';
import './references.css';

type Props={manager?:Manager;projects:Project[];retained:RetainedReference[];disabled:boolean;save:(next:Manager)=>boolean;back:()=>void};
type Panel='library'|'details'|'preview';
type Dialog='edit'|'add'|'import'|'style'|'compare'|'learn'|'export'|'collection'|'remove'|'delete-collection';
const summary=(r:Reference)=>[r.authors[0]&&nameText(r.authors[0]),r.date,referenceLabels[r.type]].filter(Boolean).join(' · ');

export default function ReferenceManager({manager=emptyManager,projects,retained,disabled,save,back}:Props){
  const [query,search]=useState('');
  const [limit,more]=useState(50);
  const [scope,filter]=useState('all');
  const [key,focus]=useState('');
  const [selected,select]=useState<string[]>([]);
  const [panel,show]=useState<Panel>('library');
  const [dialog,open]=useState<Dialog>();
  const [draft,review]=useState<{item?:Reference;raw?:string}>();
  const [style,setStyle]=useState('apa');
  const [options,setOptions]=useState<ReferenceOptions>({});
  const [narrative,setMode]=useState(false);
  const [error,report]=useState('');
  const [collection,choose]=useState('');
  const [name,rename]=useState('');
  const workspace=useRef<HTMLDivElement>(null);
  const rows=useMemo(()=>referenceList(projects,retained,manager),[manager,projects,retained]);
  const all=useMemo(()=>rows.map(r=>r.item),[rows]);
  const byKey=useMemo(()=>new Map(rows.map(r=>[r.item.id,r])),[rows]);
  const duplicates=useMemo(()=>duplicateIndex(all),[all]);
  const group=manager.collections.find(c=>'collection:'+c.id===scope);
  const filtered=useMemo(()=>group?group.keys.flatMap(id=>byKey.get(id)??[]):rows.filter(r=>{
    if(scope==='all')return true;
    if(scope==='standalone')return !r.original;
    if(scope==='linked')return !!r.original;
    if(scope==='review')return needsReview(r.item).length>0;
    return r.projects.some(id=>'project:'+id===scope);
  }),[group,byKey,scope,rows]);
  const visible=useMemo(()=>!query.trim()?filtered:filtered.filter(({item:i})=>
    [i.title,i.journal,i.date,i.doi,i.isbn,i.pmid,...i.authors.map(nameText),...i.editors?.map(nameText)??[]].join(' ').toLowerCase().includes(query.trim().toLowerCase())
  ),[filtered,query]);
  const current=visible.find(r=>r.item.id===key)??visible[0];
  const item=current?.item;
  const items=useMemo(()=>selected.length?selected.flatMap(id=>byKey.get(id)?.item??[]):item?[item]:[],[byKey,item,selected]);
  const output={items,options,narrative,style};
  const styleName=referenceStyles.find(s=>s.id===style)!.name;
  function close(){open(undefined);review(undefined);report('')}
  function switchScope(value:string){
    filter(value);focus('');select([]);search('');more(50);
  }
  function move(to:Panel){
    show(to);
    requestAnimationFrame(()=>{
      const target=workspace.current?.querySelector<HTMLElement>('[data-region="'+to+'"]');
      if(target&&target.offsetWidth){target.focus({preventScroll:true});if(target.getBoundingClientRect().top<60||target.getBoundingClientRect().top>window.innerHeight-200)target.scrollIntoView({block:'start'})}
    });
  }
  function commit(value:Manager){
    const parsed=referenceManagerSchema.safeParse(value);
    if(disabled||!parsed.success||!save(parsed.data)){report('Check storage and collection limits. No changes made.');return false}
    close();return true;
  }
  function add(incoming:Reference[]){
    if(!commit({...manager,standalone:[...incoming,...manager.standalone]}))return false;
    switchScope('all');focus('standalone:'+incoming[0].id);move('details');return true;
  }
  function remove(row:ReferenceRow){
    const id=row.item.id;
    const value={...manager,standalone:manager.standalone.filter(i=>'standalone:'+i.id!==id),
      collections:manager.collections.map(c=>({...c,keys:c.keys.filter(k=>k!==id)}))};
    if(commit(value)){select(selected.filter(k=>k!==id));focus('');move('library')}
  }
  function organize(){
    if(!collection&&(!name.trim()||manager.collections.some(c=>c.name.toLowerCase()===name.trim().toLowerCase()))){
      report('Enter a distinct collection name.');return;
    }
    const keys=items.map(i=>i.id);
    const id=collection||crypto.randomUUID();
    const collections=collection?manager.collections.map(c=>c.id===id?{...c,keys:[...new Set([...c.keys,...keys])]}:c):
      [...manager.collections,{id,name:name.trim(),keys}];
    if(commit({...manager,collections})){switchScope('collection:'+id);move('library')}
  }
  const missing=item?needsReview(item):[];
  return <section className="rm" aria-label="Reference Manager">
    <button className="text-button" onClick={back}><ArrowLeft size={16}/>Toolbar</button>
    <div className="rm-row rm-top"><h1>Reference Manager</h1>
      <button className="text-button" onClick={()=>open('learn')}><BookOpen size={16}/>Understand citations</button></div>
    <div className="rm-row rm-actions">
      <button className="button" disabled={disabled} onClick={()=>open('add')}><Plus size={16}/>Add reference</button>
      <button className="button secondary" disabled={disabled} onClick={()=>open('import')}><Import size={16}/>Import</button>
      <button className="button secondary" onClick={()=>open('style')}><Quote size={16}/>Citation style · {styleName}</button>
      <button className="button secondary" disabled={!items.length&&!filtered.length} onClick={()=>open('export')}><Download size={16}/>Export</button>
    </div>
    <div className="rm-switch">{(['library','details','preview'] as const).map((id,i)=>
      <button key={id} className="button secondary" aria-pressed={panel===id} onClick={()=>move(id)}>{['Library','Details','Preview'][i]}</button>)}</div>
    <div className="rm-grid" data-panel={panel} ref={workspace}>
      <section data-region="library" tabIndex={-1} aria-label="Reference library">
        <h2>Reference library</h2>
        <input aria-label="Search references" type="search" placeholder="Title, author or identifier" value={query} onChange={e=>{search(e.target.value);more(50)}}/>
        <select aria-label="Filter references" value={scope} onChange={e=>switchScope(e.target.value)}>
          <option value="all">All references</option><option value="linked">Atlas Library</option><option value="standalone">Standalone</option><option value="review">Missing metadata</option>
          {!!manager.collections.length&&<optgroup label="Collections">{manager.collections.map(c=><option value={'collection:'+c.id} key={c.id}>{c.name}</option>)}</optgroup>}
          {!!projects.length&&<optgroup label="Projects">{projects.map(p=><option key={p.id} value={'project:'+p.id}>{p.title}</option>)}</optgroup>}
        </select>
        <div className="rm-row">
          <button className="text-button" disabled={disabled||!items.length} onClick={()=>{choose('');rename('');open('collection')}}><FolderPlus size={16}/>Add to collection</button>
          {group&&<button className="text-button" disabled={disabled} onClick={()=>open('delete-collection')}>Delete collection</button>}
        </div>
        {selected.length>0&&<button className="text-button" onClick={()=>select([])}>Clear selection ({items.length})</button>}
        <div className="rm-list">{visible.slice(0,limit).map(({item:r})=><div key={r.id} className="rm-record" data-current={item?.id===r.id}>
          <input type="checkbox" aria-label={'Select '+r.title} checked={selected.includes(r.id)} onChange={e=>select(e.target.checked?[...selected,r.id]:selected.filter(id=>id!==r.id))}/>
          <button className="rm-item" aria-current={item?.id===r.id} onClick={()=>{focus(r.id);move('details')}}>
            <strong>{r.title||'Missing title'}</strong><small>{summary(r)}</small>
          </button>
        </div>)}</div>
        {visible.length>limit&&<button className="text-button" onClick={()=>more(limit+50)}>Show more references</button>}
        {!visible.length&&<p>{rows.length?'No matches. Try another filter.':'Your Atlas Library papers appear here. Add a source or import a bibliography to begin.'}</p>}
      </section>
      <section data-region="details" aria-label="Reference details" tabIndex={-1}>
        <h2>Reference details</h2>
        {item?<><small>{current.original?'Atlas Library':'Standalone'} · {referenceLabels[item.type]}</small>
          <h3>{item.title||'Missing title'}</h3>
          <div className="rm-row">
            <button className="text-button" disabled={disabled} onClick={()=>open('edit')}><PenLine size={15}/>Edit details</button>
            {!current.original&&<button className="text-button" disabled={disabled} onClick={()=>open('remove')}><Trash2 size={15}/>Remove</button>}
            {group&&<button className="text-button" disabled={disabled} onClick={()=>{
              if(commit({...manager,collections:manager.collections.map(c=>c===group?{...c,keys:c.keys.filter(k=>k!==item.id)}:c)}))select(selected.filter(id=>id!==item.id));
            }}>Remove from collection</button>}
          </div>
          {!!missing.length&&<div className="rm-warning"><strong>Missing metadata</strong> · {missing.join(', ')}</div>}
          {duplicates(item)&&<div className="rm-warning">{duplicates(item)}</div>}
          <dl>{!!item.authors.length&&<div><dt>Authors</dt><dd>{item.authors.map(nameText).join(' · ')}</dd></div>}
            {!!item.editors?.length&&<div><dt>Editors</dt><dd>{item.editors.map(nameText).join(' · ')}</dd></div>}
            {detailFields.filter(k=>item[k]).map(k=><div key={k}><dt>{fieldLabels[k]}</dt><dd>{item[k]}</dd></div>)}
            <div><dt>Metadata source</dt><dd>{item.source}</dd></div>
            {item.retrieved&&<div><dt>Retrieved</dt><dd>{item.retrieved.slice(0,10)}</dd></div>}
          </dl>
          <button className="button secondary rm-see" onClick={()=>move('preview')}>Preview citation</button>
        </>:<><BookMarked aria-hidden="true"/><p>Select a source to review its publication details.</p>
          <button className="button secondary" onClick={()=>open('compare')}>Compare example styles</button></>}
      </section>
      <section data-region="preview" aria-label="Citation preview" tabIndex={-1}>
        <Preview {...output} setMode={setMode} setOptions={setOptions} compare={()=>open('compare')}/>
      </section>
    </div>
    <p className="rm-license">(c) Frank Bennett. citeproc-js implements the <a href="https://citationstyles.org/">Citation Style Language</a>. <a href="https://github.com/rishadamin001/research-tracker-app/blob/main/research-atlas/docs/CSL-SOURCES.md">Bibliography styles and notices</a>.</p>
    {dialog==='style'&&<StylePicker style={style} choose={setStyle} close={close}/>}
    {dialog==='learn'&&<LearnCitations close={close}/>}
    {dialog==='compare'&&<Comparison item={item} style={style} close={close}/>}
    {dialog==='export'&&<ExportReferences {...output} all={filtered.map(r=>r.item)} close={close}/>}
    {dialog==='import'&&<ImportReferences existing={all} apply={add} review={(item,raw)=>{review({item,raw});open('add')}} close={close}/>}
    {dialog==='add'&&<EditReference initial={draft?.item} raw={draft?.raw} duplicate={duplicates} close={close} apply={value=>add([value])}/>}
    {dialog==='edit'&&item&&<EditReference initial={item} linked={!!current.original} duplicate={duplicates} close={close} apply={value=>commit(correct(manager,current,value))}/>}
    {dialog==='collection'&&<AtlasDialog title="Add to collection" sheet onClose={close}>
      <form className="rm-form" onSubmit={e=>{e.preventDefault();organize()}}>
        <p>{items.length} selected · collections link to the original references.</p>
        {!!manager.collections.length&&<label>Collection<select value={collection} onChange={e=>choose(e.target.value)}>
          <option value="">New collection</option>{manager.collections.map(c=><option value={c.id} key={c.id}>{c.name}</option>)}
        </select></label>}
        {!collection&&<label>Collection name<input data-initial-focus maxLength={120} required value={name} onChange={e=>rename(e.target.value)}/></label>}
        {error&&<p role="alert">{error}</p>}
        <button className="button">{collection?'Add selected':'Create collection'}</button>
      </form>
    </AtlasDialog>}
    {(dialog==='remove'||dialog==='delete-collection')&&<AtlasDialog title={dialog==='remove'?'Remove standalone reference?':'Delete collection?'} onClose={close}>
      <p>{dialog==='remove'?item.title+' will also leave its collections.':group?.name+' will be deleted. The references stay in your library.'}</p>
      <div className="rm-row"><button className="button secondary" data-initial-focus onClick={close}>Cancel</button>
        <button className="button" disabled={disabled} onClick={()=>{
          if(dialog==='remove')remove(current);
          else if(commit({...manager,collections:manager.collections.filter(c=>c!==group)}))switchScope('all');
        }}>Confirm removal</button>
      </div>
    </AtlasDialog>}
    {error&&!dialog&&<p role="alert">{error}</p>}
  </section>;
}
