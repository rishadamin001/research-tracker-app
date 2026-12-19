import {useGuided} from '../guided/context';
import {states} from '../guided/QuestBn';
import { type TaskStatus } from '@/lib/workflow';

export function TaskStatusBadge({ status }: { status: TaskStatus }) {
  const {bn}=useGuided();
  return <span className={`task-status ${status.toLowerCase().replaceAll(' ', '-')}`}>{bn ? states[status] : status === 'Complete' ? 'Ready for now' : status === 'In progress' ? 'Draft' : status}</span>;
}
