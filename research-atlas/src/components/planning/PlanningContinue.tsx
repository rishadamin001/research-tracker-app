import {useStudyText} from '@/components/guided/studyLabels';
import { ArrowRight } from 'lucide-react';

export function PlanningContinue({ children, next }: { children: string; next: () => void }) {
  const ui=useStudyText();
  return (
    <button type="button" className="button" onClick={next}>
      {ui(children)} <ArrowRight size={16} aria-hidden="true" />
    </button>
  );
}
