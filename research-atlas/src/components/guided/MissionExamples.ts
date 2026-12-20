import type {Project,Stage} from '@/lib/model';
import {lessons,type Pair} from './MissionContent';

type Approach = 'qualitative'|'quantitative'|'mixed'|'review'|'computational'|'evaluation'|'theory'|'interpretive';
type Example = {
  id:string; discipline:Pair; match:RegExp; applicableResearchTypes:Approach[];
  topic:Pair; focus:Pair; question:Pair; method:Pair; keywords:string;
  location?:{who:Pair;where:Pair};
};
function example(value:Example) {
  return {...value, conceptId:'question', practiceLabel:['Practice example','অনুশীলনের উদাহরণ'] as Pair};
}
export type MissionExample=ReturnType<typeof example>;

// These are prompts for practising a skill. They never create source records or findings.
export const examples = [
  example({
    id:'information-systems',discipline:['Information Systems','তথ্যব্যবস্থা'],
    match:/information systems?|\bMIS\b|তথ্যব্যবস্থা|তথ্য ব্যবস্থাপনা|ইনফরমেশন সিস্টেম/i,
    applicableResearchTypes:['mixed','qualitative'],
    topic:['Course registration systems','কোর্স নিবন্ধনের অনলাইন ব্যবস্থা'],
    focus:['first-year students','প্রথম বর্ষের শিক্ষার্থীরা'],
    question:['Where do first-year students get stuck when registering for courses online?','অনলাইনে কোর্স নিবন্ধনের সময় প্রথম বর্ষের শিক্ষার্থীরা কোন ধাপে আটকে যান?'],
    method:['Count errors at each step, then ask volunteers what they found confusing.','প্রতি ধাপে ভুল গুনুন। এরপর স্বেচ্ছায় অংশ নেওয়া শিক্ষার্থীদের জিজ্ঞেস করুন কোন বিষয় বুঝতে সমস্যা হয়েছে।'],
    keywords:'online course registration first-year students usability',
  }),
  example({
    id:'computer-science',discipline:['Computer Science','কম্পিউটার বিজ্ঞান'],
    match:/computer science|computing|software|cybersecurity|machine learning|algorithms?|human.computer|\bCSE\b|কম্পিউটার|সফটওয়্যার|মেশিন লার্নিং/i,
    applicableResearchTypes:['computational','evaluation'],
    topic:['Bangla search accuracy','বাংলায় অনুসন্ধানের নির্ভুলতা'],
    focus:['two search tools','দুটি সার্চ টুল'],
    question:['Which of two tools returns more relevant results for the same Bangla queries?','একই বাংলা শব্দ দিয়ে খুঁজলে কোন টুলটি বেশি প্রাসঙ্গিক ফল দেয়?'],
    method:['Run both tools on the same held-out queries and compare the top five results against agreed criteria.','আগে ব্যবহার করেননি এমন একই প্রশ্ন দুই টুলে দিন। আগেই ঠিক করা নিয়মে প্রথম পাঁচটি ফল তুলনা করুন।'],
    keywords:'Bengali information retrieval search precision',
  }),
  example({
    id:'finance',discipline:['Finance','ফিন্যান্স'],
    match:/financ|banking|ফিন্যান্স|আর্থিক|ব্যাংক/i,applicableResearchTypes:['quantitative'],
    topic:['Mobile payment fees','মোবাইল লেনদেনের খরচ'],
    focus:['three payment services','তিনটি লেনদেন সেবা'],
    question:['How much would it cost to withdraw the same amount through three mobile payment services?','তিনটি মোবাইল সেবা দিয়ে একই অঙ্কের টাকা তুলতে কত খরচ হবে?'],
    method:['Compare published fees for the same date, amount and withdrawal channel.','একই তারিখে একই উপায়ে একই অঙ্কের টাকা তোলার প্রকাশিত খরচ তুলনা করুন।'],
    keywords:'mobile financial services withdrawal fees Bangladesh',
  }),
  example({
    id:'economics',discipline:['Economics','অর্থনীতি'], match:/economic|অর্থনীতি/i,applicableResearchTypes:['theory','quantitative'],
    topic:['Demand for rice','চালের চাহিদা'],
    focus:['two models of demand','চাহিদার দুটি মডেল'],
    question:['How do two models predict changes in rice demand as income rises?','আয় বাড়লে চালের চাহিদা কীভাবে বদলাবে বলে দুটি মডেল ধারণা দেয়?'],
    method:['Use the same prices and starting income in both models. Examine which assumptions change the predictions.','দুই মডেলে একই দাম ও প্রাথমিক আয় নিন। কোন অনুমান বদলালে পূর্বাভাস বদলায় দেখুন।'],
    keywords:'rice demand income elasticity models',
  }),
  example({
    id:'law',discipline:['Law','আইন'],match:/\blaw\b|governance|digital rights|আইন|ডিজিটাল অধিকার/i,applicableResearchTypes:['interpretive','theory'],
    topic:['Consent to data collection','তথ্য সংগ্রহে সম্মতি'],
    focus:['two privacy policies','দুটি গোপনীয়তা নীতি'],
    question:['How do two university privacy policies define voluntary consent?','দুটি বিশ্ববিদ্যালয়ের গোপনীয়তা নীতিতে স্বেচ্ছাসম্মতি কীভাবে ব্যাখ্যা করা হয়েছে?'],
    method:['Compare the exact clauses, dates and exceptions in both policies.','দুই নীতির প্রাসঙ্গিক ধারা, তারিখ ও ব্যতিক্রম মিলিয়ে দেখুন।'],
    keywords:'university privacy policy informed consent',
  }),
  example({
    id:'engineering',discipline:['Engineering','প্রকৌশল'],match:/engineer|energy systems|প্রকৌশল|শক্তি ব্যবস্থা/i,applicableResearchTypes:['evaluation','quantitative'],
    topic:['Cooling performance','ঠান্ডা রাখার কার্যকারিতা'],
    focus:['two roof materials','ছাদের দুটি উপাদান'],
    question:['How do midday temperatures compare under two roof materials in the same sunlight?','একই রোদে দুই উপাদানে তৈরি ছাদের নিচে দুপুরের তাপমাত্রা কতটা আলাদা?'],
    method:['Use identical model buildings, change only the roof and repeat measurements at the same times.','একই রকম মডেল ঘরের শুধু ছাদ বদলান। কয়েক দিন একই সময়ে তাপমাত্রা মাপুন।'],
    keywords:'roof material thermal performance model building',
  }),
  example({
    id:'health',discipline:['Health and pharmacy','স্বাস্থ্য ও ফার্মেসি'],match:/health|pharma|medicin|nutrition|nursing|স্বাস্থ্য|ফার্মেসি|চিকিৎসা|পুষ্টি/i,applicableResearchTypes:['review'],
    topic:['Access to medicine information','ওষুধের তথ্য পাওয়ার সুযোগ'],
    focus:['studies of rural pharmacies','গ্রামের ফার্মেসি নিয়ে গবেষণাগুলো'],
    question:['What barriers to reading medicine labels are reported in studies of rural pharmacies?','গ্রামের ফার্মেসি নিয়ে গবেষণাগুলোতে ওষুধের লেবেল পড়তে কী কী সমস্যার কথা এসেছে?'],
    method:['Choose criteria for including studies, then compare reported barriers and study limits.','কোন গবেষণা নেবেন তার নিয়ম ঠিক করুন। এরপর উল্লেখ করা সমস্যা ও গবেষণার সীমা তুলনা করুন।'],
    keywords:'medicine label readability rural pharmacy review',
  }),
  example({
    id:'environment',discipline:['Environmental science','পরিবেশবিজ্ঞান'],match:/environment|agricultur|climate|water quality|biodiversity|পরিবেশ|কৃষি|জলবায়ু/i,applicableResearchTypes:['quantitative'],
    topic:['Rainfall and river levels','বৃষ্টিপাত ও নদীর পানির উচ্চতা'],
    focus:['two river stations','দুটি নদী পর্যবেক্ষণ কেন্দ্র'],
    question:['How do river levels at two stations change after heavy rainfall during one monsoon?','এক বর্ষায় ভারী বৃষ্টির পর দুটি কেন্দ্রে নদীর পানির উচ্চতা কীভাবে বদলায়?'],
    method:['Match daily rainfall to river records by date and check for missing days.','একই তারিখের বৃষ্টিপাত ও নদীর তথ্য মেলান। কোন দিনের তথ্য নেই দেখুন।'],
    keywords:'monsoon rainfall river water levels Bangladesh',
  }),
  example({
    id:'arts',discipline:['Arts and humanities','কলা ও মানবিক'],match:/\barts\b|literature|poetry|history|novels?|কলা|সাহিত্য|ইতিহাস|উপন্যাস/i,applicableResearchTypes:['interpretive'],
    topic:['Migration in fiction','কথাসাহিত্যে অভিবাসন'],
    focus:['two Bangla novels','দুটি বাংলা উপন্যাস'],
    question:['How do two Bangla novels portray the idea of home after migration?','দুটি বাংলা উপন্যাসে অভিবাসনের পর নিজের বাড়ির ধারণা কীভাবে ফুটে উঠেছে?'],
    method:['Look closely at selected passages. Compare imagery and consider alternative readings.','নির্বাচিত অংশ মন দিয়ে পড়ুন। চিত্রকল্প তুলনা করুন এবং অন্য কী ব্যাখ্যা হতে পারে ভাবুন।'],
    keywords:'migration belonging Bengali novels',
  }),
  example({
    id:'social',discipline:['Social sciences','সমাজবিজ্ঞান'],match:/social|sociolog|education|migration|gender|সমাজ|সামাজিক|শিক্ষাবিজ্ঞান/i,applicableResearchTypes:['qualitative'],
    topic:['Study spaces after class','ক্লাসের পরে পড়ার জায়গা'],
    focus:['students living off campus','ক্যাম্পাসের বাইরে থাকা শিক্ষার্থীরা'],
    question:['How do students living off campus choose where to study after class?','ক্যাম্পাসের বাইরে থাকা শিক্ষার্থীরা ক্লাসের পর পড়ার জায়গা কীভাবে বেছে নেন?'],
    method:['With consent, ask students about their choices and compare common reasons and exceptions.','সম্মতি নিয়ে শিক্ষার্থীদের কাছে কারণ জানতে চান। কোন কারণগুলো মেলে আর কোথায় পার্থক্য দেখুন।'],
    keywords:'off campus students study spaces qualitative',
  }),
  example({
    id:'humanities',discipline:['Humanities','মানবিক'],match:/humanities|মানবিক/i,applicableResearchTypes:['interpretive'],
    topic:['Language in newspaper headlines','সংবাদ শিরোনামের ভাষা'],
    focus:['two newspapers','দুটি সংবাদপত্র'],
    question:['How do two newspapers describe the same flood in their headlines?','একই বন্যাকে দুটি সংবাদপত্র শিরোনামে কীভাবে তুলে ধরেছে?'],
    method:['Choose the same dates. Compare the words used to describe causes and consequences.','একই তারিখের শিরোনাম বাছুন। কারণ ও পরিণতি বোঝাতে কোন শব্দ ব্যবহার হয়েছে তুলনা করুন।'],
    keywords:'framing floods newspaper headlines',
  }),
  example({
    id:'business',discipline:['Business and management','ব্যবসা ও ব্যবস্থাপনা'], match:/business|management|entrepreneur|marketing|supply chain|ব্যবসা|ব্যবস্থাপনা|বিপণন/i,applicableResearchTypes:['qualitative','mixed'],
    topic:['Digital inventory tools','পণ্যের হিসাব রাখার ডিজিটাল টুল'],
    focus:['small retailers in Dhaka','ঢাকার ছোট দোকানের মালিকেরা'],
    location:{who:['small retailers','ছোট দোকানের মালিকেরা'],where:['Dhaka','ঢাকা']},
    question:['How do small retailers in Dhaka decide whether to use digital inventory tools?','ঢাকার ছোট দোকানের মালিকেরা পণ্যের হিসাব রাখতে ডিজিটাল টুল ব্যবহার করবেন কি না কীভাবে ঠিক করেন?'],
    method:['Ask willing shop owners how they made the decision. Compare the reasons they give.','আগ্রহী দোকানমালিকদের কাছে সিদ্ধান্তের কারণ জানতে চান। তাঁদের দেওয়া কারণগুলো মিলিয়ে দেখুন।'],
    keywords:'small retailers inventory technology adoption',
  }),
];

