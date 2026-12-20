import {useStudyLabels,useStudyText} from '@/components/guided/studyLabels';
import { useState } from 'react';
import { Plus, X } from 'lucide-react';
import { AtlasDialog } from '@/components/shared/AtlasDialog';
import { experiences, profileSchema, type Profile } from './profileData';

export function EditProfile({ profile, save, close }: {
  profile: Profile;
  save: (profile: Profile) => Promise<void>;
  close: () => void;
}) {
  const studyLabel=useStudyLabels();
  const localize=useStudyText();
  const [draft, setDraft] = useState(profile);
  const [tag, setTag] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  function addTag() {
    const value = tag.trim();
    if (!value || draft.interests.some(item => item.toLowerCase() === value.toLowerCase()) || draft.interests.length >= 12) return;
    setDraft({ ...draft, interests: [...draft.interests, value] });
    setTag('');
  }

  return <AtlasDialog title={studyLabel("Edit profile")} onClose={() => { if (!busy) close(); }}>
    <form className="atlas-profile-form" onSubmit={async event => {
      event.preventDefault();
      const value = tag.trim();
      const interests = value && !draft.interests.some(item => item.toLowerCase() === value.toLowerCase())
        ? [...draft.interests, value] : draft.interests;
      const parsed = profileSchema.safeParse({ ...draft, interests, orcid: draft.orcid.trim().replace(/^https:\/\/orcid\.org\//i, '').toUpperCase() });
      if (!parsed.success) { setError('Check the ORCID format and use up to 12 interests.'); return; }
      setBusy(true);
      setError('');
      try { await save(parsed.data); close(); }
      catch { setError('Could not save your profile. Your edits are still here.'); }
      finally { setBusy(false); }
    }}>
      <fieldset disabled={busy}>
        {([
          ['display_name', 'Display name', 100],
          ['university', 'University', 150],
          ['department', 'Department', 150],
          ['discipline', 'Academic discipline', 100],
          ['orcid', 'ORCID iD or link', 37],
        ] as const).map(([key, label, limit]) => <label key={key} className="field">
          <span>{studyLabel(label)}</span><input data-initial-focus={key === 'display_name' ? '' : undefined} maxLength={limit}
            value={draft[key]} onChange={event => setDraft({ ...draft, [key]: event.target.value })} />
        </label>)}
        <label className="field"><span>{studyLabel("Research experience")}</span><select value={draft.experience}
          onChange={event => setDraft({ ...draft, experience: event.target.value as Profile['experience'] })}>
          <option value="">{studyLabel("Choose a level")}</option>{experiences.map(level => <option key={level} value={level}>{studyLabel(level)}</option>)}
        </select></label>
        <div className="atlas-profile-wide">
          <label className="field"><span>{studyLabel("Research interests")}</span><input value={tag} maxLength={50} disabled={draft.interests.length >= 12}
            onChange={event => setTag(event.target.value)} onKeyDown={event => {
              if (event.key === 'Enter' && !event.nativeEvent.isComposing) { event.preventDefault(); addTag(); }
            }} /></label>
          <div className="button-row atlas-profile-tags">
            {draft.interests.map(item => <button className="filter-chip" type="button" key={item} aria-label={studyLabel('Remove interest')+' ' + item}
              onClick={() => setDraft({ ...draft, interests: draft.interests.filter(value => value !== item) })}>{item} <X size={14} /></button>)}
            <button type="button" className="button secondary small" onClick={addTag} disabled={!tag.trim() || draft.interests.length >= 12}><Plus size={14} />{studyLabel("Add interest")}</button>
          </div>
        </div>
        {([['goals', 'Research goals'], ['biography', 'Biography']] as const).map(([key, label]) =>
          <label key={key} className="field atlas-profile-wide"><span>{studyLabel(label)}</span><textarea rows={3} maxLength={1000} value={draft[key]}
            onChange={event => setDraft({ ...draft, [key]: event.target.value })} /></label>)}
        <label className="preference-check atlas-profile-wide"><input type="checkbox" checked={draft.show_activity}
          onChange={event => setDraft({ ...draft, show_activity: event.target.checked })} />{studyLabel("Show device activity on My Profile")}</label>
      </fieldset>
      {error && <p role="alert" className="error">{localize(error)}</p>}
      <div className="button-row"><button className="button" disabled={busy}>{studyLabel(busy ? 'Saving…' : 'Save profile')}</button>
        <button className="button secondary" type="button" disabled={busy} onClick={close}>{studyLabel("Cancel")}</button></div>
    </form>
  </AtlasDialog>;
}
