import {useStudyLabels} from '@/components/guided/studyLabels';
import { disciplines } from '@/lib/content';
import { useState } from 'react';
import { subjects, topicOptions } from '@/lib/idea-lab';
import { ChoiceCards } from '@/components/shared/ChoiceCards';
import type { PlanningProps } from './PlanningWorkspaceTypes';
import { PlanningTextField } from './PlanningTextField';
import { PlanningContinue } from './PlanningContinue';
import './guided-draft.css';

const dimensions = ['Access to evidence', 'Available time', 'Required permissions', 'Technical requirements', 'Scope', 'Personal interest'];
const assessments = ['Looks manageable', 'Needs investigation', 'Significant limitation'];

export function ResearchTopicForm({ project, update, next, interfaceMode = 'guided' }: PlanningProps) {
  const studyLabel=useStudyLabels();
  const discipline = disciplines.find(item => item.name === project.discipline);
  const [subject, setSubject] = useState(project.discipline);
  const [area, setArea] = useState(project.domain);
  const [origin,setOrigin]=useState('');
  const [custom, setCustom] = useState('');
  const [comparison, compare] = useState<string[]>([]);
  const [ratings, setRatings] = useState<Record<string, Record<string, string>>>({});
  const shortlist = project.topicIdeas ? project.topicIdeas.split('\n') : [];
  const visible = [...new Set(shortlist.filter(item => item.trim()))];
  const selected = comparison.filter(item => visible.includes(item));
  const notes = selected.flatMap(topic => {
    const recorded = dimensions.flatMap(dimension => ratings[topic]?.[dimension] ? [`${dimension}: ${ratings[topic][dimension]}`] : []);
    return recorded.length ? [`${topic} — ${recorded.join(' · ')}`] : [];
  }).join('\n');
  function addTopic(value: string) {
    const item = value.trim();
    if (!item || visible.includes(item)) return;
    const topicIdeas = [project.topicIdeas, item].filter(Boolean).join('\n');
    if (topicIdeas.length <= 20000) { update({ topicIdeas }); setCustom(''); }
  }

  return (
    <div className="content-grid">
      <section className="panel">
        <h2>{interfaceMode === 'guided' ? 'Topic Explorer' : 'Compare possible topics'}</h2>
        {interfaceMode === 'guided' ? <div className="guided-draft">
          <details><summary>{studyLabel("Start with something you know")}</summary>
            <ChoiceCards label="Where did your idea come from?" options={['A curiosity','A problem I noticed','A topic from my course','A paper I found','My selected topic'].map(value=>({value,label:value}))} selected={[origin]} onChoose={setOrigin}/>
            {origin==='A paper I found' ? project.papers.length ? <ChoiceCards label="Add a paper title as a starting point" options={project.papers.slice(-5).map(p=>({value:p.id,label:p.title}))} onChoose={id=>addTopic(project.papers.find(p=>p.id===id)?.title??'')}/> : <p>Save a source in Discover first, or explore a subject below.</p>
            : origin==='My selected topic' && project.topic ? <button className="button secondary" type="button" onClick={()=>addTopic(project.topic)}>Shortlist {project.topic}</button>
            : origin && <><PlanningTextField label={origin} value={custom} onChange={setCustom} hint={origin==='A problem I noticed'?'Who experiences the problem and where?':'Name one specific idea you want to investigate.'}/>
            <button className="button secondary" type="button" disabled={!custom.trim()} onClick={()=>addTopic(custom)}>{studyLabel("Add to shortlist")}</button></>}
          </details>
          <label className="field"><span>{studyLabel("Subject for exploration")}</span><select value={subject} onChange={event => { setSubject(event.target.value); setArea(''); }}>
            <option value="">{studyLabel("Choose a subject")}</option>{subject && !subjects.some(item => item.name === subject) && <option>{subject}</option>}
            {subjects.map(item => <option key={item.name}>{item.name}</option>)}
          </select></label>
          {subject && <ChoiceCards label="Which research area interests you?" options={topicOptions(subject).slice(0,10).map(value => ({value,label:value}))} selected={[area]} onChoose={setArea} />}
          {area && <ChoiceCards label="Add a possible direction to your shortlist"
            options={[`Evidence on ${area}`, `Experiences and barriers in ${area}`, `Compare approaches to ${area}`].map(value => ({value,label:value,disabled:visible.includes(value)}))} onChoose={addTopic} />}
          <details><summary>{studyLabel("Add a custom topic")}</summary>
            <PlanningTextField label="Custom topic idea" value={custom} onChange={setCustom} />
            <button type="button" className="button secondary" disabled={!custom.trim()} onClick={() => addTopic(custom)}>{studyLabel("Add topic")}</button>
          </details>
          {visible.length > 0 && <ul className="guided-records" aria-label="Topic shortlist">{visible.map(item => <li key={item}>
            <strong>{item}</strong><div className="button-row">
              <label className="checkbox"><input type="checkbox" aria-label={`Compare ${item}`} checked={selected.includes(item)} disabled={selected.length === 3 && !selected.includes(item)}
                onChange={event => compare(event.target.checked ? [...selected,item] : selected.filter(value => value !== item))} /> Compare</label>
              <button type="button" className="text-button" aria-label={`Use as working topic ${item}`} onClick={() => { if (!project.topic || project.topic === item || window.confirm('Replace your working topic with this idea?')) update({topic:item}); }}>{studyLabel("Use as working topic")}</button>
              <button type="button" className="text-button" aria-label={`Remove ${item}`} onClick={() => update({topicIdeas:shortlist.filter(value => value !== item).join('\n')})}>{studyLabel("Remove")}</button>
            </div>
          </li>)}</ul>}
          {selected.length >= 2 && <section aria-label="Topic feasibility comparison">
            <p>{studyLabel("Compare your own provisional assessments.")}</p>
            <div className="atlas-choice-grid">{selected.map(item => <article className="panel" key={item}>
              <h3>{item}</h3>{dimensions.map(dimension => <label className="field" key={dimension}><span>{dimension}</span>
                <select aria-label={`${dimension} for ${item}`} value={ratings[item]?.[dimension] ?? ''} onChange={event => setRatings({ ...ratings, [item]:{...ratings[item], [dimension]:event.target.value} })}>
                  <option value="">{studyLabel("Not assessed")}</option>{assessments.map(status => <option key={status}>{status}</option>)}
                </select></label>)}
            </article>)}</div>
            <button type="button" className="button secondary" disabled={!notes || project.topicRationale.length + notes.length + 2 > 20000}
              onClick={() => { update({topicRationale:[project.topicRationale, notes].filter(Boolean).join('\n\n')}); setRatings({}); }}>{studyLabel("Add comparison to feasibility notes")}</button>
          </section>}
          {project.topic && <p className="guided-preview">{studyLabel("Working topic")} <strong>{project.topic}</strong></p>}
          {project.topicRationale && <p className="guided-preview">{project.topicRationale}</p>}
          <details><summary>{studyLabel("Edit topic and feasibility notes")}</summary>
            <PlanningTextField label="Topic shortlist" value={project.topicIdeas} onChange={topicIdeas => update({ topicIdeas })} multiline />
            <PlanningTextField label="Working topic" value={project.topic} onChange={topic => update({ topic })} />
            <PlanningTextField label="Why is this topic feasible?" value={project.topicRationale} onChange={topicRationale => update({ topicRationale })} multiline />
          </details>
        </div> : <>
        <p>Shortlist ideas before committing to a question. You can start with a topic you already have in mind.</p>
        <PlanningTextField label="Topic shortlist" value={project.topicIdeas} onChange={topicIdeas => update({ topicIdeas })}
          hint="Write one possible topic per line." multiline />
        <PlanningTextField label="Working topic" value={project.topic} onChange={topic => update({ topic })} />
        <PlanningTextField label="Why is this topic feasible?" value={project.topicRationale} onChange={topicRationale => update({ topicRationale })}
          hint="Record the evidence you can realistically access, the time available, and any permission you might need." multiline />
        </>}
        <PlanningContinue next={next}>Draft your question</PlanningContinue>
      </section>
      <aside className="panel warm">
        <h3>{studyLabel("Start with what you can examine")}</h3>
        <p>{discipline ? `Possible directions in ${discipline.name.toLowerCase()} include ${discipline.domains.join(', ')}.` : 'Pick a setting, group, material, or process you can study with the resources you have.'}</p>
        {project.constraints.trim() && <><h4>{studyLabel("Your project constraints")}</h4><p>{project.constraints}</p></>}
        <details open={project.experience === 'Beginner'}>
          <summary>{studyLabel("Try a quick feasibility check")}</summary>
          <ul>
            <li>{studyLabel("What evidence would let you investigate this?")}</li>
            <li>Can you get it within your timeline and permissions?</li>
            <li>How could you narrow the topic if access is limited?</li>
          </ul>
        </details>
      </aside>
    </div>
  );
}