export function exampleFor(p:Pick<Project,'topic'|'domain'|'discipline'>, department='',area=''){
  for(const context of [p.topic,p.domain,p.discipline,department,area]){
    if(!context)continue;
    const match=examples.find(item=>item.match.test(context));
    if(match)return match;
  }
}

export function workedExample(item:MissionExample|undefined, stage:Stage):Pair {
  if(!item)return lessons[stage].example;
  switch(stage){
    case 'profile':case 'question':return item.question;
    case 'topic':return [item.topic[0]+' → '+item.focus[0],item.topic[1]+' → '+item.focus[1]];
    case 'discover':return ['Try these search words: “'+item.keywords+'”.','খোঁজার জন্য এই ইংরেজি শব্দগুলো ব্যবহার করে দেখতে পারেন। “'+item.keywords+'”'];
    case 'screen':return ['A title mentions '+item.topic[0]+'. Does the abstract cover '+item.focus[0]+'?',
      'শিরোনামে আছে “'+item.topic[1]+'”। সারাংশে কি “'+item.focus[1]+'” নিয়ে আলোচনা আছে?'];
    case 'extract':return [
      'Two studies examine “'+item.topic[0]+'”. One covers a single setting. The other compares several settings.',
      '“'+item.topic[1]+'” নিয়ে দুটি গবেষণা আছে। একটি শুধু একটি জায়গায় হয়েছে। অন্যটিতে কয়েকটি জায়গা তুলনা করা হয়েছে।',
    ];
    case 'methods':case 'data':return item.method;
    default:return lessons[stage].example;
  }
}

