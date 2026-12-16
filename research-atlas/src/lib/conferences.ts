import { z } from 'zod';

export function isCalendarDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000') || value === '9999-12-31') return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

const dateField = z.string().refine(isCalendarDate);
const utcTime = z.iso.datetime();
export const disciplines = ['Business and management', 'Economics and finance', 'Computer science and information technology', 'Engineering and technology', 'Medicine and health sciences', 'Law', 'Social sciences', 'Education', 'Natural sciences', 'Mathematics and statistics', 'Humanities and arts', 'Environmental sciences', 'Multidisciplinary research'] as const;
export const conferenceChecks = {
  organizer: 'Organizer, official domain and contact details',
  history: 'Earlier editions and published proceedings',
  committee: 'Program committee and institutional affiliations',
  review: 'Submission rules and peer-review process',
  fees: 'Fees and refund policy',
  schedule: 'Agreement between dates, venue and announcements',
  concerns: 'Warnings, conflicting information and their sources',
} as const;
export type ConferenceCheck = keyof typeof conferenceChecks;
export const conferenceCheckKeys = Object.keys(conferenceChecks) as ConferenceCheck[];
const reviewNotes = z.partialRecord(z.enum(conferenceCheckKeys), z.string().trim().min(1).max(600));
const evidenceLink = z.string().max(1200).refine(value => Boolean(safeConferenceUrl(value)));
const deadlineSchema = z.object({
  date: dateField,
  opens: dateField.optional(),
  observedOpen: dateField.optional(),
  label: z.string().min(1).max(100),
  cutoff: z.string().max(120).optional(),
  track: z.string().max(100).optional(),
  personal: z.boolean().optional(),
  kind: z.enum(['abstract', 'paper', 'extended', 'poster', 'acceptance', 'camera-ready', 'author-registration', 'early-registration', 'registration', 'other']).optional(),
  at: utcTime.optional(),
}).refine(deadline => !deadline.opens || deadline.opens <= deadline.date);
export const conferenceSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/).max(100),
  title: z.string().trim().min(1).max(200),
  organizer: z.string().max(200),
  field: z.string().max(100),
  location: z.string().max(160),
  region: z.enum(['bangladesh', 'international']),
  start: dateField,
  end: dateField,
  url: z.string().max(1200),
  deadlines: z.array(deadlineSchema).max(8),
  checked: dateField.optional(),
  acronym: z.string().max(60).optional(),
  edition: z.number().int().optional(),
  host: z.string().max(200).optional(),
  seriesId: z.string().max(100).optional(),
  provenance: z.enum(['organizer','society calendar','discovery lead']).optional(),
  eventType: z.enum(['Conference','Symposium','Congress','Workshop','Research meeting','School','Other academic event']).optional(),
  submissionStatus: z.enum(['closed','attendance only']).optional(),
  submissionUrl: evidenceLink.optional(),
  remotePresentation: evidenceLink.optional(),
  studentEligibility: z.enum(['students', 'undergraduates']).optional(),
  publications: z.array(z.object({
    organization: z.string().max(120), outlet: z.string().max(180), role: z.enum(['proceedings','platform','poster abstracts','special issue','invitation','historical proceedings','abstract book','technical sponsor','sponsor','organizer','host']),
    status: z.enum(['withdrawn','conflicting']).optional(),
    series: z.string().max(180).optional(), journal: z.string().max(180).optional(),
    issn: z.string().max(20).optional(), isbn: z.string().max(32).optional(), doi: z.string().max(160).optional(),
    conditions: z.string().max(500), evidence: z.string().refine(value => Boolean(safeConferenceUrl(value))), checked: dateField,
  })).max(12).optional(),
  indexing: z.array(z.object({
    database: z.string().max(80), status: z.enum(['exact edition','series only','previous edition','organizer intention','submitted','unverified','discontinued','conflicting']),
    detail: z.string().max(400), evidence: z.string().refine(value => Boolean(safeConferenceUrl(value))), checked: dateField,
  })).max(12).optional(),
  fees: z.array(z.object({
    amount: z.number().min(0).max(10000000), currency: z.string().regex(/^[A-Z]{3}$/), label: z.string().min(1).max(100),
  })).max(12).optional(),
  sourceEvidence: z.array(z.string().refine(value => Boolean(safeConferenceUrl(value)))).max(12).optional(),
  notes: z.string().max(2000).optional(),
  reviewNotes: reviewNotes.optional(),
  country: z.string().max(80).optional(),
  countryCode: z.string().regex(/^[A-Z]{2}$/).optional(),
  city: z.string().max(100).optional(),
  venue: z.string().max(160).optional(),
  topics: z.array(z.string().max(100)).max(16).optional(),
  disciplines: z.array(z.enum(disciplines)).max(disciplines.length).optional(),
  format: z.enum(['physical', 'online', 'hybrid']).optional(),
  status: z.enum(['scheduled', 'postponed', 'cancelled']).optional(),
  source: z.string().max(1200).optional(),
  startTime: utcTime.optional(),
  endTime: utcTime.optional(),
  timezone: z.string().max(80).optional(),
}).refine(event => event.end >= event.start, 'The end date must be on or after the start date.')
  .refine(event => (!event.startTime && !event.endTime) ||
    (event.startTime && event.endTime && event.timezone && Date.parse(event.startTime) < Date.parse(event.endTime)),
  'Timed events require a verified timezone and ordered start and end.');

