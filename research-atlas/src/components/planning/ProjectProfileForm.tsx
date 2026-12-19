import {useGuided} from '../guided/context';
import {useStudyLabels} from '@/components/guided/studyLabels';
import { disciplines } from '@/lib/content';
import type { Project } from '@/lib/model';
import { researchPathways, pathwayFor } from '@/lib/research-pathway';
import type { PlanningProps } from './PlanningWorkspaceTypes';
import { PlanningTextField } from './PlanningTextField';
import { PlanningSelectField } from './PlanningSelectField';
import { PlanningContinue } from './PlanningContinue';
import { ChoiceCards } from '@/components/shared/ChoiceCards';
import { TaskSteps } from '@/components/shared/TaskSteps';
import { ConstraintChoices } from './PlanningChoices';
import './guided-draft.css';

const experiences = [['Beginner', 'I’m new to research'], ['Some experience', 'I’ve done some research'], ['Experienced', 'I’m an experienced researcher']] as const;
const goals = ['Course project', 'Thesis or dissertation', 'Literature review', 'Publication or independent study', 'Exploring a topic'];
const pathways = Object.values(researchPathways);

export function ProjectProfileForm({ project, update, next, interfaceMode = 'guided' }: PlanningProps) {
  const {bn}=useGuided();
  const studyLabel=useStudyLabels();
  const domains = disciplines.find(discipline => discipline.name === project.discipline)?.domains ?? [];
  const guided = interfaceMode !== 'expert';
  const fields = disciplines.map(({ name }) => [name,name] as const);
  const goalOptions = goals.map(goal => [goal,goal] as const);
  const domain = <PlanningSelectField label="Research domain" value={project.domain} onChange={domain => update({ domain })}
    choices={[[ '', 'Choose a domain (optional)' ], ...domains.map(item => [item,item] as const)]} />;
  const suggested = (project.topic.trim() || project.domain.trim()).slice(0,180);

  return (
    <div className="project-profile-setup">
      <section className="panel">
        <h2>{studyLabel("Set up your project")}</h2>
        {guided ? <TaskSteps label="Project setup steps" steps={[
          { id:'field', title:'Field', content:<>
            <ChoiceCards studyOptions label="Which area interests you?" options={fields.map(([value,label]) => ({value,label}))} selected={[project.discipline]} onChoose={discipline => update({ discipline })} />
            {domains.length > 0 && domain}
          </> },
          { id:'goal', title:'Goal', canSkip: !project.goal, content:
            <ChoiceCards studyOptions label="What do you want to produce?" options={goalOptions.map(([value,label]) => ({value,label}))} selected={[project.goal]} onChoose={goal => update({goal})} /> },
          { id:'experience', title:'Experience', canSkip: !project.experience, content:
            <ChoiceCards studyOptions label="How much research have you done?" options={experiences.map(([value,label]) => ({value,label}))} selected={experiences.map(([value])=>value).filter(value=>value===project.experience)} onChoose={experience => update({experience})} /> },
          { id:'pathway', title:'Research pathway', content:<>
            <ChoiceCards studyOptions label="What material might answer your question?" options={pathways.map(item=>({value:item.id,label:item.label,detail:item.evidenceExample}))}
              selected={project.studyType ? [project.studyType] : []} onChoose={studyType => update({studyType})} />
            <button type="button" className="text-button" onClick={() => update({studyType:undefined})}>{studyLabel("Not decided yet")}</button>
          </> },
        ]} /> : <>
          <div className="two-col"><PlanningSelectField label="Discipline" value={project.discipline} onChange={discipline => update({ discipline })}
            choices={[[ '', 'Choose a discipline' ], ...fields]} />{domain}</div>
          <div className="two-col"><PlanningSelectField label="Research experience" value={project.experience} onChange={experience => update({experience})}
            choices={[['','Choose your experience'],...experiences]} />
            <PlanningSelectField label="Research goal" value={project.goal} onChange={goal => update({goal})} choices={[['','Choose a goal'],...goalOptions]} /></div>
          <PlanningSelectField label="Research pathway" value={project.studyType ?? ''} onChange={value => update({studyType:(value || undefined) as Project['studyType']})}
            choices={[['','Not decided yet'],...pathways.map(item=>[item.id,item.label] as const)]} />
        </>}
        <PlanningTextField label="Project title" value={project.title} onChange={title => update({ title })} />
        {suggested && suggested !== project.title && <button type="button" className="text-button" onClick={() => update({title:suggested})}>Use “{suggested}” as a working title</button>}
        {pathwayFor(project) && <details><summary>About {pathwayFor(project)?.label}</summary><p>{pathwayFor(project)?.description}</p>
          <p>Choose and justify a design separately. Follow the ethics requirements for your study.</p></details>}
        <details>
          <summary>{bn?'প্রকল্পের বিস্তারিত লিখুন (ঐচ্ছিক)':'Add project details (optional)'}{(project.institution || project.constraints) && (bn?' · তথ্য রাখা হয়েছে':' · saved details')}</summary>
          {guided ? <><details><summary>{project.institution || (bn?'প্রতিষ্ঠান বা বিভাগ লিখুন':'Enter institution or department')}</summary>
            <PlanningTextField label="Institution or department" value={project.institution} onChange={institution => update({ institution })} />
          </details><ConstraintChoices label="Constraints" value={project.constraints} apply={constraints => update({ constraints })} /></> : <>
            <PlanningTextField label="Institution or department" value={project.institution} onChange={institution => update({ institution })} />
            <PlanningTextField label="Constraints" value={project.constraints} onChange={constraints => update({ constraints })} multiline />
          </>}
        </details>
        <div className="button-row">
          <PlanningContinue next={next}>Explore topics</PlanningContinue>
        </div>
      </section>
    </div>
  );
}
