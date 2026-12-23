import type { ComponentProps, ReactNode } from 'react';
import {
  ArrowDownToLine, BookOpen, CircleHelp, FilePenLine, Folder, FolderOpen, History, Layers,
  Microscope, NotebookPen, Plus, Search, Send,
} from 'lucide-react';
import type { Project } from '@/lib/model';
import { projectTabs } from '@/lib/workspace-navigation';
import { useGuided } from '../guided/context';
import { useStudyText } from '../guided/studyLabels';
import { DecisionLog } from '../planning/DecisionLog';
import { PlannerWorkbench } from '../planning/PlannerWorkbench';
import { ResearchReadiness } from '../planning/ResearchReadiness';
import { ResearchDashboard } from './ResearchDashboard';
import { Today } from './Today';
import './my-research.css';

type ProjectMenu = (project: Project) => ReactNode;

export function ResearchList({ projects, active, ready, create, open, menu }: {
  projects: Project[];
  active: string;
  ready: boolean;
  create: () => void;
  open: (id: string) => void;
  menu: ProjectMenu;
}) {
  const { bn, t } = useGuided();
  const format = new Intl.DateTimeFormat(bn ? 'bn-BD' : undefined, { dateStyle: 'medium' });
  return <section className="research-list" aria-labelledby="research-list-heading">
    <header className="page-heading">
      <h1 id="research-list-heading">{t('My Research')}</h1>
      <button type="button" className="button" aria-haspopup="dialog" disabled={!ready} onClick={create}>
        <Plus size={18} aria-hidden="true"/>{t('New project')}
      </button>
    </header>
    {ready && !projects.length && <div className="research-empty">
      <FolderOpen aria-hidden="true" size={30}/>
      <p>{bn ? 'নতুন প্রকল্প শুরু করুন বা ব্যাকআপ থেকে আগের কাজ ফিরিয়ে আনুন।' : 'Start a project or restore earlier work from a backup.'}</p>
    </div>}
    {projects.map((item, index) => {
      const selected = item.id === active;
      const Icon = selected ? FolderOpen : Folder;
      const date = Date.parse(item.updatedAt);
      const heading = 'research-title-' + index;
      return <article className="panel journey-project" key={item.id} aria-labelledby={heading}>
        <div className="research-identity">
          <Icon aria-hidden="true" size={23} />
          <div>
            <h2 id={heading}>{item.title}</h2>
            <div className="research-meta">
              {selected && <strong>{bn ? 'সক্রিয়' : 'Active'}</strong>}
              {item.discipline && <span>{item.discipline}</span>}
              {Number.isFinite(date) && <time dateTime={item.updatedAt}>
                {bn ? 'সংশোধন' : 'Updated'} {format.format(date)}
              </time>}
            </div>
          </div>
        </div>
        <div className="research-actions">
          <button type="button" aria-describedby={heading} className="button secondary" onClick={() => open(item.id)}>
            {bn ? 'প্রকল্প খুলুন' : 'Open project'}
          </button>
          {menu(item)}
        </div>
      </article>;
    })}
  </section>;
}

const icons = {
  question: CircleHelp, screen: BookOpen, methods: Microscope, extract: Layers,
  notebook: NotebookPen, writing: FilePenLine, publication: Send, discover: Search,
};
const shortcuts = [...projectTabs.slice(1), ['discover', 'Find papers']] as const;

type WorkspaceProps = ComponentProps<typeof Today> & Omit<ComponentProps<typeof PlannerWorkbench>, 'onProjects'>
  & Omit<ComponentProps<typeof ResearchDashboard>, 'onNavigate'> & {
    project: Project;
    menu: ProjectMenu;
    onExport: () => void;
    go: ComponentProps<typeof ResearchDashboard>['onNavigate'];
  };

export function ProjectWorkspace({
  project, go, update, menu, onExport, focus, preferences, commands, onStart, ready, context, backupDate, onOpenSource,
}: WorkspaceProps) {
  const { t } = useGuided();
  const ui = useStudyText();
  const subject = project.question || project.topic || project.discipline;
  return <div className="research-workspace">
    <header className="refined-project">
      <div><h1>{project.title}</h1>{subject && subject !== project.title && <p>{subject}</p>}</div>
      <div className="research-actions">
        <button type="button" className="button secondary" onClick={() => go('projects')}>
          <FolderOpen size={18} aria-hidden="true"/>{t('Switch project')}
        </button>
        {menu(project)}
      </div>
    </header>
    <nav className="research-shortcuts" data-tour="project-tasks" aria-label={ui('Project workspace')}>
      {shortcuts.map(([id, title]) => {
        if (id === 'roadmap') return null;
        const Icon = icons[id];
        return <button type="button" className="button secondary" key={id} onClick={() => go(id)}>
          <Icon size={20} aria-hidden="true"/>{ui(title)}
        </button>;
      })}
    </nav>
    <div className="research-records">
      <details>
        <summary>{t('My plan — timeline, budget & submission')}</summary>
        <Today preferences={preferences} project={project} update={update} commands={commands} focus={focus} />
        <PlannerWorkbench project={project} update={update} onStart={onStart} onProjects={() => go('projects')} ready={ready}/>
      </details>
      <DecisionLog project={project} update={update} direct={focus}/>
      <details>
        <summary>{t('Project activity and backups')}</summary>
        <ResearchDashboard context={context} onNavigate={go} onOpenSource={onOpenSource} backupDate={backupDate}/>
      </details>
      <details>
        <summary>{t('Project records and export')}</summary>
        <div className="button-row">
          <button type="button" className="button secondary" onClick={() => go('profile')}>{ui('Project context')}</button>
          <button type="button" className="button secondary" onClick={() => go('history')}><History size={16} aria-hidden="true"/>{t('Project history')}</button>
          <button type="button" className="button secondary" aria-haspopup="dialog" onClick={onExport}><ArrowDownToLine size={16} aria-hidden="true"/>{t('Export project')}</button>
        </div>
        <ResearchReadiness project={project} onNavigate={go} />
      </details>
    </div>
  </div>;
}
