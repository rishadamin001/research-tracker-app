import { ArrowUpRight, FolderOpen } from 'lucide-react';
import type { Project } from '@/lib/model';
import { useGuided } from '../guided/context';
import { features } from './features';
import './guided-home.css';

const descriptions = [
  ['Explore ideas by subject', 'বিষয় অনুযায়ী ধারণা দেখুন'],
  ['Search and save papers', 'খুঁজে লাইব্রেরিতে রাখুন'],
  ['People and universities', 'গবেষক ও বিশ্ববিদ্যালয়'],
  ['Manuscript Studio', 'পাণ্ডুলিপি স্টুডিও'],
  ['Match journals to a topic', 'বিষয় অনুযায়ী জার্নাল'],
  ['Look up a journal by name', 'নাম দিয়ে জার্নাল খুঁজুন'],
  ['Events and deadlines', 'অনুষ্ঠান ও সময়সীমা'],
  ['References and budgets', 'তথ্যসূত্র ও বাজেট'],
];

export function AtlasHome({project, ready, focus, open, resume}: {
  project?: Project; ready: boolean; focus: boolean; open: (index: number) => void; resume: () => void;
}) {
  const {bn} = useGuided();
  return <section className="feature-home" data-focus={focus} aria-labelledby="feature-heading">
    <h1 id="feature-heading">{focus?'Research workspace':bn?'আপনি কী করতে চান?':'What would you like to do?'}</h1>
    <div className="feature-grid">
      {features.map(({en,bn:label,icon:Icon},i)=>{
        const name=bn?label:en;
        const description=i===7&&!focus ? (bn?'Focus Studio-তে খুলুন':'Open in Focus Studio') : descriptions[i][bn?1:0];
        return <button key={en} type="button" aria-describedby={'feature-help-'+i}
          className="feature-tile" aria-haspopup={i === 3 && !project ? 'dialog' : undefined} disabled={!ready} onClick={()=>open(i)}>
          <span className="feature-symbol" aria-hidden="true"><Icon size={26} strokeWidth={1.8}/></span>
          <span className="feature-label"><strong>{name}</strong>
            <small aria-hidden="true" id={'feature-help-'+i}>{i===7&&!focus?<>{descriptions[i][bn?1:0]} · </>:null}{description}</small>
          </span>
          <ArrowUpRight className="feature-arrow" size={17} aria-hidden="true"/>
        </button>;
      })}
    </div>
    {project && <button type="button" className="feature-continue" onClick={resume} aria-describedby="current-title">
      <FolderOpen size={19} aria-hidden="true"/><strong>{bn?'প্রকল্পে ফিরুন':'Continue project'}</strong>
      <span aria-hidden="true" id="current-title">{project.title}</span><ArrowUpRight size={18} aria-hidden="true"/>
    </button>}
  </section>;
}