export type Conference = z.infer<typeof conferenceSchema>;
export const savedConferencesSchema = z.array(conferenceSchema).max(100);
export const conferenceTrackerKey = 'research-atlas-conference-tracker-v1';
const checked = '2026-11-06';

// Dates are from the linked organizers. Directory results are never promoted here automatically.
const originalConferences: Conference[] = [
  {
    id: 'aera-2027', title: 'AERA Annual Meeting',
    organizer: 'American Educational Research Association', field: 'Education research', location: 'Toronto, Canada', region: 'international',
    start: '2027-04-14', end: '2027-04-18', url: 'https://www.aera.net/Events-Meetings/AERA-2027-Annual-Meeting/FAQ-and-Key-Dates', checked: '2026-11-24',
    deadlines: [{ date: '2027-03-05', label: 'Presenting author registration and final paper upload' }],
  },
  {
    id: 'aaas-2027', title: 'AAAS Annual Meeting',
    organizer: 'American Association for the Advancement of Science', field: 'Science, policy and public engagement', location: 'Chicago, United States', region: 'international',
    start: '2027-02-18', end: '2027-02-20', url: 'https://meetings.aaas.org/program/about-the-meeting/', checked: '2026-11-24',
    deadlines: [],
  },
  {
    id: 'iccdrm-2026', title: 'International Conference on Climate and Disaster Risk Management',
    organizer: 'University of Dhaka', field: 'Climate and disaster risk', location: 'Dhaka, Bangladesh', region: 'bangladesh',
    start: '2026-12-08', end: '2026-12-09', url: 'https://www.du.ac.bd/webPost/97/27482', checked,
    deadlines: [{ date: '2026-11-10', label: 'Registration deadline' }],
  },
  {
    id: 'icce-2026', title: 'International Conference on Civil Engineering (ICCE 2026)',
    organizer: 'Bangladesh University of Engineering and Technology', field: 'Civil engineering', location: 'Dhaka, Bangladesh', region: 'bangladesh',
    start: '2026-12-17', end: '2026-12-19', url: 'https://conf.ce.buet.ac.bd/schedules.html', checked,
    deadlines: [{ date: '2026-11-30', label: 'Registration for non-presenting attendees' }],
  },
  {
    id: 'icfmucc-2027', eventType: 'Conference', title: 'The Future of the Muslim Ummah Amid Contemporary Challenges',
    organizer: 'International Islamic University Chittagong', field: 'Islamic studies and society', location: 'Chattogram, Bangladesh', region: 'bangladesh',
    start: '2027-01-26', end: '2027-01-27', url: 'https://icfmucc.iiuc.ac.bd/', checked,
    deadlines: [{ date: '2026-12-10', label: 'Full paper deadline for accepted abstracts' }],
  },
  {
    id: 'iceeict-2027', title: 'International Conference on Electrical Engineering and ICT (ICEEICT 2027)',
    organizer: 'Military Institute of Science & Technology', field: 'Electrical engineering and computing', location: 'Dhaka, Bangladesh and online', region: 'bangladesh',
    start: '2027-01-28', end: '2027-01-30', url: 'https://iceeict.mist.ac.bd/', checked,
    deadlines: [{ date: '2026-11-10', label: 'Paper submission deadline' }, { date: '2026-12-27', label: 'Author registration deadline' }],
  },
  {
    id: 'aafs-2027', title: 'AAFS Annual Scientific Conference',
    organizer: 'American Academy of Forensic Sciences', field: 'Forensic science', location: 'Orlando, United States', region: 'international',
    start: '2027-02-15', end: '2027-02-20', url: 'https://accounts.aafs.org/Meetings/Abstract-Submission-Instructions.aspx', checked,
    deadlines: [{ date: '2026-12-31', label: 'Registration deadline for accepted presenters' }],
  },
  {
    id: 'egu-2027', title: 'European Geosciences Union General Assembly',
    organizer: 'European Geosciences Union', field: 'Earth and planetary sciences', location: 'Vienna, Austria and online', region: 'international',
    start: '2027-04-04', end: '2027-04-09', url: 'https://www.egu27.eu/authors/how-to-submit.html', checked,
    deadlines: [{ date: '2027-01-12', label: 'Abstract submission deadline', kind: 'abstract', cutoff: '13:00 CET', at: '2027-01-12T12:00:00Z' }],
  },
  {
    id: 'chi-2027', seriesId: 'chi',
    publications: [
      { organization: 'ACM', outlet: 'CHI Conference Proceedings', role: 'proceedings', conditions: 'Accepted papers require a publication-ready manuscript and author registration.', evidence: 'https://chi2027.acm.org/authors/papers/', checked: '2026-12-12' },
      { organization: 'ACM', outlet: 'CHI 2025 Conference Proceedings', series: 'CHI Conference Proceedings', role: 'historical proceedings', doi: '10.1145/3706598', isbn: '9798400713941', conditions: 'Crossref and DBLP identify the published 2025 proceedings. Those records establish coverage for 2025 only.', evidence: 'https://doi.org/10.1145/3706598', checked: '2026-12-16' },
      { organization: 'ACM', outlet: 'CHI Extended Abstracts', role: 'poster abstracts', conditions: 'Accepted poster submissions are published as extended abstracts in the ACM Digital Library.', evidence: 'https://chi2027.acm.org/authors/posters/', checked: '2026-12-12' },
    ],
    indexing: [{ database: 'DBLP', status: 'previous edition', detail: 'DBLP lists the 2025 CHI proceedings. Coverage of the 2027 edition is unverified.', evidence: 'https://dblp.org/db/conf/chi/chi2025.html', checked: '2026-12-12' }],
    title: 'ACM CHI Conference on Human Factors in Computing Systems',
    organizer: 'ACM SIGCHI', field: 'Human-computer interaction', location: 'Pittsburgh, United States', region: 'international',
    start: '2027-05-10', end: '2027-05-14', url: 'https://chi2027.acm.org/', checked,
    deadlines: [{ date: '2027-01-21', label: 'Poster submission deadline', kind: 'poster', cutoff: 'Anywhere on Earth (AoE)' }],
  },
  {
    id: 'biosensors-2027', eventType: 'Congress',
    publications: ['Biosensors and Bioelectronics', 'Biosensors and Bioelectronics: X', 'Sensing and Bio-Sensing Research'].map(outlet => ({
      organization: 'Elsevier', role: 'special issue' as const, outlet,
      evidence: 'https://www.elsevier.com/en-gb/events/conferences/all/anniversary-world-congress-on-biosensors/participate',
      conditions: 'Authors of accepted abstracts may submit a manuscript for separate journal peer review.', checked: '2026-12-12',
    })), title: 'World Congress on Biosensors',
    organizer: 'Elsevier and Biosensors & Bioelectronics', field: 'Biosensors and health technology', location: 'Kyoto, Japan', region: 'international',
    start: '2027-05-18', end: '2027-05-20', url: 'https://www.elsevier.com/en-gb/events/conferences/all/anniversary-world-congress-on-biosensors', checked,
    deadlines: [{ date: '2026-11-13', label: 'Abstract submission deadline' }, { date: '2027-02-26', label: 'Author registration deadline' }],
  },
  {
    id: 'icml-2027',
    indexing: [{database:'DBLP',status:'previous edition',detail:'DBLP records ICML 2025 in Vancouver. No inference for 2027.', evidence:'https://dblp.org/db/conf/icml/icml2025.html',checked:'2026-12-12'}],
    title: 'International Conference on Machine Learning (ICML 2027)',
    organizer: 'ICML', field: 'Machine learning', location: 'Rio de Janeiro, Brazil', region: 'international',
    start: '2027-07-31', end: '2027-08-06', url: 'https://icml.cc/Conferences/2027/Dates', checked,
    deadlines: [],
  },
];

