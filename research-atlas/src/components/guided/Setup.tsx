import { Settings2 } from 'lucide-react';
import { AtlasDialog } from '../shared/AtlasDialog';
import { useGuided } from './context';
import { Welcome } from './Welcome';
export function Setup({ tour, settled }: {tour?:()=>void;settled?:()=>void}){
  const guided=useGuided();
  const close=()=>{guided.close();settled?.();};
  return <AtlasDialog title={guided.bn?'রিসার্চ অ্যাটলাসে স্বাগতম':'Welcome to Research Atlas'} onClose={close} closeLabel={guided.bn?'বন্ধ করুন':'Skip'}>
    <Welcome editing={!tour} close={close} finish={()=>{guided.finish(); if(tour)tour();else settled?.();}}/>
  </AtlasDialog>;
}
export function Personalize({heading=false}:{heading?:boolean}){
  const {prefs,edit,bn,languageControl}=useGuided();
  return <div className="guided-options">
    {heading&&<strong>{bn?'আমার পছন্দ':'Make it yours'}</strong>}
    {languageControl}
    <button type="button" className="text-button" aria-haspopup="dialog" onClick={()=>edit()}><Settings2 size={17}/>{prefs.status==='paused'?(bn?'সেটআপ শেষ করুন':'Resume setup'):(bn?'নিজের মতো সাজান':'Personalize')}</button>
  </div>;
}
