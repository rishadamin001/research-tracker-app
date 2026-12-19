import {useStudyLabels} from '@/components/guided/studyLabels';
import { useEffect, useState } from 'react';
import { z } from 'zod';
import type { Project } from '@/lib/model';
import { localDateKey, savedConferencesSchema } from '@/lib/conferences';
import { projectHistory } from '@/lib/research-trail';
import { planMilestones } from '@/lib/research-plan';
import { useDeviceSetting } from '../shared/useDeviceSetting';
import type { AtlasCommand } from './AtlasCommands';

const layout = z.object({ pins: z.array(z.string()).max(24), activity: z.boolean(), deadlines: z.boolean() });
const settings = layout.extend({ views: z.array(layout.extend({ name: z.string().max(40) })).max(10) });
export function useToolViews(scope: string) {
  return useDeviceSetting('atlas-tools:' + scope, settings, { pins: [], activity: true, deadlines: true, views: [] });
}

export function Today({ project, update, commands, focus, preferences }: {
  project?: Project; update: (patch: Partial<Project>) => void; commands: AtlasCommand[];
  focus: boolean; preferences: ReturnType<typeof useToolViews>;
}) {
  const studyLabel=useStudyLabels();
  const [prefs, save, error] = preferences;
  const [name, rename] = useState('');
  const [task, edit] = useState('');
  const [today, setToday] = useState(localDateKey);
  useEffect(() => {
    const timer = setInterval(() => setToday(localDateKey()), 60000);
    return () => clearInterval(timer);
  }, []);
  const goals = project?.dailyObjectives ?? [];
  const tasks = goals.filter(item => item.date === today);
  const plan = project?.researchPlan;
  const dates = plan ? [...planMilestones(plan), { name: plan.venue || 'Submission', date: plan.deadline }] : [];
  try {
    const events = savedConferencesSchema.parse(JSON.parse(localStorage.getItem('research-atlas-conference-tracker-v1') ?? '[]'));
    for (const event of events) if (event.status !== 'cancelled') {
      for (const d of event.deadlines) dates.push({ name: event.title + ' · ' + d.label, date: d.date });
    }
  } catch { /* Tracker recovery belongs to Conferences. */ }
  const upcoming = dates.filter(d => d.date >= today).sort((a,b) => a.date.localeCompare(b.date)).slice(0,5);
  const recent = project ? projectHistory(project).slice(0, 4) : [];
  return <section className="atlas-tools" aria-label="Today">
    <div className="button-row"><strong>Today · {today}</strong>
      {focus && commands.filter(c => prefs.pins.includes(c.label)).map(c => <button key={c.label} className="button secondary" disabled={!!c.unavailable} onClick={c.run}>{c.label}</button>)}
    </div>
    {focus && <details><summary>Customize workspace</summary>
      <div className="tool-grid">{commands.map(c => <label key={c.label}><input type="checkbox" checked={prefs.pins.includes(c.label)}
        onChange={e => save({ ...prefs, pins: e.target.checked ? [...prefs.pins, c.label] : prefs.pins.filter(p => p !== c.label) })} />Pin {c.label}</label>)}</div>
      <label><input type="checkbox" checked={prefs.activity} onChange={() => save({...prefs, activity: !prefs.activity})} />{studyLabel("Recent activity")}</label>
      <label><input type="checkbox" checked={prefs.deadlines} onChange={() => save({...prefs, deadlines: !prefs.deadlines})} />{studyLabel("Upcoming deadlines")}</label>
      <label className="field">View name<input value={name} maxLength={40} onChange={e => rename(e.target.value)} /></label>
      <button className="button" disabled={!name.trim() || prefs.views.length >= 10} onClick={() => {
        if (save({...prefs, views: [...prefs.views.filter(v => v.name !== name.trim()), { ...layout.parse(prefs), name: name.trim() }] })) rename('');
      }}>Save view</button>
      {prefs.views.map(v => <div className="button-row" key={v.name}><button className="button secondary" onClick={() => save({...prefs, ...layout.parse(v)})}>Load {v.name}</button><button className="text-button" onClick={() => save({...prefs, views: prefs.views.filter(x => x !== v)})}>{studyLabel("Remove")} {v.name}</button></div>)}
      {error && <p role="alert">{error}</p>}
    </details>}
    <div className="tool-grid">
      {project && <div><strong>Daily objectives · {tasks.filter(t => t.done).length}/{tasks.length}</strong>
        {tasks.map(t => <label key={t.id}><input type="checkbox" checked={t.done} onChange={() => update({dailyObjectives: goals.map(g => g === t ? {...g, done: !g.done} : g)})} />{t.text}</label>)}
        <form onSubmit={e => { e.preventDefault(); if (task.trim()) {
          update({ dailyObjectives: [...goals.slice(-364), {id: crypto.randomUUID(), date: today, text: task.trim(), done: false}] }); edit('');
        } }}><label className="field">Objective for {project.title}<input maxLength={200} value={task} onChange={e => edit(e.target.value)} placeholder={project.papers.length ? 'Review a saved paper' : 'Find a first source'} /></label>
          <button className="button secondary" disabled={!task.trim()}>{studyLabel("Add objective")}</button></form></div>}
      {(!focus || prefs.activity) && project && <div><strong>{studyLabel("Recent activity")}</strong>{recent.map(e => <p key={e.id}>{new Date(e.updatedAt).toLocaleDateString()} · {e.detail}</p>)}</div>}
      {(!focus || prefs.deadlines) && <div><strong>{studyLabel("Upcoming deadlines")}</strong>{upcoming.map((d,i) => <p key={i}>{d.date} · {d.name}</p>)}{!upcoming.length && <p>{studyLabel("Set a project deadline or track a conference.")}</p>}</div>}
    </div>
  </section>;
}