const originalMetadata: Record<string, Pick<Conference, 'country' | 'countryCode' | 'disciplines' | 'format'>> = {
  'aera-2027': { country: 'Canada', countryCode: 'CA', disciplines: ['Education'] },
  'aaas-2027': { country: 'United States', countryCode: 'US', disciplines: ['Multidisciplinary research', 'Natural sciences'] },
  'iccdrm-2026': { country: 'Bangladesh', countryCode: 'BD', disciplines: ['Environmental sciences', 'Social sciences'] },
  'icce-2026': { country: 'Bangladesh', countryCode: 'BD', disciplines: ['Engineering and technology'] },
  'icfmucc-2027': { country: 'Bangladesh', countryCode: 'BD', disciplines: ['Humanities and arts', 'Social sciences'] },
  'iceeict-2027': { country: 'Bangladesh', countryCode: 'BD', disciplines: ['Engineering and technology', 'Computer science and information technology'], format: 'hybrid' },
  'aafs-2027': { country: 'United States', countryCode: 'US', disciplines: ['Natural sciences', 'Law'] },
  'egu-2027': { country: 'Austria', countryCode: 'AT', disciplines: ['Natural sciences', 'Environmental sciences'], format: 'hybrid' },
  'chi-2027': { country: 'United States', countryCode: 'US', disciplines: ['Computer science and information technology'] },
  'biosensors-2027': { country: 'Japan', countryCode: 'JP', disciplines: ['Medicine and health sciences', 'Engineering and technology'] },
  'icml-2027': { country: 'Brazil', countryCode: 'BR', disciplines: ['Computer science and information technology'] },
};

