import type {Stage} from '@/lib/model';
import type {Field} from '@/lib/mission';

export type Pair = readonly [string,string];
type Lesson={title:Pair,concept:Pair,example:Pair};
export const lessons:Record<Stage,Lesson>={
  profile:{
    title:['Choose what to study','কী নিয়ে গবেষণা করবেন?'],
    concept:['A lookup finds a known fact. Research starts with a question you can investigate using evidence.','তথ্য খুঁজলে জানা উত্তর পাওয়া যায়। গবেষণায় কোনো প্রশ্নের উত্তর প্রমাণ দিয়ে যাচাই করেন।'],
    example:['What is an app? → Why do some students stop using a learning app?','অ্যাপ কী? → কিছু শিক্ষার্থী কেন পড়ার অ্যাপ ব্যবহার করা ছেড়ে দেন?']},
  topic:{
    title:['Find a topic you can manage','সাধ্যের মধ্যে বিষয় বাছুন'],
    concept:['Start broad. Narrow your topic to a place, a group or a small set of materials you can reach.','একটি বড় বিষয় থেকে শুরু করুন। তারপর নাগালের মধ্যে থাকা একটি জায়গা, দল বা কিছু উপকরণ বেছে নিন।'],
    example:['Transport → Bus delays → Morning classes at one campus','যাতায়াত → বাসের দেরি → একটি ক্যাম্পাসের সকালের ক্লাস']},
  question:{
    title:['Make your research question','গবেষণার প্রশ্ন তৈরি করুন'],
    concept:['Name the subject, who or what you will study and what you want to know. Decide what evidence could answer it.','বিষয়, কাদের বা কী নিয়ে কাজ করবেন আর কী জানতে চান তা বলুন। ভাবুন কী প্রমাণ দিয়ে উত্তর দেওয়া যাবে।'],
    example:['How do university students use AI tools for coursework?','বিশ্ববিদ্যালয়ের শিক্ষার্থীরা কোর্সের কাজে কীভাবে এআই ব্যবহার করেন?']},
  discover:{
    title:['Find papers','গবেষণাপত্র খুঁজুন'],
    concept:['Let’s find out what researchers have already studied. Start with two key ideas from your question.','আগে কী নিয়ে গবেষণা হয়েছে দেখুন। আপনার প্রশ্নের দুটো মূল ধারণা দিয়ে শুরু করুন।'],
    example:['Bus delays + class attendance → Try “public transport student attendance”.','বাসের দেরি + ক্লাসে উপস্থিতি → “public transport student attendance” লিখে খুঁজুন।']},
  screen:{
    title:['Choose which papers to keep','কোন গবেষণাপত্র রাখবেন?'],
    concept:['Read the title and abstract. Check the question, method and limitations. Decide how well this paper fits your question.','শিরোনাম ও সারাংশ পড়ুন। প্রশ্ন, পদ্ধতি ও সীমাবদ্ধতা দেখুন। আপনার কাজের সঙ্গে কতটা মেলে ভাবুন।'],
    example:['“I’m studying commuters. This study only includes students living on campus.”','“আমার বিষয় যাতায়াত। এই গবেষণায় শুধু ক্যাম্পাসে থাকা শিক্ষার্থীদের নেওয়া হয়েছে।”']},
  extract:{
    title:['Compare what the papers found','গবেষণার ফল মিলিয়ে দেখুন'],
    concept:['Write what the authors found and where you saw it. Keep your interpretation separate. Look for unanswered questions across sources.','লেখকেরা কী পেলেন আর কোথায় পড়লেন তা লিখুন। নিজের ব্যাখ্যা আলাদা রাখুন। মিলিয়ে দেখুন কোন প্রশ্নের উত্তর এখনও মেলেনি।'],
    example:['A survey of commuters records longer trips. Interviews with residents describe stress. The groups and methods differ.','যাতায়াতকারী শিক্ষার্থীদের জরিপে বেশি সময় লাগার কথা এসেছে। আবাসিক শিক্ষার্থীরা সাক্ষাৎকারে চাপের কথা বলেছেন। দল ও পদ্ধতি আলাদা।']},
  methods:{
    title:['Choose how to study your question','কীভাবে উত্তর খুঁজবেন?'],
    concept:['Choose a way to gather evidence. Check its limits and the permissions you need before you start.','প্রমাণ সংগ্রহের উপায় বেছে নিন। শুরুর আগেই সীমাবদ্ধতা ও কী অনুমতি লাগবে তা যাচাই করুন।'],
    example:['Interviews can explain experiences. A survey can estimate how common an experience is in a well-chosen sample.','সাক্ষাৎকারে অভিজ্ঞতা বোঝা যায়। ঠিকভাবে নমুনা বাছলে জরিপে কোনো অভিজ্ঞতা কতটা সাধারণ তার ধারণা পাওয়া যায়।']},
  data:{
    title:['Work with your data','তথ্য নিয়ে কাজ করুন'],
    concept:['Plan storage first. Collect only permitted data, organize a copy and record what you actually did.','আগে সংরক্ষণের পরিকল্পনা করুন। শুধু অনুমতি পাওয়া তথ্য নিন। কপি গুছিয়ে আসলে কী করলেন তা লিখুন।'],
    example:['Survey → Compare counts. Interviews → Group common themes. A plan and an analysis record are different.','জরিপ → সংখ্যা তুলনা। সাক্ষাৎকার → একই ধরনের বক্তব্য একসঙ্গে রাখা। পরিকল্পনা আর করা কাজের বিবরণ আলাদা।']},
  writing:{
    title:['Write with evidence','প্রমাণ দিয়ে লিখুন'],
    concept:['Introduce the question. Describe your method and results. Explain what they mean and where your evidence falls short.','প্রশ্নটি দিয়ে শুরু করুন। পদ্ধতি ও ফল লিখুন। ফলের অর্থ ও প্রমাণের সীমা বুঝিয়ে বলুন।'],
    example:['Claim → Evidence → Citation. Credit other authors even when you use your own words.','বক্তব্য → প্রমাণ → উৎস। নিজের ভাষায় লিখলেও অন্যের ধারণার উৎস জানান।']},
  publication:{
    title:['Where could you publish?','কোথায় প্রকাশ করতে পারেন?'],
    concept:['Check scope and peer review on the official site. Verify indexing, open access and fees. A subject quartile is a journal ranking. It cannot guarantee acceptance.','প্রকাশকের সাইটে বিষয় ও বিশেষজ্ঞ পর্যালোচনার নিয়ম দেখুন। সূচিভুক্তি, উন্মুক্ত পাঠ ও ফি যাচাই করুন। কোয়ার্টাইল বিষয়ভিত্তিক জার্নালের অবস্থান। প্রকাশের নিশ্চয়তা দেয় না।'],
    example:['A journal releases articles over time. A conference brings people together to present work on set dates.','জার্নাল বিভিন্ন সময়ে প্রবন্ধ প্রকাশ করে। সম্মেলনে নির্দিষ্ট দিনে গবেষকেরা কাজ তুলে ধরেন।']},
};
export const fieldLabels:Record<Field,Pair>={
  discipline:['Which field interests you?','কোন বিষয়ে আপনার আগ্রহ?'],
  goal:['What are you curious about?','কী জানতে ইচ্ছে করে?'],
  experience:['Have you done research before?','আগে গবেষণা করেছেন কি?'],
  topic:['What smaller topic will you explore?','বিষয়টা আরও ছোট করলে কী হয়?'],
  setting:['Where or in which materials? (optional)','কোথায় বা কোন উপকরণে? (ঐচ্ছিক)'],
  topicRationale:['Why is this possible with your time and access to evidence?','আপনার সময় ও তথ্যের সুযোগ দিয়ে কাজটি কেন সম্ভব?'],
  who:['Who or what will you study?','কাদের বা কী নিয়ে কাজ করবেন?'],
  lens:['What would you like to find out?','কী জানতে চান?'],
  question:['Edit your question','আপনার প্রশ্নটি সাজান'],
  objectives:['What will you do to answer it?','উত্তর পেতে কী করবেন?'],
  reason:['Why did you choose this?','এটি কেন বাছলেন?'],
  decision:['Does this paper fit your question?','এই গবেষণাপত্রটি কি আপনার প্রশ্নের সঙ্গে মেলে?'],
  finding:['What did the authors find?','লেখকেরা কী পেলেন?'],
  locator:['Where can you check this? Give a page, section or table.','কোথায় যাচাই করা যাবে? পৃষ্ঠা, অংশ বা সারণি দিন।'],
  design:['How will you gather evidence?','প্রমাণ কীভাবে সংগ্রহ করবেন?'],
  ethics:['What permissions and protections will you need?','কী অনুমতি ও সুরক্ষা লাগবে?'],
  analysis:['How will you make sense of the evidence?','প্রমাণ কীভাবে বিশ্লেষণ করবেন?'],
  dataPlan:['How will you organize and protect your data?','তথ্য কীভাবে সাজাবেন ও নিরাপদ রাখবেন?'],
  analysisRecord:['What analysis have you actually done?','কী বিশ্লেষণ ইতিমধ্যে করেছেন?'],
};

