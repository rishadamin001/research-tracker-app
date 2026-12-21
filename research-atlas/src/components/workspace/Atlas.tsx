'use client';
import './project-tools.css';
import { Today, useToolViews } from './Today';
import { Synthesis } from '../evidence/Synthesis';
import { useAtlasNavigation, mainNav, professionalNav, type View } from './useAtlasNavigation';
import { ManuscriptVersions } from './ManuscriptVersions';
import { useWorkspaceStorage } from './useWorkspaceStorage';

import { appliedResearch } from '@/lib/applied-research';
import { FocusHome, FocusMetrics } from './FocusHome';
import { FocusProfileDialog } from './FocusProfileDialog';
import { emptyFocus, focusDefaults, workspacePolicy, type FocusProfile } from '@/lib/focus-studio';
import './focus-studio.css';
import {studyText} from '../guided/studyLabels';
import {GuidedContext,usePersonalization} from '../guided/context';
import {Setup,Personalize} from '../guided/Setup';
import { ProjectActions, ProjectActionDialog } from './ProjectActions';
import { HomeHelp } from './HomeHelp';
import { AtlasHome } from './AtlasHome';
import { IdeaLab } from './IdeaLab';
import { freshIdea, ideaJourney, ideaKey, ideaSummary, intents, readIdea, type IdeaDraft } from '@/lib/idea-lab';

import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { AtlasCommands, type AtlasCommand } from './AtlasCommands';
import { WorkspaceModeDialog, workspaceModes } from './WorkspaceModeDialog';
import {StudyHelp} from '../guided/StudyHelp';
import { MissionReturn } from '../guided/NextAction';
import { forgetMission, keepMissionAfterRename } from '@/lib/mission';
import { MobileNavigation, MobileToolbarHelp, MobileToolbarMore } from './MobileNavigation';
import { CircleAlert, LoaderCircle, FilePenLine } from 'lucide-react';
import { resetTutorialProgress } from '@/components/onboarding/onboardingStorage';
import { FocusStudioGuide } from '@/components/onboarding/FocusStudioGuide';
import { hasSectionWalkthrough, SectionWalkthrough } from '@/components/onboarding/SectionWalkthrough';
import './workspace-modes.css';
import { ArrowDownToLine, ArrowRight, BookOpen, Check, ChevronDown, ClipboardCheck, Command, Compass, FolderOpen, LibraryBig, Maximize2, Menu, Minimize2, PanelLeftClose, PanelLeftOpen, Plus, Search, Settings, X } from 'lucide-react';
import { createProject, projectSchema, matrixCsv, protocolMarkdown, addPaper, type Project } from '@/lib/model';
import { bookmarkLimit, institutionBookmark, mergeScholarBookmarks, sameBookmark, type LibraryCategory, type ScholarBookmark } from '@/lib/scholar-bookmarks';
import { appVersion, backupLimitBytes, createBackup, parseBackupFile, type BackupManifest, type ImportedBackup } from '@/lib/backup';
import { DecisionLog } from '@/components/planning/DecisionLog';
import { collectLibrary, libraryIdentity, libraryPaper, mergeRetainedReferences, type RetainedReference } from '@/lib/atlas-library';
import { download } from '@/lib/storage';
import { disciplines } from '@/lib/content';
import { nextTask, roadmap, taskStatus, updateProject } from '@/lib/workflow';
import { readFocusProfile, writeFocusProfile, readPreferences, writePreferences, type Preferences } from '@/lib/preferences';
import { defaultDeskSourceFilters, retainDeskSourceFilters, saveDeskSourceFilters } from '@/lib/evidence-desk';
import { PlanningWorkspace } from '@/components/planning/PlanningWorkspace';
import { BulkScreening } from '@/components/evidence/BulkScreening';
import { EvidenceWorkspace } from '@/components/evidence/EvidenceWorkspace';
import { PaperSearch } from '@/components/discovery/PaperSearch';
import { SearchNotebook } from '@/components/discovery/SearchNotebook';
import { ExecutionWorkspace } from './ExecutionWorkspace';
import { PlannerWorkbench } from '@/components/planning/PlannerWorkbench';
import { PrivacyData } from '@/components/settings/PrivacyData';
import { BackupStatus } from '@/components/settings/BackupStatus';
import { BackupFileCheckStatus } from '@/components/settings/BackupFileCheckStatus';
import { backupDateKey, lastBackupDate } from '@/lib/backup-status-storage';
import { NewProjectDialog } from './NewProjectDialog';
import { EncryptedBackupTools } from '@/components/settings/EncryptedBackupTools';
import { ContextGuide } from '@/components/planning/ContextGuide';
import { ManuscriptEntry, WritingLoadBoundary } from '@/components/writing/WritingLoader';
import { ReferenceExchange } from '@/components/references/ReferenceExchange';
import { WorkspacePreferences } from '@/components/settings/WorkspacePreferences';
import { InstallApp, InstallRecommendation } from './InstallApp';
import './discipline-explorer.css';
import { DuplicateReview } from '@/components/evidence/DuplicateReview';
import { PublicInformation } from '@/components/settings/PublicInformation';
import { projectContext } from '@/lib/project-context';
import { CompanionActivity } from './CompanionActivity';
import { ResearchQuest } from './ResearchQuest';
import { CompanionOverview } from './CompanionOverview';
import { NextAction, ProjectShell, ResearchDashboard } from './CoherentWorkspace';
import { primaryDestination } from '@/lib/workspace-navigation';
import { AtlasLibrary } from '@/components/references/AtlasLibrary';
import { ProjectHistory } from './ProjectHistory';
import { StorageRecovery } from '@/components/settings/StorageRecovery';
import { AtlasJourney } from '@/components/learning/AtlasJourney';
import { ContextualGuidance } from '@/components/onboarding/ContextualGuidance';
import { showResearchHint } from '@/components/onboarding/researchHints';
import { AtlasDialog } from '@/components/shared/AtlasDialog';
import { WorkspaceOrientation } from '@/components/onboarding/WorkspaceOrientation';
import { hasJourneyDraft, journeyPaperKey, journeyKey, journeySeed, mergeJourneyProject, readJourney, type JourneyDraft } from '@/lib/atlas-journey';
import { ResearchReadiness } from '@/components/planning/ResearchReadiness';
import { ResearchNotebook } from '@/components/evidence/ResearchNotebook';
import { TaskStatusBadge } from './TaskStatusBadge';
import { AccountAccess } from '@/components/auth/AccountAccess';
import { SupabaseAccount } from '@/components/auth/SupabaseAccount';
import { AccountProfile } from '@/components/auth/AccountProfile';
import { useAtlasSession } from '@/components/auth/useAtlasSession';
import { rememberRecentProject } from '@/components/auth/profileData';

const supabaseAccounts = import.meta.env.VITE_SUPABASE_AUTH_ENABLED === 'true';
const accountsAvailable = import.meta.env.VITE_ACCOUNT_FEATURES_ENABLED === 'true' || supabaseAccounts;
import { mergeReferenceManagers, type ReferenceManager as Manager } from '@/lib/reference-manager';
const ResearchBudget = lazy(() => import('../toolbar/ResearchBudget'));
const FocusToolbar = lazy(() => import('../toolbar/FocusToolbar'));
const ReferenceManager = lazy(() => import('../toolbar/ReferenceManager'));
const MissionPlayer = lazy(() => import('../guided/MissionPlayer').then(m=>({default:m.MissionPlayer})));
const ResearchPlanner = lazy(() => import('@/components/learning/ResearchPlanner').then(m=>({default:m.ResearchPlanner})));
const ConferencePlanner = lazy(() => import('@/components/conferences/ConferencePlanner').then(m=>({default:m.ConferencePlanner})));
const PublishHub = lazy(() => import('@/components/publishing/PublishHub').then(m=>({default:m.PublishHub})));
const EvidenceDesk = lazy(() => import('@/components/evidence/EvidenceDesk').then(m=>({default:m.EvidenceDesk})));
const ScholarExplorer = lazy(() => import('@/components/discovery/ScholarExplorer'));