const newChecked = '2026-12-03';
export const curatedConferenceRecords: Conference[] = [
  ...originalConferences.map(event => ({
    ...event, ...originalMetadata[event.id], source: event.url,
    checked: ['iceeict-2027', 'egu-2027'].includes(event.id) ? newChecked : event.checked,
  })),
  {
    id: 'icrpset-2026', title: 'International Conference on Recent Progresses in Science, Engineering and Technology',
    organizer: 'Faculty of Engineering, University of Rajshahi', field: 'Science and engineering',
    region: 'bangladesh', country: 'Bangladesh', countryCode: 'BD', city: 'Rajshahi', venue: 'University of Rajshahi', location: 'Rajshahi, Bangladesh and online', format: 'hybrid',
    disciplines: ['Engineering and technology', 'Natural sciences'], start: '2026-12-05', end: '2026-12-06', checked: newChecked,
    url: 'https://csa.ru.ac.bd/icrpset/2026/', source: 'https://enotice.vtools.ieee.org/public/206075',
    deadlines: [{ date: '2026-08-15', label: 'Full paper submission', kind: 'paper' }, { date: '2026-10-05', label: 'Registration deadline', kind: 'registration' }],
  },
  {
    id: 'icmiee-2026', title: 'International Conference on Mechanical, Industrial and Energy Engineering',
    organizer: 'Khulna University of Engineering & Technology', field: 'Mechanical and energy engineering', region: 'bangladesh',
    country: 'Bangladesh', countryCode: 'BD', city: 'Khulna', venue: 'KUET', location: 'Khulna, Bangladesh', format: 'physical',
    disciplines: ['Engineering and technology'], start: '2026-12-17', end: '2026-12-19', checked: newChecked,
    url: 'https://icmiee.kuet.ac.bd/2026/index.html', deadlines: [{ date: '2026-11-20', label: 'Registration deadline', kind: 'registration' }],
  },
  {
    id: 'icerie-2027', title: 'International Conference on Engineering Research, Innovation, and Education',
    organizer: 'Shahjalal University of Science and Technology', field: 'Engineering research and education', region: 'bangladesh',
    country: 'Bangladesh', countryCode: 'BD', city: 'Sylhet', venue: 'SUST', location: 'Sylhet, Bangladesh',
    disciplines: ['Engineering and technology', 'Education'], start: '2027-01-21', end: '2027-01-23', checked: newChecked,
    url: 'https://icerie2027.sust.edu/', deadlines: [{ date: '2026-12-10', label: 'Early registration rate ends', kind: 'registration' }],
  },
  {
    id: 'idaa-2027', seriesId: 'idaa', publications: [
      { organization: 'IEEE', outlet: 'IEEE Xplore', role: 'platform', conditions: 'The organizer plans to submit eligible accepted and presented papers for inclusion. Approval is pending.', evidence: 'https://idaa.diu.edu.bd/', checked: '2026-12-12' },
    ], title: 'International Conference on Intelligent Data Analysis and Applications',
    organizer: 'Daffodil International University', field: 'Intelligent data analysis', region: 'bangladesh',
    country: 'Bangladesh', countryCode: 'BD', city: 'Dhaka', venue: 'Daffodil International University', location: 'Dhaka, Bangladesh',
    disciplines: ['Computer science and information technology', 'Mathematics and statistics'], start: '2027-06-11', end: '2027-06-12', checked: newChecked,
    url: 'https://idaa.diu.edu.bd/', deadlines: [{ date: '2026-12-31', label: 'Paper submission deadline', kind: 'paper' }, { date: '2027-03-31', label: 'Acceptance notification', kind: 'acceptance' }, { date: '2027-05-10', label: 'Camera-ready submission', kind: 'camera-ready' }, { date: '2027-05-12', label: 'Registration deadline', kind: 'registration' }],
  },
  {
    id: 'aaai-2027',
    indexing: [{database:'DBLP',status:'previous edition',detail:'DBLP lists AAAI 2025 in Philadelphia. The Montréal edition is unverified.', evidence:'https://dblp.org/db/conf/aaai/index.html',checked:'2026-12-12'}],
    title: 'AAAI Conference on Artificial Intelligence',
    organizer: 'Association for the Advancement of Artificial Intelligence', field: 'Artificial intelligence', region: 'international',
    country: 'Canada', countryCode: 'CA', city: 'Montréal', venue: 'Palais des congrès de Montréal', location: 'Montréal, Canada',
    disciplines: ['Computer science and information technology'], start: '2027-02-16', end: '2027-02-23', checked: newChecked,
    url: 'https://aaai.org/conference/aaai/aaai-27/', deadlines: [],
  },
  {
    id: 'assa-2027', title: 'Allied Social Science Associations Annual Meeting',
    organizer: 'American Economic Association', field: 'Economics', region: 'international',
    country: 'United States', countryCode: 'US', city: 'Washington, DC', location: 'Washington, DC, United States', format: 'physical',
    disciplines: ['Economics and finance', 'Social sciences'], start: '2027-01-03', end: '2027-01-05', checked: newChecked,
    url: 'https://www.aeaweb.org/conference/2027-general-information', source: 'https://www.aeaweb.org/conference/future-annual-meetings', deadlines: [],
  },
  {
    id: 'iocas-2027', title: 'International Online Conference on Administrative Sciences',
    organizer: 'Administrative Sciences', field: 'Administrative sciences and management', region: 'international',
    location: 'Online', format: 'online', disciplines: ['Business and management', 'Social sciences'],
    start: '2027-03-04', end: '2027-03-05', checked: newChecked,
    url: 'https://sciforum.net/event/IOCAS2027', deadlines: [],
  },
];

