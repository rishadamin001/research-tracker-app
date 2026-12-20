import { useRef, useState } from 'react';
import { Ellipsis, FolderOpen, PencilLine, Trash2 } from 'lucide-react';
import type { Project } from '@/lib/model';
import { AtlasDialog } from '../shared/AtlasDialog';
import { useGuided } from '../guided/context';

export function ProjectActions({open,disabled}:{open:()=>void;disabled?:boolean}) {
  const {bn}=useGuided();
  const label=bn?'প্রকল্পের বিকল্প':'Project actions';
  return <button type="button" className="icon-button project-actions" title={label} aria-label={label} disabled={disabled} aria-haspopup="dialog" onClick={open}><Ellipsis aria-hidden="true" size={21}/></button>;
}

export function ProjectActionDialog({project,confirmDelete,close,open,apply}:{
  project:Project;confirmDelete:boolean;close:()=>void;open:()=>void;
  apply:(action:{kind:'remove';id:string}|{kind:'rename';id:string;title:string})=>Promise<void>;
}) {
  const {bn}=useGuided();
  const tr=(en:string,bd:string)=>bn?bd:en;
  const [step,choose]=useState<'menu'|'remove'|'rename'>(confirmDelete?'remove':'menu');
  const [title,change]=useState(project.title);
  const [error,fail]=useState('');
  const lock=useRef(false);
  const [pending,wait]=useState(false);
  const name=step==='rename'?tr('Rename project','প্রকল্পের নাম বদলান'):step==='remove'?tr('Delete project?','প্রকল্প মুছবেন?'):tr('Project actions','প্রকল্পের বিকল্প');
  const cancel=()=>{if(!lock.current)close()};
  async function submit(){
    if(lock.current || step==='menu' || (step==='rename'&&!title.trim()))return;
    lock.current=true;wait(true);fail('');
    try{
      await apply(step==='remove'?{kind:step,id:project.id}:{kind:step,id:project.id,title:title.trim()});
    }catch(e){
      fail(bn?'পরিবর্তন রাখা যায়নি। অন্য ট্যাবে পরিবর্তন হয়েছে কি না ও ডিভাইসে খালি জায়গা আছে কি না দেখুন। আবার চেষ্টা করুন।':e instanceof Error?e.message:'Could not save the change. Please try again.');
    }finally{lock.current=false;wait(false)}
  }
  return <AtlasDialog key={step} sheet title={name} closeLabel={tr('Close','বন্ধ করুন')} onClose={cancel}>
    {step!=='rename'&&<h3 className="project-action-title">{project.title}</h3>}
    {step==='menu'?<div className="project-actions-list">
      <button type="button" data-initial-focus className="button secondary" onClick={()=>choose('rename')}><PencilLine size={18}/>{tr('Rename project','প্রকল্পের নাম বদলান')}</button>
      <button type="button" className="button secondary" onClick={open}><FolderOpen size={18}/>{tr('Open project details','প্রকল্পের বিস্তারিত দেখুন')}</button>
      <button type="button" className="text-button danger" onClick={()=>choose('remove')}><Trash2 size={18}/>{tr('Delete project…','প্রকল্প মুছুন…')}</button>
    </div>:<form aria-busy={pending} onSubmit={event=>{event.preventDefault();void submit()}}>
      {step==='remove'?<p>{tr('Atlas will save a recovery snapshot, then remove this project and its notes from this device. Paper details stay in your Library. Online copies and downloaded backups are unchanged.','অ্যাটলাস আগে পুনরুদ্ধারের জন্য একটি কপি রাখবে। তারপর এই ডিভাইস থেকে প্রকল্প ও এর নোট মুছে ফেলবে। গবেষণাপত্রের তথ্য লাইব্রেরিতে থাকবে। অনলাইন কপি ও ডাউনলোড করা ব্যাকআপ বদলাবে না।')}</p>:
        <label className="field">{tr('Project name','প্রকল্পের নাম')}<input data-initial-focus required maxLength={200} value={title} disabled={pending} onChange={e=>change(e.target.value)}/></label>}
      {error&&<p role="alert" className="error">{error}</p>}
      <div className="button-row">
        <button className="button secondary" type="button" disabled={pending} data-initial-focus={step==='remove'||undefined} onClick={cancel}>{step==='remove'?tr('Keep project','প্রকল্প রাখুন'):tr('Cancel','বাতিল')}</button>
        <button type="submit" className={'button'+(step==='remove'?' danger':'')} disabled={pending || (step==='rename'&&(!title.trim() || title.trim()===project.title || title.trim().length>200))}>
          {pending?tr('Saving…','রাখা হচ্ছে…'):step==='remove'?tr('Delete project','প্রকল্প মুছুন'):tr('Save name','নাম রাখুন')}
        </button>
      </div>
    </form>}
  </AtlasDialog>;
}