export const practices={
  extract:{
    prompt:['Which statement reports a finding?','কোনটি পাওয়া ফল?'],
    choices:[['Residents described stress','আবাসিক শিক্ষার্থীরা চাপের কথা বলেছেন'],['Bus delays caused stress','বাসের দেরির জন্য চাপ হয়েছে']],
    answer:0,
    feedback:['The interviews support the first statement. Two different groups cannot establish that delays caused stress.','সাক্ষাৎকার প্রথম বক্তব্যটি সমর্থন করে। ভিন্ন দুই দলের তথ্য থেকে দেরির জন্য চাপ হয়েছে বলা যায় না।']},
  writing:{
    prompt:['A paper reports a link between sleep and attention. Which wording fits?','একটি গবেষণায় ঘুম ও মনোযোগের সম্পর্ক পাওয়া গেছে। কীভাবে লিখবেন?'],
    choices:[['Sleep always improves attention','ঘুম সবসময় মনোযোগ বাড়ায়'],['Sleep and attention were linked in this sample','এই নমুনায় ঘুম ও মনোযোগের সম্পর্ক দেখা গেছে']],
    answer:1,
    feedback:['Use the second wording and cite the paper. A link alone cannot prove cause.','দ্বিতীয়ভাবে লিখে উৎস জানান। শুধু সম্পর্ক থেকে কারণ প্রমাণ হয় না।']},
  publication:{
    prompt:['A journal promises acceptance for a fee. What would you do?','একটি জার্নাল টাকার বিনিময়ে প্রকাশের নিশ্চয়তা দিচ্ছে। কী করবেন?'],
    choices:[['Check the review process first','আগে পর্যালোচনার নিয়ম যাচাই করব'],['Pay to secure a place','জায়গা পেতে টাকা দেব']],
    answer:0,
    feedback:['A publication fee can be legitimate. Guaranteed acceptance is a warning sign.','প্রকাশের ফি বৈধ হতে পারে। কিন্তু প্রকাশের নিশ্চয়তা বিপদের সংকেত।']},
} as const;