export function safeConferenceUrl(value: string) {
  if (/[\u0000-\u0020\u007f]/.test(value)) return undefined;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : undefined;
  } catch { return undefined; }
}

// Shared validation boundary for reviewed imports. An invalid batch never replaces the current catalogue.
export function acceptConferenceCatalogue(value: unknown, previous: Conference[] = []) {
  const parsed = z.array(conferenceSchema).min(1).max(2000).safeParse(value);
  if (!parsed.success || parsed.data.some(event => !event.checked || !safeConferenceUrl(event.url) ||
    (event.source !== undefined && !safeConferenceUrl(event.source)))) return { events: previous, accepted: false };
  const unique = new Map<string, Conference>();
  const names = new Set<string>();
  for (const event of [...parsed.data].sort((a, b) => (b.checked ?? '').localeCompare(a.checked ?? ''))) {
    const name = [event.title, event.start, event.countryCode ?? event.country ?? event.location].join(' ')
      .normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
    if (unique.has(event.id) || names.has(name)) continue;
    names.add(name);
    unique.set(event.id, event);
  }
  return { events: [...unique.values()], accepted: true };
}

// Organizer-reviewed snapshots for sites whose public HTML only contains a JavaScript shell.
export const reviewedEditions: Conference[] = [
  {
    id: 'name-2027', acronym: 'NAME', title: 'International Conference on Nano-Bio and Advanced Materials Engineering (NAME 2027)',
    organizer: 'Jashore University of Science and Technology', field: 'Nanotechnology and materials',
    country: 'Bangladesh', countryCode: 'BD', location: "Cox's Bazar, Bangladesh", region: 'bangladesh',
    disciplines: ['Engineering and technology', 'Natural sciences'], start: '2027-01-08', end: '2027-01-09',
    checked: '2026-12-12', url: 'https://name2027.just.edu.bd/',
    deadlines: [{kind:'abstract',label:'Extended abstract deadline',date:'2026-10-15'}, {kind:'registration',label:'Registration closes',date:'2027-01-01'}],
  },
  {
    id: 'icss-2027', acronym: 'ICSS', title: 'International Conference on Social Sciences (ICSS 2027)',
    organizer: 'Shahjalal University of Science and Technology (SUST)', field:'Social sciences',
    country: 'Bangladesh', countryCode: 'BD', location:'Sylhet, Bangladesh', region:'bangladesh',
    disciplines:['Social sciences'], start:'2027-01-08', end:'2027-01-09', submissionStatus:'closed',
    checked:'2026-12-12', url:'https://icss2027.sust.edu.bd/',
    deadlines:[{kind:'abstract',label:'Abstract deadline',date:'2026-10-25'},{kind:'paper',label:'Full paper deadline',date:'2026-11-30'}],
    publications:[
      {organization:'SUST',role:'abstract book',outlet:'Book of Abstracts',conditions:'The organizer announces an abstract collection. Check eligibility with the secretariat.',checked:'2026-12-12',evidence:'https://icss2027.sust.edu.bd/'},
      {organization:'SUST',role:'special issue',outlet:'SUST Journal of Social Sciences',conditions:'A special issue is announced. Confirm journal review and selection requirements.',checked:'2026-12-12',evidence:'https://icss2027.sust.edu.bd/'},
    ],
  },
];

