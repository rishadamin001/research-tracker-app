import {useStudyLabels,useStudyText} from '@/components/guided/studyLabels';
import { useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { BadgeCheck, Download, Pencil, Shield } from 'lucide-react';
import { getSupabase } from '@/lib/auth/supabase';
import type { Project } from '@/lib/model';
import { download } from '@/lib/storage';
import { AccountAvatar, googleDisplayName } from './AccountAvatar';
import { EditProfile } from './EditProfile';
import { profileColumns, profileSchema, type Profile } from './profileData';
import { ResearchProfileActivity } from './ResearchProfileActivity';

type Loaded = { status: 'loading' | 'error' } | { status: 'ready'; profile: Profile; exists: boolean };

export function AccountProfile({ user, projects, ready, continueProject, openProjects, openLesson, search, openPrivacy }: {
  user: User;
  projects: Project[];
  ready: boolean;
  continueProject: (project: Project) => void;
  openProjects: () => void;
  openLesson: (lessonId: string) => void;
  search: (interest: string) => void;
  openPrivacy: () => void;
}) {
  const studyLabel=useStudyLabels();
  const localize=useStudyText();
  const [state, setState] = useState<Loaded>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const [editing, setEditing] = useState(false);
  const [notice, setNotice] = useState('');
  const id = user.id;
  const googleName = googleDisplayName(user);
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const { data, error } = await getSupabase().from('atlas_profiles').select(profileColumns)
          .eq('user_id', id).abortSignal(controller.signal).maybeSingle();
        if (error) throw error;
        const profile = data ? profileSchema.parse(data) : {
          display_name: googleName, university: '', department: '', discipline: '', experience: '' as const,
          interests: [], goals: '', biography: '', orcid: '', show_activity: true,
        };
        if (!controller.signal.aborted) setState({ status: 'ready', profile, exists: !!data });
      } catch {
        if (!controller.signal.aborted) setState({ status: 'error' });
      }
    }
    void load();
    return () => controller.abort();
  }, [id, googleName, attempt]);

  const profile = state.status === 'ready' ? state.profile : undefined;
  const name = profile?.display_name || googleName || 'Researcher';
  const joined = new Date(user.created_at);

  async function save(profile: Profile) {
    if (state.status !== 'ready') throw new Error('Profile unavailable');
    const table = getSupabase().from('atlas_profiles');
    const request = state.exists ? table.update(profile).eq('user_id', id) : table.insert({ ...profile, user_id: id });
    const { data, error } = await request.select(profileColumns).single();
    if (error) throw error;
    setState({ status: 'ready', profile: profileSchema.parse(data), exists: true });
    setNotice('Profile saved to your account.');
  }

  return <div className="atlas-profile">
    <section className="panel atlas-profile-hero" aria-labelledby="atlas-profile-title">
      <AccountAvatar user={user} name={name} />
      <div className="atlas-profile-identity"><span className="eyebrow">{studyLabel("Private profile")}</span><h1 id="atlas-profile-title">{name}</h1>
        <p>{user.email}{user.email_confirmed_at && <span className="atlas-profile-verified"><BadgeCheck size={15} aria-hidden="true" /> {studyLabel("Verified email")}</span>}</p>
        {Number.isFinite(joined.getTime()) && <small>{studyLabel("Joined")} <time dateTime={user.created_at}>{joined.toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })}</time></small>}
      </div>
      {profile && <button type="button" className="button secondary" aria-haspopup="dialog" onClick={() => setEditing(true)}><Pencil size={16} />{studyLabel("Edit profile")}</button>}
    </section>
    {notice && <p role="status">{localize(notice)}</p>}
    {state.status === 'loading' && <p role="status">{studyLabel("Loading your profile…")}</p>}
    {state.status === 'error' && <div className="panel"><p role="alert">{studyLabel("Your online profile is unavailable.")}</p>
      <button className="button secondary" onClick={() => { setState({ status: 'loading' }); setAttempt(attempt + 1); }}>{studyLabel("Retry profile")}</button></div>}
    {profile && <>
      <section className="panel">
        <div className="atlas-profile-section-heading"><h2>{studyLabel("Academic details")}</h2><span className="tag">{studyLabel("Synced to your account")}</span></div>
        <dl className="atlas-profile-details">
          {([['University', profile.university], ['Department', profile.department], ['Discipline', profile.discipline],
            ['Experience', profile.experience]] as const).map(([label, value]) =>
            <div key={label}><dt>{studyLabel(label)}</dt><dd>{value || '—'}</dd></div>)}
        </dl>
        {profile.interests.length > 0 && <ul className="atlas-profile-tags" aria-label={studyLabel("Research interests")}>
          {profile.interests.map((item, index) => <li className="tag" key={index}>{item}</li>)}</ul>}
        {profile.goals && <><h3>{studyLabel("Research goals")}</h3><p className="atlas-profile-copy">{profile.goals}</p></>}
        {profile.biography && <><h3>{studyLabel("Biography")}</h3><p className="atlas-profile-copy">{profile.biography}</p></>}
        {profile.orcid && <a href={'https://orcid.org/' + profile.orcid} target="_blank" rel="noreferrer">ORCID {profile.orcid}</a>}
      </section>
      {profile.show_activity && <ResearchProfileActivity projects={projects} ready={ready} experience={profile.experience}
        interest={[...profile.interests, profile.discipline].find(item => item.length >= 3)} continueProject={continueProject} openProjects={openProjects} openLesson={openLesson} search={search} />}
      <section className="panel">
        <h2>{studyLabel("Profile privacy")}</h2>
        <p>{studyLabel("Your academic profile is visible only to your account. Project files and learning activity stay in this browser.")}</p>
        <div className="button-row">
          <button className="button secondary" onClick={() => download('research-atlas-profile.json',
            JSON.stringify({ profile, verifiedEmail: user.email_confirmed_at ? user.email : null, joinedAt: user.created_at }, null, 2), 'application/json')}><Download size={16} />{studyLabel("Export profile")}</button>
          <button className="button secondary" onClick={openPrivacy}><Shield size={16} />{studyLabel("Privacy & data")}</button>
        </div>
      </section>
      {editing && <EditProfile profile={profile} save={save} close={() => setEditing(false)} />}
    </>}
  </div>;
}
