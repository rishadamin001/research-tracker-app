import {useStudyLabels} from '@/components/guided/studyLabels';
import { useState } from 'react';
import { AtlasDialog } from '@/components/shared/AtlasDialog';
import { External } from '@/components/shared/External';
import { nextDeadline, showDate, type Conference } from '@/lib/conferences';
import { conferenceFeeLabel, conferenceFormats, conferenceProvenance } from '@/lib/conference-filters';

export function ConferenceComparison({ events, today, close }: {events: Conference[]; today: string; close: () => void}) {
  const studyLabel=useStudyLabels();
  const [first, setFirst] = useState(events[0]?.id ?? '');
  const [second, setSecond] = useState(events[1]?.id ?? '');
  const fallback = 'Unknown';
  return <AtlasDialog title="Compare saved conferences" sheet onClose={close}>
    <div className="conference-comparison">
      {([['First conference', first, second, setFirst], ['Second conference', second, first, setSecond]] as const).map(([label, id, other, change]) => {
        const event = events.find(item => item.id === id);
        const deadline = event && nextDeadline(event, today, true);
        return <section key={label}>
          <label>{label}<select value={id} onChange={changeEvent => change(changeEvent.target.value)}>
            {events.map(item => <option key={item.id} value={item.id} disabled={item.id === other}>{item.title}</option>)}
          </select></label>
          {event && <dl>
            <div><dt>{studyLabel("Disciplines")}</dt><dd>{event.disciplines?.join(', ') || event.field || fallback}</dd></div>
            <div><dt>{studyLabel("Location")}</dt><dd>{event.location || event.country || fallback}</dd></div>
            <div><dt>{studyLabel("Event dates")}</dt><dd>{showDate(event.start)}{event.start !== event.end && ' – ' + showDate(event.end)}</dd></div>
            <div><dt>{studyLabel("Next submission")}</dt><dd>{deadline ? showDate(deadline.date) : event.submissionStatus ? 'Closed or attendance only' : 'No upcoming deadline recorded'}</dd></div>
            <div><dt>{studyLabel("Registration")}</dt><dd>{event.fees?.map(conferenceFeeLabel).join(' · ') || fallback}</dd></div>
            <div><dt>{studyLabel("Format")}</dt><dd>{event.format ? conferenceFormats[event.format] : fallback}</dd></div>
            <div><dt>{studyLabel("Publication")}</dt><dd>{event.publications?.map(item => item.outlet + ' (' + item.role + ')').join(' · ') || fallback}</dd></div>
            <div><dt>{studyLabel("Evidence")}</dt><dd>{conferenceProvenance(event)} {event.url && <External href={event.source || event.url}>View source</External>}</dd></div>
          </dl>}
        </section>;
      })}
    </div>
  </AtlasDialog>;
}
