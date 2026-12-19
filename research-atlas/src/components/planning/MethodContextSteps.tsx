import {useStudyLabels} from '@/components/guided/studyLabels';
import type { MethodContext } from '@/lib/study-planning';
import { type InterfaceMode, TaskSteps } from '@/components/shared/TaskSteps';
import { StudyContextChoice } from './StudyContextChoice';
import { ConstraintChoices, UnitChoices } from './PlanningChoices';
import './guided-draft.css';

export function MethodContextSteps({ context, change, interfaceMode }: { context: MethodContext; change: (patch: Partial<MethodContext>) => void; interfaceMode: InterfaceMode }) {
  const studyLabel=useStudyLabels();
  return <TaskSteps label="Design feasibility questions" interfaceMode={interfaceMode} steps={[
    { id: 'goal', title: 'Goal and unit', description: 'Start with what you want to understand and what you will study.', content: <div className="two-col">
      <StudyContextChoice label="Knowledge goal" value={context.goal} options={[
        ['explore', 'Explore an unfamiliar topic'], ['describe', 'Describe a pattern'], ['compare', 'Compare groups or cases'], ['understand', 'Understand an experience'], ['relationship', 'Study a relationship'], ['evaluate', 'Evaluate an intervention'], ['design', 'Build and evaluate an artifact'], ['review', 'Review existing evidence'], ['predict', 'Predict an outcome'], ['uncertain', 'Not sure yet'],
      ]} onChange={value => change({ goal: value as MethodContext['goal'] })} />
      {interfaceMode === 'guided' ? <UnitChoices value={context.unit} apply={unit => change({ unit })} /> :
        <label className="field"><span>{studyLabel("Unit of analysis")}</span><input maxLength={20000} value={context.unit} onChange={event => change({ unit: event.target.value })} /></label>}
    </div> },
    { id: 'evidence', title: 'Evidence and measurement', description: 'Identify accessible material and whether you need measurements, interpretation or both.', content: <div className="two-col">
      <StudyContextChoice visual={interfaceMode === 'guided'} label="Evidence access" value={context.evidence} options={[
        ['existing', 'Accessible existing sources or data', 'Published studies, public records or an existing dataset.'], ['new', 'Feasible new data collection', 'Interviews, surveys, observation or an experiment, with appropriate permissions.'], ['both', 'Both existing and new'], ['unavailable', 'No accessible evidence yet'], ['unknown', 'Not assessed'],
      ]} onChange={value => change({ evidence: value as MethodContext['evidence'] })} />
      <StudyContextChoice visual={interfaceMode === 'guided'} label="Measurement or interpretation" value={context.measurement} options={[
        ['numbers', 'Numeric measurements', 'For example, compare commute times or measured outcomes.'], ['text', 'Experiences or meaning', 'For example, describe themes in interviews or observations.'], ['documents', 'Documents or a corpus'], ['mixed', 'Numeric and interpretive evidence'], ['unknown', 'Not decided'],
      ]} onChange={value => change({ measurement: value as MethodContext['measurement'] })} />
    </div> },
    { id: 'causal', title: 'Claims and comparison', description: 'Distinguish describing an association from making a cause-and-effect claim.', content: <div className="two-col">
      <StudyContextChoice label="Do you intend to claim cause and effect?" value={context.causalIntent} options={[
        ['yes', 'Yes'], ['no', 'No'], ['unsure', 'Not sure'],
      ]} onChange={value => change({ causalIntent: value as MethodContext['causalIntent'] })} />
      <StudyContextChoice label="Can you assign an intervention or controlled comparison?" value={context.intervention} options={[
        ['yes', 'Potentially feasible'], ['no', 'Not feasible'], ['not-applicable', 'Not applicable to this question'], ['unknown', 'Not assessed'],
      ]} onChange={value => change({ intervention: value as MethodContext['intervention'] })} />
    </div> },
    { id: 'resources', title: 'Access and resources', description: 'Check ethics, permission, time and skills before selecting a possible design.', content: <div className="two-col">
      <StudyContextChoice label="Ethics and access assessment" value={context.ethics} options={[
        ['documented', 'Requirements or exemption documented'], ['consultation', 'Consultation or approval still needed'], ['unknown', 'Not assessed'],
      ]} onChange={value => change({ ethics: value as MethodContext['ethics'] })} />
      {interfaceMode === 'guided' ? <ConstraintChoices label="Time and resource limits" value={context.resources} apply={resources => change({ resources })} /> :
        <label className="field"><span>{studyLabel("Time and resource limits")}</span><textarea rows={3} maxLength={20000} value={context.resources} onChange={event => change({ resources: event.target.value })} /></label>}
    </div> },
  ]} />;
}