export default function Atlas() {
  const account = useAtlasSession(supabaseAccounts);
  const {
    view: routeView, searchTopic, missionPhrase, setMissionPhrase, scholarRoute, libraryCategory, reusedSearch, sourceSelection, setSourceSelection, currentRoute, literatureLayout,
    setLiteratureLayout, evidenceEditing, evidenceEditingRef, zenWriting, setZenWriting,
    journeyDeparture, immersiveJourney: journeyOverride, setImmersiveJourney, pendingJourneyExit, setPendingJourneyExit,
    notice, setNotice, publishTool, mobile, setMobile, isPhone, mobileSheet, setMobileSheet,
    projectAction, setProjectAction, main, go, openSource, setOpenEdits, openNote
  } = useAtlasNavigation();
  const [preferences, setPreferences] = useState(readPreferences);
  const policy = workspacePolicy(preferences);
  const view = !policy.focus && ['toolbar','references','budget'].includes(routeView) ? 'overview' : routeView;
  const featureAccent = view === 'guide' || view === 'primer' ? 'learning'
    : ['paper-search', 'discover', 'explore'].includes(view) ? 'discovery'
    : ['screen', 'extract', 'library', 'notebook'].includes(view) ? 'evidence'
    : view === 'writing' ? 'writing'
    : ['publish-hub', 'publication', 'conferences'].includes(view) ? 'publishing'
    : ['roadmap', 'topic', 'question', 'methods', 'data'].includes(view) ? 'planning' : view === 'account-profile' ? 'profile' : view === 'projects' ? 'projects' : undefined;
  const [workspaceModeOpen, setWorkspaceModeOpen] = useState(false);
  const [tutorialEpoch, setTutorialEpoch] = useState(0);
  const [guidedActivationRequested, requestGuidedActivation] = useState(false);
  const [commandsOpen, setCommandsOpen] = useState(false);
  const {
    projects, setProjects, retained, setRetained, bookmarks, setBookmarks, manager, setManager, active, ready, saveState, setSaveState,
    storageConflict, setStorageConflict, storageOperation, setStorageOperation, recoveryRaw,
    setRecoveryRaw, loadFailed, saveRevision, diskRevision, savedLocalRevision, writeBlocked,
    selectProject, markDirty, applySync, mutateProject
  } = useWorkspaceStorage(evidenceEditingRef, setNotice);
  const [postponed, setPostponed] = useState<{ projectId: string; token: string }[]>([]);
  const [searchActivity, setSearchActivity] = useState<{ projectId: string; paperIds: ReadonlySet<string> }>();
  const [reviewReload, setReviewReload] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [welcomeSettled, setWelcomeSettled] = useState(false);
  const [backupDate, setBackupDate] = useState(lastBackupDate);
  const [discoverySection, setDiscoverySection] = useState<'search' | 'notebook'>('search');
  const [backupOpen, setBackupOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [manuscriptEntry, setManuscriptEntry] = useState(false);
  const [idea, setIdea] = useState(readIdea);
  const [ideaOpen, setIdeaOpen] = useState(false);
  const [createdIdea, setCreatedIdea] = useState<string>();
  useEffect(() => {
    if (view !== 'overview') setIdeaOpen(false);
  }, [view]);
  useEffect(() => {
    if (!createdIdea || saveState !== 'Saved on this device' || !projects.some(item => item.id === createdIdea)) return;
    try {
      localStorage.removeItem(ideaKey);
      setIdea(undefined);
    } catch { /* Keep the draft if device storage is unavailable. */ }
    setCreatedIdea(undefined);
  }, [createdIdea, projects, saveState]);
  const [newDiscipline, setNewDiscipline] = useState('');
  const [newGoal, setNewGoal] = useState('');
  const [newExperience, setNewExperience] = useState('');
  const [imported, setImported] = useState<Project[] | null>(null);
  const [bookmarkNotice, setBookmarkNotice] = useState<ScholarBookmark>();
  const [importedBookmarks, setImportedBookmarks] = useState<ScholarBookmark[]>([]);
  const [importedManager, setImportedManager] = useState<Manager>();
  const [importedReferences, setImportedReferences] = useState<RetainedReference[]>([]);
  const [importManifest, setImportManifest] = useState<BackupManifest | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const projectTitle = useRef<HTMLInputElement>(null);
  const mobileProjectOpener = useRef<HTMLButtonElement | null>(null);
  const [resumeImport,setResumeImport]=useState(false);
  const [choosing,setChoosing]=useState(false);
  useEffect(()=>{if(view==='library' && resumeImport && !choosing && !dialog.current?.open)setResumeImport(false);},[view,resumeImport,choosing]);
  const [seedPaper,setSeedPaper]=useState<Project['papers'][number]>();
  const [journeySearch,setJourneySearch]=useState(()=>{
    try { return sessionStorage.getItem('atlas-return-journey') || ''; } catch {return '';}
  });
  const returning = view === 'paper-search' && journeySearch ? readJourney() : undefined;
  const journeyTarget = returning?.transferId===journeySearch && returning.step==='papers' &&
    new URLSearchParams(window.location.hash.split('?')[1]).get('plan')==='1' ? returning : undefined;
  function searchFromJourney(query:string) {
    if (!journeyDeparture.current?.()) return;
    const id=readJourney().transferId;
    try { sessionStorage.setItem('atlas-return-journey',id); } catch { /* In-memory return still works. */ }
    setJourneySearch(id);setDiscoverySection('search');go('paper-search',query,undefined,undefined,undefined,true);
  }
  function returnToJourney(){
    try {sessionStorage.removeItem('atlas-return-journey');} catch { /* optional */ }
    setJourneySearch('');go('primer');
  }
  function addToJourney(paper:Project['papers'][number],search?:Project['searches'][number]){
    const current=readJourney();
    if(current.transferId!==journeySearch || current.step!=='papers'){setNotice('Your draft changed. Return to Atlas Journey first.');return;}
    if(current.papers.some(item=>journeyPaperKey(item)===journeyPaperKey(paper))){setNotice('Already in your plan.');return;}
    if(current.papers.length>=30){setNotice('Your plan holds 30 papers. Remove a paper before adding another.');return;}
    current.papers.push(libraryPaper(paper));
    if(search && !current.searches.some(item=>item.run?.id===search.run?.id))current.searches=[...current.searches,search].slice(-20);
    try {localStorage.setItem(journeyKey,JSON.stringify(current));setNotice('Added to Atlas Journey.');} catch {setNotice('Could not save this paper to your draft.');}
  }
  const onProjectCreated = useRef<((id: string) => void) | undefined>(undefined);
  const importRevision = useRef(0);
  useEffect(() => () => { ++importRevision.current; }, [view]);

  const project = projects.find(item => item.id === active);
  const current = roadmap.find(task => task.id === view);
  const projectId = project?.id;

  const guidedCompanion = policy.contextual;
  const navigation = policy.focus ? professionalNav : mainNav;
  const activeNav = policy.focus && (view === 'writing' || view === 'extract') ? view : primaryDestination(view);
  const scope = account.user?.id ?? 'guest';
  const guided=usePersonalization(scope,policy.guided && view!=='writing' && !manuscriptEntry,preferences.theme,goal=>{
    if(goal==='learn') startGuidedResearch();
    else if(goal==='topic'||goal==='question') openIdeaLab();
    else if(goal==='papers') openDiscover();
    else if(goal==='projects') go('projects');
    else if(goal==='publish') go('publish-hub');
    else go('overview');
  });
  const {bn,t,prefs,active:personalized}=guided.value;
  const guidedHome = policy.guided && view==='overview';
  const mission = policy.guided && view==='roadmap' && !!project && !prefs.tools;
  const loadingTool=<p role="status">{bn?'খোলা হচ্ছে…':'Opening…'}</p>;
  const beginner = personalized && prefs.experience!=='research';
  const immersiveJourney = journeyOverride ?? (view==='primer' && beginner);
  const styled=personalized||guided.editing||guided.value.enabled&&prefs.step>0;
  const displayTheme=styled?prefs.appearance:preferences.theme;
  const views = useToolViews(scope);
  const storedProfile = useMemo(() => readFocusProfile(scope), [scope]);
  const [editedProfile,setEditedProfile] = useState<{scope:string; profile:FocusProfile}>();
  const [profileDialog,setProfileDialog] = useState<string>();
  const setupOnHome = policy.focus && view === 'overview' && ready && !storageConflict && !recoveryRaw && !storageOperation;
  const localProfile = editedProfile?.scope === scope ? editedProfile.profile : storedProfile;
  const focus = policy.focus && !account.loading ? localProfile ?? emptyFocus : emptyFocus;
  const editFocus = () => setProfileDialog(scope);
  function saveFocus(profile: FocusProfile) {
    setEditedProfile({scope,profile});
    if (!writeFocusProfile(scope,profile)) setNotice('Focus preferences apply in this tab only. Browser storage is unavailable.');
    setProfileDialog(undefined);
  }
  function navigatePrimary(id: View) {
    if (id === 'writing') { setMobileSheet(undefined); setMobile(false); openWriting(); }
    else go(id);
  }
  const contextProject = view === 'roadmap' || (policy.focus && view === 'overview') || (guidedCompanion && current && view !== 'writing') ? project : undefined;
  const context = useMemo(() => contextProject && projectContext(contextProject), [contextProject]);
  const activity = searchActivity?.projectId === projectId ? searchActivity : undefined;
  const keywordTopic = view === 'discover' && activity ? project?.topic.trim().slice(0, 300) : undefined;
  const activityKeywords = useMemo(() => keywordTopic ? { text: keywordTopic } : undefined, [keywordTopic]);
  const activityDone = Boolean(activity && saveState === 'Saved on this device' && project?.papers.some(paper => !activity.paperIds.has(paper.id)));
  function startCompanionSearch() {
    if (!project) return;
    if (!activity) setSearchActivity({ projectId: project.id, paperIds: new Set(project.papers.map(paper => paper.id)) });
    go('guide', 'companion-search');
  }
  function leaveCompanionSearch() {
    setSearchActivity(undefined);
    go('roadmap');
  }
  useEffect(() => {
    if (ready && projectId && (current || view === 'roadmap' || view === 'notebook' || view === 'history')) rememberRecentProject(projectId);
  }, [ready, projectId, view, current]);
  const next = project && nextTask(project);
  const status = project && current && taskStatus(project, current.id);
  const visibleTasks = context?.milestones.filter(task => !preferences.openTasksOnly || task.status !== 'Complete') ?? [];

  function changePreferences(patch: Partial<Preferences>) {
    if (patch.interfaceMode === 'expert' && !localProfile && !account.loading) editFocus();
    if (patch.interfaceMode === 'guided' && (view === 'references' || view === 'toolbar' || view === 'budget')) go('overview');
    if (patch.interfaceMode) requestGuidedActivation(patch.interfaceMode === 'guided');

    const updated = { ...preferences, ...patch };
    setPreferences(updated);
    if (!writePreferences(updated)) setNotice('Your display changes apply until you close this page. Browser storage is unavailable.');
  }

  const inZen = view === 'writing' && Boolean(project) && zenWriting;
  const [writingNavCollapsed, setWritingNavCollapsed] = useState(false);
  useEffect(() => {
    function shortcuts(event: KeyboardEvent) {
      if (event.defaultPrevented || event.isComposing || document.querySelector('dialog[open], .tour-coach')) return;
      if (inZen && event.key === 'Escape') { setZenWriting(false); return; }
      if ((event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey && event.key.toLowerCase() === 'k' &&
          !(event.target instanceof Element && event.target.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])'))) {
        event.preventDefault(); setCommandsOpen(true);
      }
    }
    window.addEventListener('keydown', shortcuts);
    return () => window.removeEventListener('keydown', shortcuts);
  }, [inZen, setZenWriting]);

  function screenSavedPaper(projectId: string, paperId: string) {
    if (evidenceEditingRef.current) { setNotice('Save or cancel your open edits before switching sources.'); return; }
    const destination = projects.find(item => item.id === projectId);
    if (!destination) return;
    selectProject(projectId);
    if (paperId && destination.papers.filter(item => item.id === paperId).length === 1) {
      openSource('screen', paperId);
    } else {
      go('screen');
      setNotice('Select the saved copy to screen. This reference has a missing or shared identifier.');
    }
  }

  function update(patch: Partial<Project>) {
    if (project && policy.guided) {
      if (patch.notebookNotes && !project.notebookNotes?.length && patch.notebookNotes.length) showResearchHint('notebook');
      if (patch.writingStudio?.citations.length && !project.writingStudio?.citations.length) showResearchHint('citation');
      if (patch.papers?.some(p=>p.evidenceClaims?.length) && !project.papers.some(p=>p.evidenceClaims?.length)) showResearchHint('evidence');
      if (patch.papers?.some(p=>p.decision!=='unreviewed') && !project.papers.some(p=>p.decision!=='unreviewed')) showResearchHint('screening');
    }
    markDirty();
    setProjects(items => items.map(item => {
      if (item.id !== active) return item;
      const done = view === 'discover' && activity?.projectId === item.id && patch.papers?.some(paper => !activity.paperIds.has(paper.id));
      return updateProject(item, done && !item.lessons.includes('companion-search') ? { ...patch, lessons: [...item.lessons, 'companion-search'] } : patch);
    }));
  }

  function resumeResearch() {
    if (prefs.tools) guided.value.change({tools:false});
    go('roadmap');
  }

  function startGuidedResearch() {
    go('primer');
  }

  function openIdeaLab() {
    if (view !== 'overview') {
      go('overview');
      if (window.location.hash !== '#overview') return;
    }
    setIdeaOpen(true);
  }

  function openDiscover() {
    setDiscoverySection('search');
    go('paper-search');
  }

  function openNewProject() {
    openNewProjectDialog();
  }

  function openWriting() {
    if (project) go('writing');
    else if (ready) setManuscriptEntry(true);
  }

  function openNewProjectDialog(onCreated?: (id: string) => void, manual=false, source?:Project['papers'][number]) {
    if (evidenceEditingRef.current) { setNotice('Save or cancel your open edits before starting another project.'); return; }
    if (!ready) return;
    if (projects.length >= 100) { setNotice('Back up and remove an old project before adding another.'); return; }
    if (!newDiscipline && focus.disciplines.length === 1) setNewDiscipline(focus.disciplines[0]);
    if (view === 'primer' && !newExperience) setNewExperience('Beginner');
    onProjectCreated.current = onCreated;
    setResumeImport(Boolean(onCreated && view==='library'));
    setSeedPaper(source);
    if(policy.guided && !manual){setChoosing(true);return;}
    dialog.current?.showModal();
    projectTitle.current?.focus();
  }

  function beginJourney(papers:boolean) {
    if(journeyDeparture.current && !journeyDeparture.current()){setChoosing(false);setSeedPaper(undefined);return;}
    const draft=readJourney();
    if(papers)draft.step='papers';
    if(seedPaper && !draft.papers.some(p=>journeyPaperKey(p)===journeyPaperKey(seedPaper))){
      if(draft.papers.length>=30){setNotice('Your plan already has 30 papers. Choose manual setup or remove a paper first.');setChoosing(false);setSeedPaper(undefined);return;}
      draft.papers.push(libraryPaper(seedPaper));
    }
    try {localStorage.setItem(journeyKey,JSON.stringify(draft));}
    catch {setNotice('Could not save the draft. Check your browser storage.');setChoosing(false);setSeedPaper(undefined);return;}
    setChoosing(false);setSeedPaper(undefined);setJourneyEpoch(value=>value+1);go('primer');
  }
  const [journeyEpoch,setJourneyEpoch]=useState(0);
  function transferJourney(draft: JourneyDraft, destination: string) {
    if (!ready || loadFailed.current || writeBlocked.current || storageOperation || evidenceEditingRef.current) {
      return 'Resolve the open workspace or storage issue before transferring. Your draft remains in Atlas Journey.';
    }
    const existing = projects.find(item => item.id === (destination || draft.transferId));
    if (destination && !existing) return 'This project is no longer available. Choose another destination.';
    if (!existing && projects.length >= 100) return 'Free a project slot or choose an existing project.';
    const seed = journeySeed(draft);
    const item = existing ? mergeJourneyProject(existing, draft) : {
      ...createProject(seed.title), id: draft.transferId, discipline: seed.discipline, topic: seed.topic, goal: seed.goal,
      experience: seed.experience, setting: seed.setting, questionDraft: seed.questionDraft || undefined,
      topicIdeas: seed.topicIdeas, constraints: seed.constraints, papers: seed.papers, searches: seed.searches,
    };
    markDirty();
    setProjects(items => existing ? items.map(entry => entry.id === item.id ? { ...item, updatedAt: new Date().toISOString() } : entry) : [item, ...items]);
    selectProject(item.id); guided.value.change({tools:false}); finishGuidedCreation();
    return undefined;
  }

  function changeIdea(draft: IdeaDraft) {
    setIdea(draft);
    try {
      localStorage.setItem(ideaKey, JSON.stringify(draft));
      return true;
    } catch { return false; }
  }

  function createFromIdea(draft: IdeaDraft) {
    if (!ready || loadFailed.current || writeBlocked.current || storageOperation || evidenceEditingRef.current) {
      return 'Resolve the open workspace or storage issue before creating a project.';
    }
    if (!draft.topic.trim()) return 'Choose a topic before creating your project.';
    if (projects.length >= 100) return 'Back up and remove an old project before adding another.';
    const summary = ideaSummary(draft);
    const item = projectSchema.safeParse({
      ...createProject(summary.title), discipline: draft.subject, domain: draft.topic.trim(), topic: draft.topic.trim(),
      purpose: intents[draft.intent].purpose, goal: draft.intent === 'unsure' ? '' : intents[draft.intent].goal,
      setting: draft.context.trim(), questionDraft: summary.question,
    });
    if (!item.success) return 'Some details could not be saved. Check your title and question.';
    setCreatedIdea(item.data.id);
    addCreatedProject(seedPaper ? addPaper(item.data,seedPaper) : item.data);
    setSeedPaper(undefined);
    setIdeaOpen(false);
    setNotice('');
    finishGuidedCreation();
    return undefined;
  }

  function finishGuidedCreation(){
    onProjectCreated.current=undefined;
    if(resumeImport){go('library');}
    else go('roadmap');
  }

  function openJourneyFromIdea(draft: IdeaDraft) {
    if (!hasJourneyDraft()) {
      try { localStorage.setItem(journeyKey, JSON.stringify(ideaJourney(draft))); }
      catch { return 'Could not prepare Atlas Journey on this device. Your idea is still here.'; }
      try { localStorage.removeItem(ideaKey); setIdea(undefined); }
      catch { /* The existing Journey is now the canonical draft. */ }
    }
    setIdeaOpen(false);
    beginJourney(false);
    return undefined;
  }

  function addCreatedProject(item: Project) {
    markDirty();
    setProjects(items => [item, ...items]);
    selectProject(item.id);
  }

  function create() {
    const item = createProject(newTitle.trim() || 'Untitled research project');
    item.discipline = newDiscipline;
    item.goal = newGoal;
    item.experience = newExperience;
    addCreatedProject(seedPaper ? addPaper(item,seedPaper) : item);
    setSeedPaper(undefined);
    setNewTitle(''); setNewGoal(''); setNewDiscipline(''); setNewExperience('');
    setResumeImport(false);
    const onCreated = onProjectCreated.current;
    onProjectCreated.current = undefined;
    dialog.current?.close();
    if (onCreated) onCreated(item.id);
    else if (view !== 'guide') go('profile');
  }

  function searchDiscipline(topic: string) {
    if (!ready) return;
    const discipline = disciplines.find(item => item.name === topic || item.domains.includes(topic));
    if (!discipline) return;

    if (!project) {
      if (projects.length >= 100) {
        setNotice('Open an existing project from My projects to start this search.');
        return;
      }
      const newProject = createProject(`${topic} literature`);
      newProject.discipline = discipline.name;
      if (discipline.name !== topic) newProject.domain = topic;
      markDirty();
      setProjects(items => [newProject, ...items]);
      selectProject(newProject.id);
      setNotice(`Created a local project for ${topic} so you can save papers as you search.`);
    }

    go('discover', topic);
  }

  function recordBackupDownload(createdAt: string) {
    setBackupDate(createdAt);
    try { localStorage.setItem(backupDateKey, createdAt); } catch { /* Backup still downloads. */ }
  }

  const bookmarksDisabled = !ready || storageOperation || storageConflict || Boolean(recoveryRaw) || loadFailed.current;
  function onToggleBookmark(item: ScholarBookmark) {
    if (bookmarksDisabled || writeBlocked.current) return;
    const saved = bookmarks.some(record => sameBookmark(record, item));
    if (!saved && bookmarks.length >= bookmarkLimit) {
      setNotice('Library holds 500 researcher and institution bookmarks. Remove one before saving another.');
      return;
    }
    markDirty();
    setBookmarks(records => saved ? records.filter(record => !sameBookmark(record, item)) : mergeScholarBookmarks(records, [item]));
    setBookmarkNotice(saved ? undefined : item);
  }
  function onResolveInstitution(item: Parameters<typeof institutionBookmark>[0]) {
    if (bookmarksDisabled || writeBlocked.current) return;
    const identity = institutionBookmark(item);
    const matches = bookmarks.filter(bookmark => sameBookmark(bookmark, identity));
    const existing = matches[0];
    if (existing?.kind !== 'institution' || (matches.length === 1 && existing.ror && existing.openAlex)) return;
    markDirty();
    setBookmarks(records => mergeScholarBookmarks(records, [identity]));
  }
  const scholarBookmarks = { bookmarks, bookmarksDisabled, onToggleBookmark };
  const openLibraryCategory = (category: LibraryCategory) => {
    setBookmarkNotice(undefined);
    go('library', undefined, undefined, undefined, undefined, false, category);
  };

  function clearBackupPreview() {
    const revision = ++importRevision.current;
    setImported(null);
    setImportedManager(undefined);
    setImportManifest(null);
    setImportedReferences([]);
    setImportedBookmarks([]);
    return revision;
  }

  function acceptBackupPreview(backupFile: ImportedBackup, revision: number) {
    if (revision !== importRevision.current) return false;
    setImported(backupFile.projects);
    setImportedManager(backupFile.manager);
    setImportedReferences(backupFile.retained ?? []);
    setImportedBookmarks(backupFile.bookmarks ?? []);
    setImportManifest(backupFile.manifest);
    return true;
  }

  async function backup() {
    if (!ready) return;
    try {
      const data = await createBackup(projects, { sourceOrigin: window.location.origin, preferences, retained, bookmarks, manager });
      download('research-atlas-backup.json', JSON.stringify(data, null, 2), 'application/json');
      recordBackupDownload(data.createdAt);
    } catch (error) { setNotice(error instanceof Error ? error.message : 'Could not prepare this backup. Your projects remain in this tab.'); }
  }

  async function exportProjectBackup(item: Project) {
    try {
      const data = await createBackup([item], { sourceOrigin: window.location.origin });
      download('research-atlas-project-backup.json', JSON.stringify(data, null, 2), 'application/json');
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Could not prepare the project backup.');
    }
  }

  function importBackup() {
    if (!ready || !imported || writeBlocked.current || storageOperation) return;
    let mergedManager;
    try { mergedManager = mergeReferenceManagers(manager, importedManager); }
    catch { setNotice('This backup would exceed a Reference Manager limit. No changes were made.'); return; }
    const mergedBookmarks = mergeScholarBookmarks(bookmarks, importedBookmarks);
    if (mergedBookmarks.length > bookmarkLimit) { setNotice('This import would exceed the 500 Library bookmark limit.'); return; }
    if (imported.length + projects.length > 100) { setNotice('This import would exceed the 100-project limit.'); return; }
    const copies = imported.map(item => ({ ...item, id: crypto.randomUUID(), title: `${item.title.slice(0, 19989)} (imported)` }));
    markDirty();
    if (copies.length) setProjects(items => [...copies, ...items]);
    if (importedManager) setManager(mergedManager);
    if (importedBookmarks.length) setBookmarks(mergedBookmarks);
    if (importedReferences.length) setRetained(records => mergeRetainedReferences(records, importedReferences));
    if (copies[0]) selectProject(copies[0].id);
    clearBackupPreview();
    setNotice(`${copies.length} project${copies.length === 1 ? '' : 's'} imported as new copies.${importedManager ? ' Reference Manager restored.' : ''}${importedReferences.length ? ' Library references restored.' : ''}${importedBookmarks.length ? ' Library bookmarks restored.' : ''}`);
  }

  function saveLibraryPapers(papers: Project['papers']) {
    const records = papers.map(paper => ({ key: libraryIdentity(paper), paper: libraryPaper(paper) }))
      .filter(record => record.key !== 'id:');
    if (!records.length) return false;
    markDirty();
    setRetained(current => mergeRetainedReferences(current, records));
    return true;
  }

  function savePaperToNewProject(paper: Project['papers'][number]) {
    openNewProjectDialog(() => {
      go('library');
      setNotice('Paper saved to your new project.');
      requestAnimationFrame(() => showResearchHint('paper'));
    },false,paper);
  }

  function projectMenu(item:Project){
    return <ProjectActions disabled={storageOperation||evidenceEditing||!ready} open={()=>setProjectAction({kind:'menu', project:item})}/>;
  }

  async function changeProject(action:Parameters<typeof mutateProject>[0]) {
    const result=await mutateProject(action);
    setProjectAction(undefined);
    if(action.kind==='remove'){
      forgetMission(action.id);
      saveDeskSourceFilters(action.id, defaultDeskSourceFilters);
      if (!result.projects.length) go('overview');
      setNotice(bn?'প্রকল্প মুছে ফেলা হয়েছে।':'Project deleted.');
      requestAnimationFrame(()=>main.current?.focus({preventScroll:true}));
    } else {
      const before=projects.find(item=>item.id===action.id);
      const after=result.projects.find(item=>item.id===action.id);
      if(before && after)keepMissionAfterRename(before,after);
      setNotice(bn?'প্রকল্পের নাম বদলানো হয়েছে।':'Project renamed.');
    }
  }

  function advance() {
    if (!current) return;
    go(roadmap[roadmap.findIndex(task => task.id === current.id) + 1]?.id ?? 'roadmap');
  }

  const versions = project && <ManuscriptVersions key={project.id} project={project} update={update}
    saveState={saveState} full={projects.length >= 100}
    blocked={!ready || storageOperation || writeBlocked.current || loadFailed.current || evidenceEditing}
    restore={copy => {
      markDirty();
      setProjects(items => [copy, ...items]);
      selectProject(copy.id);
      go('writing');
      setNotice('Opened ' + copy.title + '. Your original project is unchanged.');
    }} />;
  const requireProject = project ? undefined : 'Open or create a project first.';
  const activePapers = project?.papers;
  const pendingPaper = useMemo(() => {
    const ids = new Map<string, number>();
    for (const paper of activePapers ?? []) ids.set(paper.id, (ids.get(paper.id) ?? 0) + 1);
    return activePapers?.find(paper => (paper.decision === 'unreviewed' || paper.decision === 'maybe') && paper.id && ids.get(paper.id) === 1);
  }, [activePapers]);
  const commandActions: AtlasCommand[] = [
    { label: 'New project', run: openNewProject },
    { label: 'Practice in Academy', run: () => go('guide') },
    { label: 'Open submission tracker', run: () => go('publish-hub', undefined, undefined, 'submission'), unavailable: requireProject },
    { label: 'Open project history and versions', run: () => go('history'), unavailable: requireProject },
    { label: 'Open Home', run: () => go('overview') },
    { label: 'Open Atlas Journey', run: () => go('primer') },
    { label: 'Open active project', run: () => go('roadmap'), unavailable: requireProject },
    { label: 'Switch project', run: () => go('projects') },
    { label: 'Find academic papers', run: () => go('paper-search') },
    { label: 'Open Library and reference exports', run: () => go('library') },
    { label: 'Review unscreened papers', run: () => { if (pendingPaper) openSource('screen', pendingPaper.id); }, unavailable: pendingPaper ? undefined : requireProject ?? 'No unambiguous source is awaiting screening.' },
    { label: 'Open Evidence Desk', run: () => go('extract'), unavailable: requireProject },
    { label: 'Open Research Notebook', run: () => go('notebook'), unavailable: requireProject },
    { label: 'Open Atlas Manuscript Studio and citations', run: openWriting },
    { label: 'Find conferences', run: () => go('publish-hub', undefined, undefined, 'conferences') },
    { label: 'Open Journal Match', run: () => go('publish-hub', undefined, undefined, 'match') },
    { label: 'Open Preferences', run: () => go('preferences') },
    { label: 'Switch workspace mode', run: () => setWorkspaceModeOpen(true) },
  ];

  const projectList = <div className="project-grid">{projects.map(item => <article key={item.id} className="panel journey-project">{policy.guided?<div className="journey-project-heading"><h2>{item.title}</h2>{projectMenu(item)}</div>:<h2>{item.title}</h2>}<p>{item.discipline} · {bn?'সংরক্ষিত তথ্যসূত্র '+item.papers.length.toLocaleString('bn-BD'):item.papers.length+' saved references'}</p>
    <div className="button-row"><button className="button" onClick={() => { selectProject(item.id); go('roadmap'); }}>{t("Open roadmap")}</button><button className="button secondary" aria-haspopup="dialog" onClick={()=>setProjectAction({kind:'export',project:item})}>{t("Export project")}</button>{policy.focus && <button className="text-button danger" aria-haspopup="dialog" onClick={()=>setProjectAction({kind:'remove',project:item})}>{t("Delete project")}</button>}</div>
  </article>)}</div>;
  const recovery = <StorageRecovery revision={diskRevision.current} disabled={saveRevision.current !== savedLocalRevision.current || saveState === 'Saving…' || loadFailed.current || storageConflict} onBusyChange={setStorageOperation} onRestored={workspace => {
    diskRevision.current = workspace.revision;
    loadFailed.current = false;
    writeBlocked.current = false;
    setStorageConflict(false);
    setRecoveryRaw('');
    savedLocalRevision.current = saveRevision.current;
    retainDeskSourceFilters(new Set(workspace.projects.map(item => item.id)));
    setProjects(workspace.projects);
    setRetained(workspace.retained ?? []);
    setBookmarks(workspace.bookmarks ?? []);
    setManager(workspace.manager);
    setBookmarkNotice(undefined);
    selectProject(workspace.projects[0]?.id ?? '');
    setSaveState('Saved on this device');
    requestAnimationFrame(() => main.current?.focus({ preventScroll: true }));
  }} notify={setNotice} />;

  return <GuidedContext.Provider value={guided.value}><div lang={bn?'bn-BD':undefined} data-palette={styled?prefs.palette:undefined} className="app-shell journey-shell" onClickCapture={event => {
    // Safari leaves pointer-activated buttons unfocused. Native dialogs restore the active opener.
    const opener = event.target instanceof Element ? event.target.closest<HTMLButtonElement>('button[aria-haspopup="dialog"]') : null;
    if (opener && document.activeElement !== opener) opener.focus({ preventScroll: true });
  }}  data-immersive={mission || view === 'primer' && immersiveJourney} data-zen={inZen} data-writing-nav-collapsed={view === 'writing' && writingNavCollapsed} data-focus-accent={policy.focus ? focusDefaults(focus,project).accent : undefined} data-compact-results={policy.compact} data-theme={displayTheme} data-density={preferences.density} data-motion={preferences.motion}>
    <a className="skip" href="#main" onClick={event => { event.preventDefault(); main.current?.focus(); }}>{t("Skip to workspace")}</a>
    <aside inert={storageOperation} className={`sidebar journey-sidebar ${mobile ? 'open' : ''}`}>
      <a href="#overview" className="brand" onClick={event => { event.preventDefault(); go('overview'); }}>
        <span className="brand-mark"><LibraryBig size={18} /></span><span>Research Atlas</span>
      </a>
      <button type="button" className="mobile-close icon-button" onClick={() => setMobile(false)} aria-label="Close navigation"><X /></button>
      <nav aria-label="Main navigation">
        {navigation.map(item => <button type="button" key={item.id} data-tour={item.id} aria-description={item.id==='toolbar'?'Reference and budget tools.':undefined} title={t(item.title)} className={`nav-item ${activeNav === item.id ? 'active' : ''}`} aria-current={activeNav === item.id ? 'page' : undefined} onClick={() => navigatePrimary(item.id)}><item.icon size={18} aria-hidden="true"/><span className="atlas-rail-label">{t(item.title)}</span></button>)}
      </nav>
      {policy.focus && <details className="fs-learning">
        <summary title="Learning and help"><BookOpen size={18} aria-hidden="true"/><span className="atlas-rail-label">{t("Learning & help")}</span></summary>
        <button className="nav-item" onClick={()=>go('guide')}>{t("Academy")}</button>
        <button className="nav-item" onClick={()=>go('primer')}>{t("Atlas Journey")}</button>
        <button className="nav-item" onClick={()=>go('support')}>{t('Support')}</button>
      </details>}
      <nav className="workspace-utility" aria-label="Workspace utilities"><button className="nav-item" title={t('My projects')} onClick={() => go('projects')}><FolderOpen size={17} aria-hidden="true"/><span className="atlas-rail-label">{t('My projects')}</span></button><button className="nav-item" title={t('Preferences')} onClick={() => go('preferences')}><Settings size={17} aria-hidden="true"/><span className="atlas-rail-label">{t('Preferences')}</span></button><button className="nav-item" title={t('Privacy & data')} onClick={() => go('privacy')}><ClipboardCheck size={17} aria-hidden="true"/><span className="atlas-rail-label">{t('Privacy & data')}</span></button></nav>
      {guidedHome && project && <div className="clarity-current"><span>{project.title}</span>{projectMenu(project)}</div>}
      {project && !guidedHome && <div className="journey-active">
        <span className="eyebrow">{t("ACTIVE PROJECT")}</span><strong>{project.title}</strong>
        {next && <button className="text-button" onClick={() => go(next.id)}>Continue project <ArrowRight size={15} /></button>}
        <button className="text-button" onClick={() => go('screen')}><LibraryBig size={15} />Saved literature <span className="nav-count">{project.papers.length}</span></button>
      </div>}
    </aside>
    <div className="main-shell">
      <header inert={storageOperation} className={'topbar journey-topbar'+(guidedHome?' clarity-topbar':'')}>
        <button type="button" className="mobile-wordmark text-button" onClick={() => go('overview')}><LibraryBig size={21} aria-hidden="true" />Research Atlas</button>
        <button type="button" className="mobile-toggle icon-button" onClick={() => setMobile(true)} aria-label="Open navigation" aria-expanded={mobile}><Menu /></button>
        <span className="topbar-spacer" aria-hidden="true" />
        <span className={`saved save-indicator ${saveState === 'Saved on this device' ? 'is-saved' : /^(Saving…|Opening)/.test(saveState) ? 'is-pending' : 'is-failed'}`} role="status" title={t(saveState)}>
          {saveState === 'Saved on this device' ? <Check size={15} aria-hidden="true" /> : /^(Saving…|Opening)/.test(saveState) ? <LoaderCircle size={15} aria-hidden="true" /> : <CircleAlert size={17} aria-hidden="true" />}
          {!mission&&<span className="visually-hidden">{t(saveState)}</span>}
        </span>
        {guidedHome&&<>{guided.value.languageControl}<HomeHelp go={go} replay={()=>main.current?.querySelector<HTMLButtonElement>('[data-section-walkthrough]')?.click()}/></>}
        {!guidedHome && isPhone && ready && policy.walkthroughs && hasSectionWalkthrough(view) && <MobileToolbarHelp onClick={() => main.current?.querySelector<HTMLButtonElement>('[data-section-walkthrough]')?.click()} />}
        {isPhone && (evidenceEditing || view === 'writing') && <MobileToolbarMore onClick={() => setMobileSheet('more')} />}
        {supabaseAccounts && <SupabaseAccount {...account} open={accountOpen} onOpen={()=>setAccountOpen(true)} onClose={()=>setAccountOpen(false)} navigate={go}/>}
        {accountsAvailable && !supabaseAccounts && <AccountAccess projects={projects} open={accountOpen} onOpen={()=>setAccountOpen(true)} onClose={()=>setAccountOpen(false)}
          applySync={ready && !storageOperation && !storageConflict && !recoveryRaw && !evidenceEditing && saveState === 'Saved on this device'
            ? applySync : undefined}
          canRestore={ready && !storageOperation && !storageConflict && !recoveryRaw && projects.length<100}
          restore={item=>{
            if (!ready || writeBlocked.current || storageOperation || projects.length>=100) throw new Error('Resolve local storage issues or free a project slot before restoring.');
            const copy={...item,id:crypto.randomUUID(),title:item.title.slice(0,19984)+' (online copy)'};
            markDirty();setProjects(items=>[copy,...items]);return copy;
          }}/>}
        <div className="workspace-header-actions">
          <button type="button" className="button secondary small" aria-haspopup="dialog" onClick={() => setWorkspaceModeOpen(true)} data-tour="workspace-mode">
            {workspaceModes.find(option => option.id === (preferences.interfaceMode ?? 'guided'))?.name}<ChevronDown size={14} aria-hidden="true" />
          </button>
          {guidedHome?<button id="workspace-create-menu" type="button" className="button secondary small" onClick={()=>setMobileSheet('more')} aria-haspopup="dialog">{t('More')} <ChevronDown size={14}/></button>:
          <button type="button" className="button secondary small" aria-label={t("Open Command Center")} aria-haspopup="dialog" onClick={() => setCommandsOpen(true)}><Command size={16} aria-hidden="true" /></button>}
        </div>
        {!guidedHome&&<><button id="workspace-create-menu" className="button secondary small desktop-new-project" aria-haspopup="dialog" aria-label="Creation options" onClick={() => setMobileSheet('new')}><Plus size={17} aria-hidden="true" /><ChevronDown size={14} aria-hidden="true" /></button>
        <button className="button small desktop-new-project" data-tour="new-project" aria-haspopup="dialog" onClick={openNewProject} disabled={!ready}><Plus size={16} />{t('New project')}</button></>}
      </header>
      {isPhone && !mission && view !== 'writing' && !evidenceEditing && !(view === 'primer' && immersiveJourney) &&
        <MobileNavigation active={primaryDestination(view)} navigate={go} openNew={() => setMobileSheet('new')} openMore={() => setMobileSheet('more')} />}
      <main data-page={view} id="main" ref={main} tabIndex={-1} aria-busy={storageOperation} data-feature={featureAccent} data-layout={['guide', 'primer', 'terms', 'privacy', 'support'].includes(view) ? 'reading' : ['paper-search', 'library', 'screen', 'extract', 'writing', 'discover', 'references', 'budget'].includes(view) ? 'research' : 'working'} data-interface={preferences.interfaceMode ?? 'guided'}>
        {manuscriptEntry && <WritingLoadBoundary close={() => setManuscriptEntry(false)}><ManuscriptEntry projects={projects} close={() => setManuscriptEntry(false)}
          create={() => { setManuscriptEntry(false); requestAnimationFrame(() => openNewProjectDialog(() => go('writing'),true)); }}
          select={id => { setManuscriptEntry(false); selectProject(id); go('writing'); }} /></WritingLoadBoundary>}
        {mobileSheet === 'new' && <AtlasDialog title={t("Start research")} description={t("Choose what to create.")} sheet onClose={() => setMobileSheet(undefined)}>
          <div className="refined-create">
            <button className="refined-create-action" aria-label={t("New project")} onClick={() => {
              setMobileSheet(undefined);
              requestAnimationFrame(() => {
                openNewProject();
                if (dialog.current?.open) mobileProjectOpener.current = document.querySelector<HTMLButtonElement>(isPhone ? '.mobile-create' : '#workspace-create-menu');
              });
            }} disabled={!ready}><span className="refined-tile-icon"><Plus size={21} aria-hidden="true" /></span><span><strong>{t('New project')}</strong><small>{t("Set up a study or review")}</small></span><ArrowRight size={17} aria-hidden="true" /></button>
            <button className="refined-create-action" aria-label={t(project ? 'Open manuscript' : 'New manuscript')} disabled={!ready} onClick={() => { setMobileSheet(undefined); openWriting(); }}><span className="refined-tile-icon"><FilePenLine size={21} aria-hidden="true" /></span><span><strong>{t(project ? 'Open manuscript' : 'New manuscript')}</strong><small>{t("Write and cite in Manuscript Studio")}</small></span><ArrowRight size={17} aria-hidden="true" /></button>
            <button className="refined-create-action" aria-label={t("Atlas Journey")} onClick={() => go('primer')}><span className="refined-tile-icon"><Compass size={21} aria-hidden="true" /></span><span><strong>{t("Atlas Journey")}</strong><small>{t("Explore a research idea")}</small></span><ArrowRight size={17} aria-hidden="true" /></button>
            {project && <button className="refined-create-action" onClick={() => go('notebook')}><span className="refined-tile-icon"><BookOpen size={21} aria-hidden="true" /></span><span><strong>{t("Research notebook")}</strong><small>{t("Capture a note in this project")}</small></span><ArrowRight size={17} aria-hidden="true" /></button>}
          </div>
        </AtlasDialog>}
        {mobileSheet === 'more' && <AtlasDialog title={t("More")} closeLabel={bn?'বন্ধ করুন':undefined} sheet onClose={() => setMobileSheet(undefined)}>
          <nav className="more-groups" aria-label="More destinations">
            <section aria-labelledby="more-work"><h3 id="more-work">{t("Workspace")}</h3><div className="mobile-sheet-actions">
            {guidedHome && <>
              <button className="button secondary" onClick={()=>{setMobileSheet(undefined);requestAnimationFrame(openNewProject)}} disabled={!ready}><Plus size={18}/>{t('New project')}</button>
              <button className="button secondary" onClick={()=>setMobileSheet('new')}>{bn?'কী তৈরি করবেন':'Creation options'}</button>
              <button className="button secondary" onClick={()=>{setMobileSheet(undefined);guided.value.edit()}}>{prefs.status==='paused'?(bn?'সেটআপ শেষ করুন':'Resume setup'):(bn?'নিজের মতো সাজান':'Personalize')}</button>
            </>}
            {navigation.filter(item => !['overview', 'paper-search', 'library'].includes(item.id)).map(item =>
              <button key={item.id} aria-description={item.id==='toolbar'?'Reference and budget tools.':undefined} className="button secondary" onClick={() => navigatePrimary(item.id)}><item.icon size={19} aria-hidden="true" />{t(item.title)}</button>)}
            <button className="button secondary" onClick={() => go('projects')}>{t('My projects')}</button>
            {!policy.focus && <button className="button secondary" onClick={() => navigatePrimary('writing')}>Manuscript Studio</button>}
            {policy.focus && <button className="button secondary" onClick={()=>go('primer')}>{t("Atlas Journey")}</button>}
            </div></section>
            <section aria-labelledby="more-settings"><h3 id="more-settings">{t("Settings and help")}</h3><div className="mobile-sheet-actions">
            <button className="button secondary" onClick={() => go('preferences')}>{t('Preferences')}</button>
            <button className="button secondary" onClick={() => go('privacy')}>{t('Privacy & data')}</button>
            {policy.focus && <button className="button secondary" onClick={()=>go('guide')}>{t("Academy")}</button>}
            <button className="button secondary" onClick={() => go('support')}>{t('Support')}</button>
            <button className="button secondary" onClick={() => go('terms')}>{t('Terms')}</button>
            <small className="muted">Research Atlas {appVersion} beta</small>
            <button className="button secondary" data-tour="workspace-mode" onClick={() => { setMobileSheet(undefined); setWorkspaceModeOpen(true); }}>{workspaceModes.find(option => option.id === (preferences.interfaceMode ?? 'guided'))?.name}<ChevronDown size={15} aria-hidden="true" /></button>
            <button className="button secondary" onClick={() => { setMobileSheet(undefined); setCommandsOpen(true); }}><Command size={19} aria-hidden="true" />{t("Open Command Center")}</button>
            </div></section>
          </nav>
        </AtlasDialog>}
        {(storageConflict || recoveryRaw) && <section className="error" role="alert"><h2>{t(storageConflict ? 'Another tab saved changes' : 'Some stored records need recovery')}</h2><p>{t("Saving is paused so this tab cannot overwrite stored work. Download the copy in this tab before loading the latest saved workspace.")}</p><div className="button-row"><button className="button secondary" onClick={backup}>{t("Download this tab’s backup")}</button>{recoveryRaw && <button className="button secondary" onClick={() => download('research-atlas-recovery-raw.json', recoveryRaw, 'application/json')}>{t("Download original stored data")}</button>}<button className="button secondary" disabled={storageOperation} aria-haspopup="dialog" onClick={() => setReviewReload(true)}>{t("Reload latest saved workspace")}</button></div></section>}
        {ready && (projects.length > 0 || retained.length > 0 || bookmarks.length > 0) && (saveState === 'Local storage unavailable' || saveState.startsWith('Could not save')) && <section className="error" role="alert"><p>{t("Changes are still available in this tab. Download a recovery copy before reloading.")}</p><button type="button" className="button secondary" onClick={backup}>{t("Download recovery backup")}</button></section>}
        {workspaceModeOpen && !commandsOpen && <WorkspaceModeDialog mode={preferences.interfaceMode ?? 'guided'} onClose={() => setWorkspaceModeOpen(false)} onChoose={interfaceMode => {
          changePreferences({ interfaceMode }); setWorkspaceModeOpen(false);
        }} />}
        {commandsOpen && <AtlasCommands commands={policy.focus ? [
          ...views[0].views.map(v => ({label:'Load view · ' + v.name, run: () => { views[1]({...views[0], pins:v.pins, activity:v.activity, deadlines:v.deadlines}); go('overview'); }})),
          ...commandActions.slice().sort((a,b) => Number(views[0].pins.includes(b.label))-Number(views[0].pins.includes(a.label)))
        ] : commandActions} onClose={() => setCommandsOpen(false)} />}
        {!account.loading && (profileDialog === scope || (setupOnHome && !localProfile)) && <FocusProfileDialog key={scope} profile={localProfile ?? emptyFocus}
          save={saveFocus} close={() => localProfile ? setProfileDialog(undefined) : saveFocus(emptyFocus)} />}
        {policy.walkthroughs && ready && !inZen && isPhone && view === 'writing' && project && <SectionWalkthrough
          key={'mobile-writing-help:' + tutorialEpoch} view="writing" automatic={false} compact externalTrigger />}
        {policy.walkthroughs && ready && !inZen && !mission && !(view==='primer' && immersiveJourney && beginner) && !scholarRoute && view !== 'writing' && view !== 'overview' && <SectionWalkthrough key={'walkthrough:' + view + ':' + tutorialEpoch}
          view={view} automatic={policy.automaticTours} compact={view === 'roadmap'}
          onExampleSearch={view === 'paper-search' ? query => { setDiscoverySection('search'); go('paper-search', query); } : undefined} />}
        {!scholarRoute && ['paper-search', 'library'].includes(view) && <button type="button" className="text-button" aria-pressed={policy.compact} onClick={() => changePreferences({
          compactResults: !policy.compact,
        })}>{t("Compact results")}</button>}
        {ready && !inZen && !mission && view !== 'writing' && policy.contextual && <ContextualGuidance key={'hints:' + view} openLibrary={()=>go('library')}/>}
        {!mission&&view!=='overview'&&view!=='primer'&&!evidenceEditing&&<StudyHelp view={view}/>}
        {policy.guided && !prefs.tools && project && !journeyTarget && !evidenceEditing &&
          ['guide','paper-search','library','publish-hub'].includes(view) &&
          <MissionReturn project={project} resume={resumeResearch}/>}
        {guided.editing && <Setup/>}
        {guided.warning && <p role="alert">{guided.warning}</p>}
        {scholarRoute && bookmarkNotice && saveState === 'Saved on this device' && <div className="notice scholar-bookmark-notice">
          <span role="status">{bn ? 'লাইব্রেরিতে রাখা হয়েছে' : 'Saved to Library'}</span>
          <button type="button" className="text-button" onClick={() => openLibraryCategory(bookmarkNotice.kind === 'researcher' ? 'researchers' : 'institutions')}>{bn ? 'লাইব্রেরি দেখুন' : 'View Library'}</button>
          <button type="button" className="icon-button" onClick={() => setBookmarkNotice(undefined)} aria-label={t("Dismiss notice")}><X size={16} /></button>
        </div>}
        {notice && <div className="notice" role="status"><span>{t(personalized && (notice==='Paper saved to your Library.' || notice==='Paper saved to your project library and evidence matrix.') && saveState!=='Saved on this device' ? saveState : notice)}</span>{['Project deleted.','প্রকল্প মুছে ফেলা হয়েছে।'].includes(notice)&&<button className="text-button" onClick={()=>{go('projects');requestAnimationFrame(()=>{
          const details=main.current?.querySelector<HTMLDetailsElement>('details.project-recovery');
          if(details){details.open=true;details.querySelector('summary')?.focus();details.scrollIntoView({block:'start'})}
        })}}>{bn?'পুনরুদ্ধারের কপি দেখুন':'View recovery snapshots'}</button>}<button className="icon-button"  onClick={() => setNotice('')} aria-label={t("Dismiss notice")}><X size={16} /></button></div>}
        {!scholarRoute && (policy.guided || view === 'preferences') && ready && !storageOperation && !storageConflict && !recoveryRaw && <WorkspaceOrientation key={'orientation:' + tutorialEpoch + ':' + preferences.interfaceMode} view={view} guided={policy.guided} automaticTours={preferences.autoTours !== false} activationRequested={guidedActivationRequested} openMenu={setMobile} startJourney={startGuidedResearch} shapeIdea={openIdeaLab} papers={openDiscover} onSettled={() => setWelcomeSettled(true)} />}
        {view === 'overview' && !accountOpen && <InstallRecommendation enabled={ready && welcomeSettled && !storageOperation && !storageConflict && !recoveryRaw} />}
        {pendingJourneyExit && <AtlasDialog title={t("Leave this draft?")} description={t("Atlas could not save your latest journey decisions in this browser.")} onClose={() => setPendingJourneyExit(undefined)}>
          <div className="button-row"><button className="button secondary" data-initial-focus onClick={() => setPendingJourneyExit(undefined)}>{t("Keep this draft")}</button><button className="button danger" onClick={() => {
            setPendingJourneyExit(undefined); pendingJourneyExit.proceed();
          }}>{t("Leave journey")}</button></div>
        </AtlasDialog>}
        {reviewReload && (storageConflict || recoveryRaw) && <AtlasDialog title={t("Reload the saved workspace?")} onClose={()=>setReviewReload(false)}>
          <p>{t("Reloading opens the most recently saved projects. Download a backup first to keep any edits visible only in this tab.")}</p>
          <div className="button-row"><button data-initial-focus className="button secondary" onClick={()=>setReviewReload(false)}>{t("Keep this tab open")}</button><button className="button secondary" onClick={backup}>{t("Download a backup")}</button><button className="button" onClick={()=>window.location.reload()}>{t("Reload saved projects")}</button></div>
        </AtlasDialog>}
        {projectAction && projectAction.kind!=='export' && <ProjectActionDialog project={projectAction.project}
          confirmDelete={projectAction.kind==='remove'} close={()=>setProjectAction(undefined)} apply={changeProject}
          open={()=>{selectProject(projectAction.project.id);go('roadmap')}}/>}
        {projectAction?.kind==='export' && <AtlasDialog title={t('Export project')} onClose={()=>setProjectAction(undefined)}>
          <h3>{projectAction.project.title}</h3><p>{bn?'পরে আবার খোলার জন্য প্রকল্পের কপি নামান। পরিকল্পনা বা প্রমাণের তালিকাও আলাদাভাবে নামাতে পারেন।':'Download a restorable copy of this project, or export its planning document or evidence table.'}</p><div className="button-row"><button className="button" onClick={() => exportProjectBackup(projectAction.project)}>{t("Download project backup")}</button><button className="button secondary" onClick={()=>download('research-protocol.md',protocolMarkdown(projectAction.project),'text/markdown')}>{t("Export protocol")}</button><button className="button secondary" onClick={()=>download('evidence-matrix.csv',matrixCsv(projectAction.project),'text/csv')}>{t("Export evidence")}</button></div>
        </AtlasDialog>}
        <div className="stage-frame" key={view} inert={storageOperation}>

        {view === 'overview' && policy.focus && <FocusHome profile={focus} context={context} ready={ready} go={go}
          edit={editFocus} create={openNewProject} write={openWriting} discover={()=>{setDiscoverySection('search');go('paper-search');}} />}
        {view === 'overview' && policy.guided && <><AtlasHome project={project} ready={ready} hasDraft={hasJourneyDraft()}
          ideaDraft={idea?.topic.trim() || idea?.subject} animateRecommendation={preferences.autoTours !== false}
          onJourney={startGuidedResearch} onCreate={openIdeaLab} onSearch={openDiscover}
          onLearn={()=>go('guide')} actions={project&&projectMenu(project)}
          onResearch={resumeResearch} onWriting={openWriting} />
          {ready && <SectionWalkthrough key={'home-help:' + tutorialEpoch} view={view} automatic={false} compact externalTrigger />}
        </>}
        {view === 'overview' && ideaOpen && <IdeaLab draft={idea ?? freshIdea()} suggestedSubject={focus.disciplines.length === 1 ? focus.disciplines[0] : undefined}
            existingJourney={hasJourneyDraft()} change={changeIdea} close={() => {setSeedPaper(undefined);setResumeImport(false);setIdeaOpen(false);}}
            direct={() => { setIdeaOpen(false); requestAnimationFrame(() => openNewProjectDialog(undefined,true,seedPaper)); }}
            search={query => { setIdeaOpen(false); setDiscoverySection('search'); go('paper-search', query); }}
            create={createFromIdea} journey={openJourneyFromIdea} />}
        {view === 'paper-search' && <>
          {journeyTarget && <div className="button-row"><button className="button secondary" onClick={returnToJourney}>{t("Return to journey")}</button><span>{bn ? 'পরিকল্পনায় গবেষণাপত্র '+journeyTarget.papers.length.toLocaleString('bn-BD')+'টি' : journeyTarget.papers.length+' papers in your plan'}</span></div>}
          <div className={scholarRoute?.institution || scholarRoute?.author ? "page-heading scholar-context-heading" : "page-heading"}><div><span className="eyebrow">{bn?(scholarRoute?'অনুসন্ধান':'গবেষণাপত্র'):scholarRoute ? 'DISCOVER' : 'LITERATURE'}</span><h1>{t(scholarRoute ? 'Discover researchers and institutions' : 'Paper search')}</h1>{!(scholarRoute?.institution || scholarRoute?.author) && <p>{t(scholarRoute ? 'Explore expertise, publications and journal portfolios.' : 'Search a topic or title across scholarly databases.')}</p>}</div></div>
          <nav className="discover-tools" aria-label={t("Discovery tools")}><button className="button secondary" aria-pressed={!scholarRoute && discoverySection === 'search'} onClick={() => { setDiscoverySection('search'); if (scholarRoute) go('paper-search'); }}>{t("Search")}</button><button className="button secondary" aria-pressed={Boolean(scholarRoute)} onClick={() => { if (!scholarRoute) go('paper-search', undefined, undefined, undefined, {}); }}>{t("Scholars")}</button><button className="button secondary" onClick={() => go('library')}>{t("Explore connections")}</button><button className="button secondary" aria-pressed={!scholarRoute && discoverySection === 'notebook'} onClick={() => { setDiscoverySection('notebook'); if (scholarRoute) go('paper-search'); }}>{t("Search history")}</button><button className="text-button" onClick={() => go('explore')}>{t("Explore disciplines")}</button></nav>
          {scholarRoute ? <Suspense fallback={<p role="status">{t("Opening Scholar Explorer…")}</p>}>
            {ready && <ScholarExplorer projectTopic={project?.topic || project?.discipline} {...scholarBookmarks} onResolveInstitution={onResolveInstitution} route={scholarRoute} navigate={route => go('paper-search', undefined, undefined, undefined, route)}
              onSaveLibrary={paper => { if(saveLibraryPapers([paper]))setNotice('Paper saved to your Library.'); }}
              inLibrary={paper => retained.some(record => record.key === libraryIdentity(paper))}
              hasProject={Boolean(project)} projectFull={(project?.papers.length ?? 0) >= 2000}
              inProject={paper => Boolean(project?.papers.some(item => item.id === paper.id || libraryIdentity(item) === libraryIdentity(paper)))}
              onSaveProject={paper => {
                if (project) {
                  const next = addPaper(project, paper);
                  if (next === project) return;
                  update({ papers: next.papers });
                  setNotice('Paper saved to your project library and evidence matrix.');
                  showResearchHint('paper');
                } else savePaperToNewProject(paper);
              }} />}
          </Suspense> : discoverySection === 'notebook' ? <SearchNotebook project={project} onReuse={(query, run) => { setDiscoverySection('search'); go('paper-search', query, run); }} /> : ready ? <PaperSearch defaultOpenAccess={focus.openAccess} examples={policy.guided}
              suggestedTopic={policy.focus ? (project?.domain || (project?.discipline && !focus.disciplines.includes(project.discipline) ? undefined : focus.interests[0]))?.slice(0,300) : missionPhrase} onSaveToLibrary={paper => {
              if(saveLibraryPapers([paper]))setNotice('Paper saved to your Library.');
            }} isSavedToLibrary={paper => retained.some(record => record.key === libraryIdentity(paper))} key={`${project?.id ?? 'standalone'}-${searchTopic ?? ''}-${reusedSearch?.id ?? ''}`} project={journeyTarget ? undefined : project} initialQuery={searchTopic ?? journeyTarget?.paperQuery} initialRun={reusedSearch} update={project && !journeyTarget ? update : undefined} notify={setNotice} onNote={openNote} onScreen={paperId => screenSavedPaper(active, paperId)} openProjects={() => go('projects')} onCreateForPaper={journeyTarget ? undefined : savePaperToNewProject} onJourneyPaper={journeyTarget?addToJourney:undefined} />
            : <p className="panel" role="status">{t("Opening paper search…")}</p>}
        </>}
        {view === 'toolbar' && <Suspense fallback={<p role="status">Loading tools…</p>}><FocusToolbar budget={()=>go('budget')} references={()=>go('references')}/></Suspense>}
        {view === 'budget' && ready && <Suspense fallback={<p role="status">Loading budget…</p>}>
          <ResearchBudget key={project?.id} projects={projects} project={project} select={selectProject} back={()=>go('toolbar')}
            create={()=>openNewProjectDialog(()=>go('budget'),true)} disabled={bookmarksDisabled}
            save={researchPlan=>{
              if(bookmarksDisabled || writeBlocked.current)return false;
              update({researchPlan});return true;
            }}/>
        </Suspense>}
        {view === 'references' && ready && <Suspense fallback={<p role="status">Loading references…</p>}>
          <ReferenceManager projects={projects} retained={retained} manager={manager} back={()=>go('toolbar')}
            disabled={bookmarksDisabled} save={next=>{
              if(bookmarksDisabled || writeBlocked.current)return false;
              markDirty(); setManager(next); return true;
            }}/>
        </Suspense>}
        {view === 'library' && <AtlasLibrary category={libraryCategory} onCategory={openLibraryCategory} scholarBookmarks={scholarBookmarks}
          onOpenScholar={route => go('paper-search', undefined, undefined, undefined, route)} resumeImport={resumeImport} onSaveLibraryPapers={saveLibraryPapers} retained={retained} onChangeRetained={records => { markDirty(); setRetained(records); }} projects={projects} activeProjectId={active} ready={ready} onChangeProjects={items => { markDirty(); setProjects(current => items.map(item => { const previous = current.find(p => p.id === item.id); return previous && previous !== item ? updateProject(previous, item) : item; })); }} onOpenProject={screenSavedPaper} onCreateProject={callback=>openNewProjectDialog(callback)} onFindPapers={() => setDiscoverySection('search')} notify={setNotice} />}
        {view === 'guide' && <Suspense fallback={loadingTool}><ResearchPlanner project={project} applied={appliedResearch(projects, readJourney())} key={searchTopic} initialLesson={searchTopic}
          contextualActivity={project && activity && searchTopic === 'companion-search' ? <CompanionActivity project={project} done={activityDone} onSearch={() => go('discover')} onReturn={leaveCompanionSearch} /> : undefined}

          onStart={() => go('primer')}
          onConferences={() => go('conferences')}
          openSection={target => { if (target === 'draft') openWriting(); else go(target === 'analysis' ? 'data' : target === 'publish' ? 'publication' : target); }}
          workbench={<section className="panel"><h2>{t("Plan beside your project")}</h2><p>{t("Your timeline, budget, submission pack and reviewer replies live in your project Overview.")}</p><button className="button" aria-haspopup={project ? undefined : 'dialog'} onClick={project ? () => go('roadmap') : openNewProject}>{project ? 'Open project plan' : 'Start a project'}</button></section>}
        /></Suspense>}
        {view === 'publish-hub' && <Suspense fallback={loadingTool}><PublishHub focus={policy.focus} tool={publishTool} onTool={tool => go('publish-hub', undefined, undefined, tool)}
          project={project} update={update} onStart={openNewProject} onProjects={() => go('projects')} ready={ready} /></Suspense>}
        {view === 'conferences' && <Suspense fallback={loadingTool}><ConferencePlanner project={project} initialQuery={searchTopic} focus={policy.focus} key={project?.id} /></Suspense>}
        {view === 'account-profile' && (account.user ? <AccountProfile key={account.user.id} user={account.user} projects={projects} ready={ready}
          continueProject={item => { selectProject(item.id); go(nextTask(item)?.id ?? 'roadmap'); }}
          openProjects={() => go('projects')} openLesson={lesson => go('guide', lesson)}
          search={topic => go('paper-search', topic)} openPrivacy={() => go('privacy')} />
          : <section className="panel"><h1>{t("My Profile")}</h1>{account.loading ? <p role="status">{t("Checking your session…")}</p>
            : supabaseAccounts && <button className="button" aria-haspopup="dialog" onClick={() => setAccountOpen(true)}>{t("Sign in to view profile")}</button>}</section>)}
        {view === 'preferences' && <>{policy.guided&&<Personalize heading/>}<WorkspacePreferences value={{...preferences,theme:displayTheme}} onChange={patch=>{if(guided.value.enabled && patch.theme){
            const {theme,...other}=patch;
            guided.value.change({appearance:theme,status:prefs.status==='new'?'skipped':prefs.status});
            if(Object.keys(other).length)changePreferences(other);
          }else changePreferences(patch);}} onReplayTutorials={() => {
          requestGuidedActivation(false);
          const saved = resetTutorialProgress();
          setTutorialEpoch(epoch => epoch + 1);
          setNotice(saved ? 'Tutorial progress reset. Revisit a section in Guided Explorer for its invitation.' : 'Tutorials reset for this tab. Browser storage is unavailable.');
        }} />
          <section className="panel"><h2>Focus Studio</h2>
            <button className="button secondary" aria-haspopup="dialog" disabled={account.loading} onClick={editFocus}>{t("Research preferences")}</button>
            <FocusStudioGuide openCommands={()=>setCommandsOpen(true)}/>
          </section>
          {accountsAvailable && <section className="panel"><h2>{t("Account")}</h2><button className="button secondary" aria-haspopup={account.user ? undefined : 'dialog'}
          onClick={() => account.user ? go('account-profile') : setAccountOpen(true)}>{studyText(account.user ? 'My Profile' : 'Manage account',bn)}</button></section>}
          <InstallApp /></>}
        {view === 'privacy' && <PrivacyData backupDate={backupDate} onBackup={backup} />}
        {(view === 'terms' || view === 'support') && <PublicInformation page={view} />}

        {view === 'primer' && <AtlasJourney key={journeyEpoch} departureCheck={journeyDeparture} immersive={immersiveJourney} onToggleImmersive={() => {
          window.history.replaceState({ ...window.history.state, atlasImmersive: !immersiveJourney }, '');
          setImmersiveJourney(!immersiveJourney);
        }} ready={ready && !storageConflict && !recoveryRaw} projects={projects} onTransfer={transferJourney} onOpenSearch={searchFromJourney} library={collectLibrary(projects,retained).map(entry=>entry.paper)} onExit={() => go('overview')} onReturnToProject={project ? () => go('roadmap') : undefined} />}

        {view === 'explore' && <>
          <div className="page-heading"><div><span className="eyebrow">{t("TOPIC EXPLORATION")}</span><h1>{t("Explore disciplines")}</h1><p>{t("Choose a field or a topic to search for papers right away.")}</p></div></div>
          <p className="discipline-search-note"><Search size={16} aria-hidden="true" />{project ? `Searches open in ${project.title}.` : 'Your first search starts a local project where you can save papers.'}</p>
          <div className="discipline-grid">{disciplines.map(item => <article className="panel" key={item.name}>
            <h2><button type="button" className="discipline-title" disabled={!ready} onClick={() => searchDiscipline(item.name)}>{item.name}<ArrowRight size={17} aria-hidden="true" /></button></h2>
            <p>{item.example}</p>
            <div className="chips">{item.domains.map(domain => <button type="button" key={domain} className="discipline-topic" disabled={!ready} onClick={() => searchDiscipline(domain)}>{domain}</button>)}</div>
          </article>)}</div>
          <button className="button" aria-haspopup="dialog" onClick={openNewProject} disabled={!ready}><Plus size={16} />{t('Start a project')}</button>
        </>}

        {view === 'writing' && !project && <section className="panel empty-state">
          <h1>Atlas Manuscript Studio</h1><p>Open a project or explore a private practice draft.</p>
          <button type="button" className="button" aria-haspopup="dialog" onClick={openWriting} disabled={!ready}>Open Manuscript Studio</button>
        </section>}
        {view !== 'writing' && (view === 'roadmap' || view === 'notebook' || current) && !project && <section className="panel empty-state">
          <FolderOpen size={28} /><h1>{t("Create your research project")}</h1><p>{t("Set a direction and keep your questions, evidence, and plans together.")}</p>
          <div className="button-row project-empty-actions">
          {view === 'discover' && searchTopic
            ? <button className="button" onClick={() => searchDiscipline(searchTopic)} disabled={!ready}><Search size={17} />Search {searchTopic}</button>
            : <button className="button" aria-haspopup="dialog" onClick={openNewProject} disabled={!ready}><Plus size={17} />{t('Start a project')}</button>}
          {policy.guided && <button type="button" className="button secondary" onClick={() => go('primer')}><Compass size={17} aria-hidden="true" />{t("Try the guided question builder")}</button>}
          </div>
        </section>}

        {(view === 'history' || view === 'notebook' || current) && view !== 'discover' && view !== 'writing' && project && <ProjectShell project={project} view={view} onNavigate={go} />}
        {view === 'notebook' && project && <ResearchNotebook
          key={`${project.id}:${sourceSelection?.paperId ?? ''}`}
          project={project}
          initialPaperId={sourceSelection?.paperId}
          guided={!policy.focus}
          onSaveNotes={notebookNotes => update({ notebookNotes })}
          onOpenEvidence={paperId => openSource('extract', paperId)}
          onEditingChange={setOpenEdits}
        />}
        {view === 'history' && project && <><div className="page-heading"><div><span className="eyebrow">{t("RESEARCH TRAIL")}</span><h1>{t("Project history")}</h1><p>{t("Inspect how questions, sources and decisions shaped this project.")}</p></div></div>{versions}<ProjectHistory project={project} /></>}
        {mission && project && <Suspense fallback={loadingTool}><MissionPlayer key={project.id} project={project} go={(target,phrase)=>{
          if(target!=='paper-search')return go(target);
          openDiscover();
          setMissionPhrase(phrase);
        }} update={update}
          saved={saveState==='Saved on this device' && !storageConflict && !recoveryRaw && !storageOperation}
          saveState={saveState} conflict={storageConflict || !!recoveryRaw} onReview={()=>setReviewReload(true)} onRetry={()=>{
            if (!writeBlocked.current && !loadFailed.current && saveRevision.current !== savedLocalRevision.current) {
              setSaveState('Saving…'); setProjects(current=>[...current]);
            }
          }}
          tools={()=>guided.value.change({tools:true})} exit={()=>go('overview')}
          rewards={preferences.questRewards!==false} celebrate={preferences.questCelebrations!==false} /></Suspense>}
        {!mission && view === 'roadmap' && project && context && <>
          {policy.guided && <button type="button" className="button secondary" onClick={()=>guided.value.change({tools:false})}><Compass size={18}/>{bn?'ধাপে ধাপে গবেষণায় ফিরুন':'Resume step by step'}</button>}
          <header className="refined-project">
            <div><h1>{project.title}</h1>{project.discipline && <p>{project.discipline}</p>}
              {(project.question || project.goal) && <p className="refined-objective">{project.question || project.goal}</p>}
            </div>
            <button className="button secondary small" onClick={() => go('projects')}><FolderOpen size={17} aria-hidden="true"/>{t("Switch project")}</button>
          </header>
          {policy.focus && <FocusMetrics context={context} go={go}/>}
          <NextAction compactQueue={policy.focus} context={context} onNavigate={go} onOpenSource={(target, id) => {
            if (project.papers.filter(paper => paper.id === id).length === 1) openSource(target, id);
            else go(target);
          }} explain={guidedCompanion} showNavigator={guidedCompanion && preferences.showNavigator !== false}
            postponed={new Set(postponed.filter(item => item.projectId === project.id).map(item => item.token))}
            onPostpone={token => setPostponed(items => [...items.slice(-23), { projectId: project.id, token }])} />
          <ProjectShell project={project} view={view} onNavigate={go} />
          <div className="roadmap-toolbar" data-tour="project-tasks"><h2>{t("Research roadmap")}</h2><label className="preference-check"><input type="checkbox" checked={preferences.openTasksOnly} onChange={event => changePreferences({ openTasksOnly: event.target.checked })} /> {t("Show unfinished tasks only")}</label></div>
          {!visibleTasks.length && <p className="notice">{t("All tasks have recorded progress. Turn off the filter to see them.")}</p>}
          {policy.guided ? <ResearchQuest key={'quest:'+project.id} project={project} go={go} update={update} saved={saveState==='Saved on this device'} unfinished={Boolean(preferences.openTasksOnly)} rewards={preferences.questRewards!==false} celebrate={preferences.questCelebrations!==false}/> : <div className="roadmap-grid refined-roadmap">{[...new Set(visibleTasks.map(task => task.group))].map(group => {
            const tasks = visibleTasks.filter(task => task.group === group);
            const phases = {Define: ['Define', Compass], 'Gather evidence': ['Gather evidence', LibraryBig], 'Run the study': ['Conduct the study', ClipboardCheck], 'Share results': ['Write and publish', FilePenLine]} as const;
            const [title, Icon] = phases[group as keyof typeof phases] ?? [group, Compass];
            return <details open className="panel roadmap-group" key={group}>
            <summary><span className="refined-phase-icon"><Icon size={18} aria-hidden="true"/></span><strong>{title}</strong><small>{tasks.filter(task => task.status === 'Complete').length}/{tasks.length} complete</small></summary><ul>{tasks.map(task => <li key={task.id}><button className="task-link" onClick={() => go(task.id)}><span><strong>{task.title}</strong><small className="roadmap-task-description">{task.detail}</small></span><TaskStatusBadge status={task.status} /></button></li>)}</ul>
          </details>})}</div>}
          <CompanionOverview context={context} onNavigate={go} onOpenSource={id => screenSavedPaper(project.id, id)}
            onPractice={guidedCompanion && (!context.included.length || activity) ? startCompanionSearch : undefined} />
          <details className="panel"><summary>{t("Project activity and backups")}</summary>
            <ResearchDashboard context={context} onNavigate={go} onOpenSource={id => screenSavedPaper(project.id, id)} backupDate={backupDate} />
          </details>
          <details className="panel"><summary>{t("Project records and export")}</summary><div className="button-row">
            <button className="button secondary" onClick={() => setProjectAction({ kind: 'export', project })}><ArrowDownToLine size={16} />{t("Export project")}</button>
            <button className="button secondary" onClick={() => go('history')}>{t("Project history")}</button>
            <button className="button secondary" onClick={() => go('projects')}>{t("Switch or back up projects")}</button>
          </div></details>
          <details className="panel"><summary>{t("My plan — timeline, budget & submission")}</summary>
            <Today key={scope + active} preferences={views} project={project} update={update} commands={commandActions} focus={policy.focus} />
            <PlannerWorkbench project={project} update={update} onStart={openNewProject} onProjects={() => go('projects')} ready={ready} />
          </details>
          <ResearchReadiness project={project} onNavigate={go} />
          <DecisionLog key={project.id} project={project} update={update} direct={policy.focus} />
        </>}

        {project && current && <>
          {view !== 'writing' && <div className="page-heading"><div><span className="eyebrow">{bn?studyText(current.group,true):current.group.toUpperCase()} · {project.title}</span><h1 data-tour="project-task-heading">{studyText(current.title,bn)}</h1><p>{studyText(current.detail,bn)}</p></div>{status && <TaskStatusBadge status={status} />}</div>}
          {policy.guided && view!=='writing' && <ResearchQuest key={'quest:'+project.id+current.id} stage={current.id} project={project} go={go} update={update} saved={saveState==='Saved on this device'} unfinished={Boolean(preferences.openTasksOnly)} rewards={preferences.questRewards!==false} celebrate={preferences.questCelebrations!==false}/>}
          {status === 'Needs review' && <div className="review-banner" role="status"><p>{t("Your question changed. Check this work against the revised question before proceeding.")}</p><button className="button secondary" onClick={() => update({ needsReview: project.needsReview.filter(id => id !== current.id) })}><Check size={16} />{t("Mark reviewed")}</button></div>}
          {policy.guided && view !== 'discover' && view !== 'writing' && <ContextGuide stage={current.id} expanded={policy.guided && !['question', 'methods', 'data', 'screen', 'extract'].includes(current.id)} />}
          {view === 'screen' && <DuplicateReview project={project} update={update} disabled={evidenceEditing} />}
          {view === 'profile' || view === 'topic' || view === 'question' || view === 'methods' ? <PlanningWorkspace key={`${project.id}-${view}`} project={project} mode={view} interfaceMode={preferences.interfaceMode} saveState={saveState} update={update} next={advance} /> : null}
          {view === 'screen' && project.papers.length > 0 && <BulkScreening key={project.id} project={project} update={update} />}
          {(view === 'screen' || view === 'extract') && <nav className="button-row" aria-label="Literature workspace layout"><button type="button" className="button secondary" aria-pressed={literatureLayout === 'desk'} onClick={() => setLiteratureLayout('desk')}>{t("Evidence Desk")}</button><button type="button" className="button secondary" aria-pressed={literatureLayout === 'cards'} disabled={evidenceEditing} onClick={() => setLiteratureLayout('cards')}>{t("Cards & matrix")}</button></nav>}
          {(view === 'screen' || view === 'extract') && <Synthesis key={'matrix-' + project.id} project={project} update={update} guided={policy.guided} />}
          {(view === 'screen' || view === 'extract') && literatureLayout === 'desk' && <Suspense fallback={loadingTool}><EvidenceDesk key={`${project.id}-${view}`} project={project} mode={view} interfaceMode={preferences.interfaceMode} initialPaperId={sourceSelection?.paperId} update={update} onWrite={(paperId, claimId) => openSource('writing', paperId, claimId)} onNote={openNote} onEditingChange={setOpenEdits} onSelectionChange={paperId => { if (!paperId || project.papers.filter(paper => paper.id === paperId).length !== 1) return; setSourceSelection({ paperId }); window.history.replaceState(window.history.state, '', `#${view}?${new URLSearchParams({ paper: paperId })}`); currentRoute.current = window.location.hash; }} /></Suspense>}
          {guidedCompanion && view === 'discover' && activity && <CompanionActivity project={project} done={activityDone} searching onSearch={() => go('discover')} onReturn={leaveCompanionSearch} />}
          {view === 'discover' || (view === 'screen' || view === 'extract') && literatureLayout === 'cards' ? <EvidenceWorkspace key={`${project.id}-${view}-${searchTopic ?? ''}`} project={project} mode={view} interfaceMode={preferences.interfaceMode} update={update} notify={setNotice} onNote={openNote} onScreen={paperId => screenSavedPaper(active, paperId)} initialQuery={view === 'discover' ? searchTopic : undefined} proposedKeywords={activityKeywords} /> : null}
          {view === 'discover' && <>{policy.guided && <ContextGuide stage="discover" expanded={false} />}<ProjectShell project={project} view={view} onNavigate={go} /></>}
          {view === 'data' || view === 'writing' || view === 'publication' ? <ExecutionWorkspace key={`${project.id}-${view}-${view === 'writing' ? `${sourceSelection?.paperId ?? ''}-${sourceSelection?.claimId ?? ''}` : ''}`} project={project} mode={view} interfaceMode={preferences.interfaceMode} defaultCitation={focus.citation} initialSelection={view === 'writing' ? sourceSelection : undefined} onNote={openNote} update={update} saveState={saveState} onEditingChange={setOpenEdits}
            headerTools={view === 'writing' && <div className="button-row manuscript-header-tools">
              {!inZen && versions}
              {!inZen && !isPhone && <button type="button" className="button secondary small manuscript-collapse-nav" aria-expanded={!writingNavCollapsed} onClick={() => setWritingNavCollapsed(value => !value)}>{writingNavCollapsed ? <PanelLeftOpen size={16} aria-hidden="true" /> : <PanelLeftClose size={16} aria-hidden="true" />}{writingNavCollapsed ? 'Show navigation' : 'Collapse navigation'}</button>}
              <div className="button-row zen-controls">
                <button type="button" className="button secondary small" aria-pressed={inZen} onClick={() => setZenWriting(value => !value)}>{inZen ? <Minimize2 size={16} aria-hidden="true" /> : <Maximize2 size={16} aria-hidden="true" />}{inZen ? 'Exit Zen Writing' : 'Zen Writing'}</button>
              </div>
              {policy.walkthroughs && ready && !inZen && !isPhone && <SectionWalkthrough key={'walkthrough:writing:' + tutorialEpoch} view="writing" automatic={policy.automaticTours} compact />}
            </div>} /> : null}
          {view === 'writing' && !inZen && <details className="manuscript-project-nav"><summary>Project navigation</summary><ProjectShell project={project} view={view} onNavigate={go} /></details>}
          {context && guidedCompanion && view !== 'writing' && <NextAction context={context} onNavigate={go} showNavigator={preferences.showNavigator !== false} />}
          <div className="journey-actions"><button className="button secondary" onClick={() => go('roadmap')}>{t("Back to roadmap")}</button>{view !== 'profile' && view !== 'topic' && view !== 'question' && view !== 'methods' && <button className="button" onClick={advance}>{view === 'publication' ? 'Return to roadmap' : 'Continue to next task'}<ArrowRight size={17} /></button>}</div>
        </>}

        {view === 'projects' && <>
          <div className="page-heading"><div><span className="eyebrow">{t("TRACK YOUR WORK")}</span><h1>{t('My projects')}</h1><p>{t("Open a project, review progress, and download a backup.")}</p></div></div>
          {(policy.guided || isPhone) && projectList}
          <details className="panel project-backup" open={!isPhone || backupOpen} onToggle={event => { if (isPhone) setBackupOpen(event.currentTarget.open); }}>
            <summary>{t("Back up and restore")}</summary><h2 className="desktop-backup-title">{t("Back up and restore")}</h2><p>{t("Download a backup and keep a copy somewhere you can access if this device is lost. On another device, import the file and compare the project and source counts before relying on the restored copy.")}</p><BackupStatus date={backupDate} /><BackupFileCheckStatus />
            <div className="button-row"><button className="button" onClick={backup} disabled={!ready}><ArrowDownToLine size={17} />{t("Download backup")}</button><label className="button secondary upload">{t("Import backup")}<input type="file" disabled={!ready} accept=".json,application/json" onChange={async event => {
              const input = event.currentTarget;
              const file = input.files?.[0];
              const revision = clearBackupPreview();
              input.value = '';
              if (!file) return;
              try {
                if (file.size > backupLimitBytes) throw Error('This backup exceeds the 10 MB import limit.');
                const backupFile = await parseBackupFile(await file.text());
                acceptBackupPreview(backupFile, revision);
              } catch (error) { if (revision === importRevision.current) setNotice(error instanceof Error ? error.message : 'Could not read this backup.'); }
            }} /></label></div>
            <EncryptedBackupTools manager={manager} projects={projects} retained={retained} bookmarks={bookmarks} preferences={preferences} ready={ready} onReadyToImport={acceptBackupPreview} onBackupStarted={recordBackupDownload} onClearImport={clearBackupPreview} />
            {imported && <AtlasDialog title={t("Review backup import")} sheet onClose={clearBackupPreview}><h3>{bn?'আমদানির আগে দেখুন · প্রকল্প '+imported.length.toLocaleString('bn-BD'):'Import preview: '+imported.length+' projects'}</h3><p>{imported.map(item => item.title).join(', ') || t('This backup contains no projects.')}</p>
              {!!importedBookmarks.length && <p>{bn ? 'সংরক্ষিত গবেষক ও প্রতিষ্ঠান' : 'Saved researchers and institutions'} · {importedBookmarks.length.toLocaleString(bn ? 'bn-BD' : undefined)}</p>}
              {importedManager && <p>Reference Manager · {importedManager.standalone.length} standalone references, {importedManager.corrections.length} corrections and {importedManager.collections.length} collections. Existing items with the same ID are kept.</p>}
              {importedReferences.length > 0 && <p>{importedReferences.length} {importedReferences.length === 1 ? 'reference' : 'references'} saved separately in the Library.</p>}
              {importManifest && <><p>Backup v{importManifest.backupVersion} · app {importManifest.appVersion} · created {new Date(importManifest.createdAt).toLocaleString()} · source: {importManifest.sourceOrigin}</p>
                <p>{importManifest.paperCount} references · {importManifest.screeningEventCount} screening events · {importManifest.evidenceClaimCount} evidence claims · {importManifest.notebookNoteCount} notebook notes. {importManifest.integrity === 'verified' ? 'Integrity checksum verified.' : 'Older backup: no checksum was recorded.'}</p>
                <p>{bn?<>আগের প্রকল্প ও প্রদর্শনের পছন্দগুলো অপরিবর্তিত থাকবে। {importManifest.preferencesIncluded&&'ব্যাকআপে আগের পছন্দের বিবরণও আছে।'} নতুন কপিগুলোর আলাদা পরিচয়সংখ্যা হবে।</>:<>Your existing projects and display preferences stay in place. {importManifest.preferencesIncluded && 'Display preferences are present in the backup for reference.'} New project copies receive new identifiers.</>}</p></>}
              <div className="button-row"><button className="button" onClick={importBackup} disabled={bookmarksDisabled || (!imported.length && !importedReferences.length && !importedBookmarks.length && !importedManager)}>{t("Import as new copies")}</button><button className="button secondary" onClick={clearBackupPreview}>{t("Cancel")}</button></div></AtlasDialog>}
          </details>
          {project && <ReferenceExchange key={project.id} project={project} onImport={papers => update({ papers })} />}
          {!policy.guided && !isPhone && projectList}
        </>}
        </div>
        {view === 'projects' && <details open={!isPhone || undefined} className="project-recovery"><summary>{t("Local recovery snapshots")}</summary>{recovery}</details>}
        {!guidedHome && <footer inert={storageOperation} className={'public-footer' + (view === 'overview' ? ' refined-home-footer' : '')} aria-label="Research Atlas information"><a href="#privacy" onClick={event => { event.preventDefault(); go('privacy'); }}>{t('Privacy & data')}</a><a href="#terms" onClick={event => { event.preventDefault(); go('terms'); }}>{t('Terms')}</a><a href="#support" onClick={event => { event.preventDefault(); go('support'); }}>{t('Support')}</a></footer>}
      </main>
    </div>

    {choosing && <AtlasDialog title={bn?'কীভাবে শুরু করতে চান?':'How would you like to start?'} sheet onClose={()=>{setChoosing(false);setResumeImport(false);setSeedPaper(undefined);}}>
      {seedPaper && <p>Include “{seedPaper.title}” when you confirm your project.</p>}
      <div className="refined-create">
        {[
          {label:'Guide me from the beginning',hint:hasJourneyDraft()?'Resume your Atlas Journey':'Choose a subject and explore ideas',icon:Compass,run:()=>beginJourney(false)},
          {label:'I already have a topic',hint:'Shape it into a question in Idea Lab',icon:BookOpen,run:()=>{setChoosing(false);openIdeaLab();}},
          {label:'Start from research papers',hint:'Use saved papers or find your first source',icon:Search,run:()=>beginJourney(true)},
          {label:'Set up manually',hint:'Enter the project details yourself',icon:FilePenLine,run:()=>{setChoosing(false);requestAnimationFrame(()=>openNewProjectDialog(onProjectCreated.current,true,seedPaper));}},
        ].map(({label,hint,icon:Icon,run})=><button className="refined-create-action" key={label} onClick={run}><span className="refined-tile-icon"><Icon size={22}/></span><span><strong>{t(label)}</strong><small>{t(hint)}</small></span><ArrowRight size={18}/></button>)}
      </div>
    </AtlasDialog>}
    <NewProjectDialog dialog={dialog} projectTitle={projectTitle} title={newTitle} discipline={newDiscipline}
      goal={newGoal} experience={newExperience} onTitleChange={setNewTitle} onDisciplineChange={setNewDiscipline}
      onGoalChange={setNewGoal} onExperienceChange={setNewExperience} onSubmit={create} onClose={() => {
        setSeedPaper(undefined);setResumeImport(false);
        const opener = mobileProjectOpener.current;
        mobileProjectOpener.current = null;
        if (opener?.isConnected) opener.focus({ preventScroll: true });
      }} />
  </div></GuidedContext.Provider>;
}
