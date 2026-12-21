import { ArrowUpRight, BookMarked, Calculator } from 'lucide-react';
import './toolbar.css';

export default function FocusToolbar({references,budget}:{references:()=>void;budget:()=>void}) {
  return <section className="focus-tools">
    <h1>Toolbar</h1>
    <div className="ft-cards">
      <button onClick={references} className="ft-tool">
        <BookMarked aria-hidden="true"/><span><strong>Reference Manager</strong>Import, check and format references.</span><ArrowUpRight aria-hidden="true"/>
      </button>
      <button className="ft-tool" onClick={budget}>
        <Calculator aria-hidden="true"/><span><strong>Research Budget</strong>Plan and justify research costs.</span><ArrowUpRight aria-hidden="true"/>
      </button>
    </div>
  </section>;
}