export const curatedCatalogue = acceptConferenceCatalogue([...curatedConferenceRecords, ...reviewedEditions]);
export const conferences = curatedCatalogue.events;

export const conferenceDirectories = {
  bangladesh: {
    official: [
      { label: 'IEEE Bangladesh Section', url: 'https://www.ieeebd.com/ieee-bds/' },
      { label: 'University of Dhaka disaster studies events', url: 'https://www.du.ac.bd/allPostRecord/97/Event' },
      { label: 'RUET conference portal', url: 'https://icecte.ruet.ac.bd/' },
    ],
    discovery: [
      { label: 'AllConferenceAlert.com Bangladesh', url: 'https://www.allconferencealert.com/bangladesh' },
      { label: 'AllConferenceAlert.net Bangladesh', url: 'https://allconferencealert.net/bangladesh' },
      { label: '10Times Bangladesh', url: 'https://10times.com/bangladesh/conferences' },
      { label: 'International Conference Alerts Bangladesh', url: 'https://internationalconferencealerts.com/engineering/bangladesh' },
    ],
  },
  international: {
    official: [
      { label: 'IEEE Conference Search', url: 'https://events.ieee.org/search-ieee-conferences/' },
      { label: 'ACM Conferences', url: 'https://www.acm.org/conferences' },
      { label: 'Elsevier Conferences', url: 'https://www.elsevier.com/events/conferences' },
      { label: 'Nature Conferences', url: 'https://conferences.nature.com/' },
      { label: 'Springer Nature proceedings guidance', url: 'https://www.springernature.com/gp/authors/publish-a-book/step-by-step-conference-proceedings' },
    ],
    discovery: [
      { label: 'WikiCFP', url: 'http://www.wikicfp.com/cfp/allcfp' },
      { label: '10Times global directory', url: 'https://10times.com/conferences' },
      { label: 'Conference Locate (Clocate)', url: 'https://www.clocate.com/international-conferences/' },
    ],
  },
};

