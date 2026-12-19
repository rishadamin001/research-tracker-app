import {useStudyLabels} from '@/components/guided/studyLabels';
import { useState, type KeyboardEvent } from 'react';
import { CornerDownLeft } from 'lucide-react';
import { AtlasDialog } from '@/components/shared/AtlasDialog';

export type AtlasCommand = { label: string; run: () => void; unavailable?: string };

export function AtlasCommands({ commands, onClose }: { commands: readonly AtlasCommand[]; onClose: () => void }) {
  const studyLabel=useStudyLabels();
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(0);
  const matches = commands.filter(command => command.label.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));
  const enabled = matches.filter(command => !command.unavailable);
  const active = enabled[selected];
  function choose(command?: AtlasCommand) {
    if (!command || command.unavailable) return;
    onClose();
    command.run();
  }
  function keyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return;
    if (event.key === 'Enter') { event.preventDefault(); choose(active); }
    if (!enabled.length || !['ArrowUp', 'ArrowDown'].includes(event.key)) return;
    event.preventDefault();
    const next = (selected + (event.key === 'ArrowDown' ? 1 : enabled.length - 1)) % enabled.length;
    setSelected(next);
    document.getElementById('atlas-command-' + matches.indexOf(enabled[next]))?.scrollIntoView({ block: 'nearest' });
  }
  return <AtlasDialog title="Atlas Command Center" onClose={onClose} description="Use the arrow keys and Enter, or choose an action. Ctrl or Command + K opens this panel from the workspace.">
    <label className="field"><span>{studyLabel("Search actions")}</span><input data-initial-focus value={query} onChange={event => { setQuery(event.target.value); setSelected(0); }} onKeyDown={keyDown}
      role="combobox" aria-autocomplete="list" aria-expanded="true" aria-controls="atlas-command-list"
      aria-activedescendant={active ? 'atlas-command-' + matches.indexOf(active) : undefined} /></label>
    <ul id="atlas-command-list" className="atlas-command-list" role="listbox" aria-label="Matching actions">
      {matches.map((command, index) => <li key={command.label} id={'atlas-command-' + index} role="option" aria-selected={command === active} aria-disabled={Boolean(command.unavailable)}
        onClick={() => choose(command)}><span>{command.label}{command.unavailable && <small>{command.unavailable}</small>}</span>{command === active && <CornerDownLeft size={15} aria-hidden="true" />}</li>)}
    </ul>
    {!matches.length && <p role="status">{studyLabel("No actions match.")}</p>}
  </AtlasDialog>;
}