export function exampleTopic(area:string):Pair{
  if(/comput|engineering|software|technology|কম্পিউটার|প্রকৌশল/i.test(area))return ['Performance of Bangla search tools','বাংলা সার্চের কার্যকারিতা'];
  if(/health|medic|স্বাস্থ্য/i.test(area))return ['Access to health information','স্বাস্থ্যতথ্য পাওয়ার সুযোগ'];
  if(/law|আইন/i.test(area))return ['Online privacy laws','অনলাইনে গোপনীয়তার আইন'];
  if(/arts|humanit|literature|কলা|সাহিত্য/i.test(area))return ['Migration in Bangla novels','বাংলা উপন্যাসে অভিবাসন'];
  if(/business|management|ব্যবসা/i.test(area))return ['Mobile payments in small shops','ছোট দোকানে মোবাইল পেমেন্ট'];
  if(/environment|agri|পরিবেশ|কৃষি/i.test(area))return ['Rainfall and river levels','বৃষ্টিপাত ও নদীর পানির উচ্চতা'];
  return ['Travel time and class attendance','যাতায়াতের সময় ও ক্লাসে উপস্থিতি'];
}

// Short applications and review prompts for the advanced Guided workspace.
export const reviewBn:Record<Stage,readonly [string,string]>={
  profile:['বিষয়, অভিজ্ঞতা, লক্ষ্য ও বাস্তব সীমা লিখুন।','কী জানতে চান আর কী প্রমাণ পাবেন তা কি বলতে পারছেন?'],
  topic:['কয়েকটি বিষয় তুলনা করে একটি কেন সম্ভব লিখুন।','সময়, সুযোগ ও অনুমতির মধ্যে প্রমাণ সংগ্রহ করতে পারবেন?'],
  question:['কাদের বা কী নিয়ে কাজ করবেন, প্রশ্ন ও প্রমাণ লিখুন।','কী পেলে প্রশ্নের উত্তর মিলবে তা কি স্পষ্ট?'],
  discover:['দুটি নির্দিষ্ট শব্দগুচ্ছ দিয়ে খুঁজুন। আর কী দেখা বাকি নোট করুন।','আগের গবেষণা নিয়ে মন্তব্য করার আগে অনুসন্ধানের ইতিহাসে ব্যবহৃত শব্দ ও উৎস দেখুন।'],
  screen:['বাছাইয়ের নিয়ম লিখে একটি সিদ্ধান্তের ধাপ ও কারণ রাখুন।','একই নিয়ম অন্য কেউ ব্যবহার করতে পারবেন? তথ্য অপর্যাপ্ত হলে সিদ্ধান্ত স্থগিত রাখুন।'],
  extract:['উৎসের নির্দিষ্ট জায়গাসহ একটি ফল লিখে অন্য গবেষণার সঙ্গে তুলনা করুন।','প্রমাণ থেকে কী বলা যায়? কোন তথ্য অনুপস্থিত?'],
  methods:['কেন এই পদ্ধতি, কারা অংশ নেবেন ও কী অনুমতি লাগবে লিখুন।','সংগ্রহের আগে প্রয়োজনীয় অনুমতি পেয়েছেন? পদ্ধতিটি কি প্রশ্নের সঙ্গে মেলে?'],
  data:['কোথায় রাখবেন, কারা দেখবেন ও কীভাবে বিশ্লেষণ করবেন লিখুন।','কোন কাজ শেষ আর কোনটি পরিকল্পনা তা আলাদা করে বোঝা যায়? গোপন তথ্য সুরক্ষিত আছে?'],
  writing:['একটি দাবি লিখে তার প্রমাণের সূত্র যোগ করুন।','দাবি ও ব্যাখ্যা কি আলাদা? সীমাবদ্ধতা ও প্রয়োজনীয় ঘোষণা আছে?'],
  publication:['বিষয়ের মিল, সূচিভুক্তি, ফি, উৎস, যাচাইয়ের তারিখ ও অজানা তথ্য লিখুন।','যা যাচাই হয়নি তা অজানা রাখুন। শিক্ষক বা গ্রন্থাগারিকের সঙ্গে উৎস মিলিয়ে দেখুন।'],
};