export function localDateKey(date = new Date()) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${String(date.getFullYear()).padStart(4, '0')}-${month}-${day}`;
}

export function shiftDate(day: string, offset: number) {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
}

export function shiftMonths(day: string, months: number) {
  const date = new Date(day + 'T00:00:00Z');
  const last = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + months + 1, 0));
  last.setUTCDate(Math.min(last.getUTCDate(), date.getUTCDate()));
  return last.toISOString().slice(0,10);
}

const dateFormatter = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeZone: 'UTC' });
export function showDate(day: string) {
  return dateFormatter.format(new Date(`${day}T00:00:00Z`));
}

export function isSubmissionDeadline(item: Conference['deadlines'][number]) {
  return !item.personal && (item.kind ? ['abstract', 'paper', 'poster', 'extended'].includes(item.kind) :
    /\b(abstract|paper|poster|proposal)\b/i.test(item.label) && !/registration/i.test(item.label));
}

export function nextDeadline(event: Conference, today: string, submissionOnly = false, now = Date.now()) {
  if (event.status === 'cancelled' || event.status === 'postponed' || submissionOnly && event.submissionStatus) return undefined;
  return event.deadlines.filter(item => (item.at ? Date.parse(item.at) >= now : item.date >= today) &&
    (!submissionOnly || isSubmissionDeadline(item)))
    .sort((a, b) => a.date.localeCompare(b.date))[0];
}

export type CalendarSlot = {
  id: string; uidKey: string; label: string; title: string; start: string; end: string; location: string;
  details: string; url?: string; startTime?: string; endTime?: string;
};

export function calendarSlots(event: Conference, today: string): CalendarSlot[] {
  if (event.status === 'cancelled' || event.status === 'postponed') return [];
  const url = safeConferenceUrl(event.url);
  const source = [event.organizer && `Organizer: ${event.organizer}`, url && `Official site: ${url}`].filter(Boolean).join('\n');
  return [
    { id: 'event', uidKey: 'event', label: 'Conference dates', title: event.title, start: event.start, end: event.end,
      startTime: event.startTime, endTime: event.endTime, location: [event.venue, event.location].filter(Boolean).join(', '), url,
      details: [event.timezone && `Organizer time zone: ${event.timezone}`, source].filter(Boolean).join('\n') },
    ...event.deadlines.map((item, index) => ({
      id: `deadline-${item.date}-${index}`,
      uidKey: `deadline-${index}`,
      label: item.track ? item.label+' · '+item.track : item.label,
      title: `${item.label}${item.track ? ' · '+item.track : ''}: ${event.title}`,
      start: item.date,
      end: item.date,
      location: '',
      url, startTime: item.at,
      details: [item.cutoff ? `Listed cutoff: ${item.cutoff}` : 'Confirm the cutoff with the organizer.', source].filter(Boolean).join('\n'),
    })).filter(item => item.start >= today).sort((a, b) => a.start.localeCompare(b.start)),
  ];
}

const compact = (day: string) => day.replace(/-/g, '');
const calendarTimestamp = (time: string) => new Date(time).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
export function googleCalendarUrl(slot: CalendarSlot) {
  const start = slot.startTime ? calendarTimestamp(slot.startTime) : compact(slot.start);
  const end = slot.startTime ? calendarTimestamp(slot.endTime ?? slot.startTime) : compact(shiftDate(slot.end, 1));
  const params = new URLSearchParams({
    action: 'TEMPLATE', text: slot.title, dates: `${start}/${end}`,
    details: slot.details, location: slot.location,
  });
  return `https://calendar.google.com/calendar/render?${params}`;
}