export const lenses:Pair[]=[
  ['Explore experiences','অভিজ্ঞতা বুঝতে চাই'],
  ['Compare outcomes','ফল তুলনা করতে চাই'],
  ['Interpret texts','লেখা বিশ্লেষণ করতে চাই'],
  ['Review published work','আগের গবেষণা পর্যালোচনা করতে চাই'],
  ['Evaluate tools','টুলের কার্যকারিতা যাচাই করতে চাই'],
  ['Use in coursework','কোর্সের কাজে ব্যবহার জানতে চাই'],
];

export function suggestedQuestion(subject:string,who:string,lens:string,bn:boolean) {
  const focus=who.trim();
  if(!focus||!subject.trim())return '';
  const template:Record<string,Pair>={
    'Explore experiences': ['How do '+focus+' describe their experience of '+subject+'?',subject+' নিয়ে '+focus+' কী অভিজ্ঞতার কথা বলেন?'],
    'Compare outcomes':['How does '+subject+' differ across '+focus+'?',focus+' তুলনা করলে '+subject+' নিয়ে কী পার্থক্য দেখা যায়?'],
    'Interpret texts':['How is '+subject+' portrayed in '+focus+'?',focus+' কীভাবে '+subject+' তুলে ধরে?'],
    'Review published work':['What do studies of '+focus+' report about '+subject+'?',focus+' নিয়ে গবেষণায় '+subject+' সম্পর্কে কী জানা যায়?'],
    'Evaluate tools':['How do '+focus+' compare on the same test for '+subject+'?',subject+' যাচাইয়ে একই পরীক্ষায় '+focus+' কেমন ফল দেয়?'],
    'Use in coursework':['How do '+focus+' use '+subject+' for coursework?',focus+' কোর্সের কাজে '+subject+' কীভাবে ব্যবহার করেন?'],
  };
  return Object.hasOwn(template,lens)?template[lens][bn?1:0]:'';
}