function escapeCalendarText(value: string) {
  return value.replace(/\\/g, '\\\\').replace(/\r\n|\n|\r/g, '\\n').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').replace(/,/g, '\\,').replace(/;/g, '\\;');
}

// RFC 5545 folds content lines at 75 octets and continues on a leading space.
function foldCalendarLine(line: string) {
  const encoder = new TextEncoder();
  let folded = '';
  let width = 0;
  for (const char of line) {
    const size = encoder.encode(char).length;
    if (width + size > 75) { folded += '\r\n '; width = 1; }
    folded += char;
    width += size;
  }
  return folded;
}

export function calendarIcs(event: Conference, slot: CalendarSlot, now = new Date(), reminderDays = 0) {
  const reminder = Number.isInteger(reminderDays) && reminderDays >= 1 && reminderDays <= 30;
  const url = slot.url && safeConferenceUrl(slot.url);
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Research Atlas//Conference Planner//EN', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT',
    `UID:${event.id}-${slot.uidKey}@research-atlas.local`, `DTSTAMP:${calendarTimestamp(now.toISOString())}`,
    ...(slot.startTime ? [`DTSTART:${calendarTimestamp(slot.startTime)}`, ...(slot.endTime ? [`DTEND:${calendarTimestamp(slot.endTime)}`] : [])] :
      [`DTSTART;VALUE=DATE:${compact(slot.start)}`, `DTEND;VALUE=DATE:${compact(shiftDate(slot.end, 1))}`]),
    `SUMMARY:${escapeCalendarText(slot.title)}`, `LOCATION:${escapeCalendarText(slot.location)}`,
    `DESCRIPTION:${escapeCalendarText(slot.details)}`, ...(url ? [`URL:${url}`] : []),
    ...(reminder ? ['BEGIN:VALARM', `TRIGGER:-P${reminderDays}D`, 'ACTION:DISPLAY', 'DESCRIPTION:Conference reminder', 'END:VALARM'] : []),
    'END:VEVENT', 'END:VCALENDAR', '',
  ].map(foldCalendarLine).join('\r\n');
}
