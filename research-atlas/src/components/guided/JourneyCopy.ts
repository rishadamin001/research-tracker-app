import type { IdeaDraft } from '@/lib/idea-lab';
import { answer, interest } from '@/lib/atlas-journey';

// This catalog applies only to authored UI and known choices. Never translate free-form
// answers, paper metadata, stored drafts or queries through a general string lookup.
export const journeyBangla = {
  'Atlas Journey':'অ্যাটলাস যাত্রা',
  'Choose an area':'পড়ার ক্ষেত্র বেছে নিন', 'Suggested topics':'কয়েকটি সম্ভাব্য বিষয়',
  'Something else…':'অন্য কিছু…', 'Your own topic':'আপনার নিজের বিষয়',
  'Use this topic':'এই বিষয়টি নিন', 'Change topic':'বিষয় বদলান', 'Open My Research':'আমার গবেষণা খুলুন',
  'In this draft':'এই খসড়ায়', 'Save to draft':'খসড়ায় রাখুন', 'Remove from draft':'খসড়া থেকে সরান',
  'Save':'রাখুন', 'Saved':'রাখা হয়েছে', 'Selected':'বেছে নেওয়া হয়েছে', 'Open paper':'গবেষণাপত্র খুলুন',
  'Free to read':'বিনামূল্যে পড়া যায়', 'Details':'বিস্তারিত', 'Enter search words':'কী লিখে খুঁজবেন জানান',
  'The first paper will be added to this draft for you to check.':'প্রথম গবেষণাপত্রটি আপনার যাচাইয়ের জন্য এই খসড়ায় যোগ হবে।',
  'First paper added. You can change it.':'প্রথম গবেষণাপত্র যোগ হয়েছে। চাইলে বদলাতে পারেন।',
  'This draft has 30 papers. Remove one to add another.':'এই খসড়ায় ৩০টি গবেষণাপত্র আছে। আরেকটি রাখতে একটি সরান।',
  'Search failed. Try again or change the source.':'খোঁজা যায়নি। আবার চেষ্টা করুন বা উৎস বদলান।',
  'Retracted paper. Check before using it.':'প্রত্যাহার করা গবেষণাপত্র। ব্যবহারের আগে যাচাই করুন।',
  'Show more papers':'আরও গবেষণাপত্র দেখুন',
  'Interest':'আগ্রহ', 'Purpose':'উদ্দেশ্য', 'Literature':'গবেষণাপত্র', 'Direction':'দিক', 'Plan':'পরিকল্পনা',
  'Discipline':'পড়ার বিষয়', 'Topic':'গবেষণার বিষয়', 'Setting':'প্রেক্ষাপট', 'Resources':'সুযোগ ও উপকরণ',
  'Previous decision':'আগের প্রশ্ন', 'Decision help':'এই প্রশ্নের সাহায্য', 'Research canvas':'আমার সিদ্ধান্তগুলো',
  'Journey options':'যাত্রার বিকল্প', 'Exit journey':'বেরিয়ে যান', 'Save and exit':'সংরক্ষণ করে বের হন',
  'Exit immersive mode':'সাধারণ পর্দায় ফিরুন', 'Immersive mode':'শুধু যাত্রা দেখুন',
  'Start a fresh draft':'নতুন খসড়া শুরু করুন', 'Return to My Research':'আমার গবেষণায় ফিরুন',
  'Journey stages':'যাত্রার ধাপগুলো', 'Open decision':'এখনও ঠিক করিনি', 'Edit':'বদলান',
  'Draft question':'খসড়া প্রশ্ন', 'Choose any that fit':'যেগুলো প্রযোজ্য সেগুলো বেছে নিন', 'Choose one':'একটি বেছে নিন',
  'Your own answer':'নিজের উত্তর লিখুন', 'Use answer':'উত্তরটি রাখুন', 'Hide example':'উদাহরণ লুকান', 'See an example':'উদাহরণ দেখুন',
  'Working title':'আপাতত যে শিরোনাম রাখবেন', 'Draft research question':'গবেষণার খসড়া প্রশ্ন', 'Question directions':'প্রশ্নের কিছু নমুনা',
  'Treat these as starting points. Check the literature and feasibility before settling on a question or method.':'শুরু করতে এই নমুনাগুলো ব্যবহার করতে পারেন। চূড়ান্ত করার আগে আগের গবেষণা পড়ুন ও কাজটি করা সম্ভব কি না দেখুন।',
  'Suggested project roadmap':'গবেষণার সম্ভাব্য ধাপ', 'Read the evidence':'আগের কাজ পড়ুন',
  'Review saved papers and compare what they studied.':'রাখা গবেষণাপত্রগুলো পড়ে দেখুন কোনটিতে কী নিয়ে কাজ হয়েছে।',
  'Search for a few relevant studies and record your terms.':'কিছু প্রাসঙ্গিক গবেষণাপত্র খুঁজুন। কী লিখে খুঁজলেন তা রাখুন।',
  'Explore papers':'গবেষণাপত্র খুঁজুন', 'Check feasibility':'কাজটি করা সম্ভব কি না দেখুন', 'Review open decisions':'বাকি সিদ্ধান্ত দেখুন',
  'Review resources':'সুযোগ ও উপকরণ দেখুন', 'Document your approach':'কীভাবে কাজ করবেন লিখুন',
  'Check permissions, available data and practical constraints. Revise the draft as you learn.':'অনুমতি, তথ্য ও সীমাবদ্ধতা যাচাই করুন। নতুন কিছু জানলে খসড়া বদলান।',
  'Back':'পেছনে', 'Review project transfer':'প্রকল্পে কী যোগ করবেন দেখুন', 'Continue to research direction':'গবেষণার দিক ঠিক করুন',
  'Continue for now':'আপাতত এগিয়ে যান', 'Skip for now':'এখন বাদ দিন', 'Continue':'এগিয়ে যান',
  'This browser could not save the draft. Keep this page open or transfer it to a project before leaving.':'ব্রাউজারে খসড়াটি রাখা যায়নি। পৃষ্ঠাটি খোলা রাখুন বা বের হওয়ার আগে খসড়া প্রকল্পে যোগ করুন।',
  'Transfer your research plan':'পরিকল্পনা প্রকল্পে যোগ করুন',
  'Choose a destination for your draft and saved references. Existing research fields and records keep their current values.':'খসড়া ও সূত্র কোন প্রকল্পে রাখবেন বেছে নিন। আগের তথ্য অক্ষুণ্ণ থাকবে।',
  'Destination':'প্রকল্প বেছে নিন', 'Create a new project':'নতুন প্রকল্প তৈরি করুন', 'Keep editing':'লেখা চালিয়ে যান',
  'Add to selected project':'বেছে নেওয়া প্রকল্পে যোগ করুন', 'Create project':'প্রকল্প তৈরি করুন',
  'Start a fresh draft?':'নতুন খসড়া শুরু করবেন?', 'Keep this draft':'এই খসড়াই রাখুন', 'Start fresh':'নতুন করে শুরু করুন',
  'This clears the current journey draft. Projects you already created stay in your workspace.':'এতে এই যাত্রার খসড়া মুছে যাবে। আগের প্রকল্পগুলো থাকবে।',
  'Resolve the open workspace or storage issue before transferring. Your draft remains in Atlas Journey.':'আগে সংরক্ষণ বা প্রকল্পের সমস্যাটি সমাধান করুন। খসড়াটি অ্যাটলাস যাত্রায় আছে।',
  'This project is no longer available. Choose another destination.':'এই প্রকল্পটি পাওয়া যায়নি। অন্য প্রকল্প বেছে নিন।',
  'Free a project slot or choose an existing project.':'কোনো প্রকল্পের ব্যাকআপ রেখে সেটি সরান, অথবা আগের কোনো প্রকল্প বেছে নিন।',
  'What are you curious about?':'কোন বিষয়ে আপনার আগ্রহ আছে?',
  'Choose the areas you’d like to explore.':'এক বা একাধিক বিষয় বেছে নিতে পারেন।',
  'Interdisciplinary research':'একাধিক বিষয় নিয়ে গবেষণা', 'Connect ideas from different fields.':'বিভিন্ন বিষয়ের ধারণা একসঙ্গে ব্যবহার করুন।',
  'I’m not sure yet':'এখনও ঠিক করিনি', 'Start with a broad view.':'আগে নানা দিক দেখুন।',
  'What would you like to look at more closely?':'কোন বিষয়টি আরেকটু জানতে চান?',
  'Pick a starting topic or use your own words.':'একটি বিষয় বেছে নিন বা নিজে লিখুন।',
  'What would you like to discover or accomplish?':'আপনার গবেষণার লক্ষ্য কী?',
  'Choose what you want to get out of this project.':'এই কাজ থেকে কী জানতে বা করতে চান, বেছে নিন।',
  'Find your first research papers':'প্রথম গবেষণাপত্রগুলো খুঁজুন',
  'Research papers help you discover what other researchers have already studied.':'গবেষণাপত্র পড়লে জানবেন অন্যরা ইতিমধ্যে কী নিয়ে কাজ করেছেন।',
  'Shape your research plan':'গবেষণার পরিকল্পনা সাজান', 'Edit what you’d like to take into your workspace.':'প্রকল্পে রাখার আগে প্রয়োজনমতো বদলে নিন।',
  'Understand a problem':'একটি সমস্যা বুঝতে চাই',
  'Describe what is happening. For example, map barriers to course access.':'কী ঘটছে দেখুন। যেমন, কোর্সে ভর্তি হতে কী বাধা আসে।',
  'Explore experiences':'মানুষের অভিজ্ঞতা জানতে চাই',
  'Hear how people describe an experience, such as a first semester.':'অন্যের মুখে অভিজ্ঞতার কথা শুনুন। যেমন, প্রথম সেমিস্টার কেমন কেটেছে।',
  'Identify related factors':'বিষয়গুলোর সম্পর্ক খুঁজতে চাই',
  'Explore what moves together, such as commute time and attendance.':'দুটি বিষয় একসঙ্গে বদলায় কি না দেখুন। যেমন, যাতায়াতের সময় আর ক্লাসে উপস্থিতি।',
  'Compare alternatives':'বিকল্পগুলোর তুলনা করতে চাই',
  'Compare options, such as two ways to deliver feedback.':'যেমন, শিক্ষার্থীদের মতামত জানানোর দুটি পদ্ধতির তুলনা করুন।',
  'Build a solution':'সমাধান তৈরি করতে চাই',
  'Develop something people could try, such as an accessible prototype.':'এমন একটি নমুনা তৈরি করুন যা সবাই ব্যবহার করে দেখতে পারেন।',
  'Evaluate a system':'একটি ব্যবস্থা যাচাই করতে চাই',
  'Decide how to assess a tool or programme already in use.':'চালু কোনো সরঞ্জাম বা কর্মসূচি কতটা কাজে দেয় তা যাচাই করুন।',
  'Review existing research':'আগের গবেষণা পর্যালোচনা করতে চাই',
  'Bring together what papers say about a defined problem.':'একটি সমস্যার বিষয়ে বিভিন্ন গবেষণার ফল একসঙ্গে দেখুন।',
  'Investigate an open question':'যার উত্তর মেলেনি তা খুঁজতে চাই',
  'Examine an uncertainty you found in earlier research.':'আগের গবেষণা পড়ে যে প্রশ্নের স্পষ্ট উত্তর পাননি, তা নিয়ে কাজ করুন।',
  'Still exploring':'আরেকটু দেখতে চাই', 'Keep several directions open while you read.':'পড়তে পড়তে কয়েকটি সম্ভাবনা নিয়ে ভাবুন।',
  'Whose experience could you explore?':'কাদের অভিজ্ঞতা জানতে চান?', 'Pick a group you could learn from.':'যাদের কাছ থেকে জানতে পারবেন এমন একটি দল বেছে নিন।',
  'Students':'শিক্ষার্থী', 'Workers':'কর্মজীবী মানুষ', 'Community members':'এলাকার মানুষ',
  'First-year commuters at one campus.':'একটি বিশ্ববিদ্যালয়ের প্রথম বর্ষের যেসব শিক্ষার্থী বাইরে থেকে যাতায়াত করেন।',
  'How might you hear from them?':'তাদের অভিজ্ঞতা কীভাবে জানবেন?',
  'Interviews can surface reported experiences. Observation can complement them where access and consent allow.':'সাক্ষাৎকারে অভিজ্ঞতার কথা শোনা যায়। অনুমতি ও সম্মতি পেলে পাশাপাশি পর্যবেক্ষণও করতে পারেন।',
  'Interviews':'সাক্ষাৎকার', 'Observation':'পর্যবেক্ষণ', 'Existing accounts':'আগে লেখা বা বলা অভিজ্ঞতা',
  'Check recruitment, consent and ethics approval before contacting participants.':'যোগাযোগের আগে অংশগ্রহণকারী বাছাইয়ের নিয়ম, সম্মতি ও নৈতিক অনুমোদন যাচাই করুন।',
  'What would you compare or measure?':'কী তুলনা করবেন বা মাপবেন?',
  'Choose a group, outcome, or unit you can define consistently.':'এমন দল, ফল বা একক বাছুন যা প্রতিবার একইভাবে চিহ্নিত করতে পারবেন।',
  'Two groups':'দুটি দল', 'Change over time':'সময়ের সঙ্গে পরিবর্তন', 'Two measurable factors':'মাপা যায় এমন দুটি বিষয়',
  'Compare waiting times across two settings, and record other factors that could affect them.':'দুই জায়গায় অপেক্ষার সময় তুলনা করুন। আর কী কী কারণে সময় বদলাতে পারে লিখুন।',
  'What data could you use?':'কোন তথ্য ব্যবহার করতে পারেন?',
  'Define what will be compared, how you will measure it and which other factors might explain a difference.':'কী তুলনা করবেন, কীভাবে মাপবেন এবং আর কী কারণে পার্থক্য হতে পারে ভেবে দেখুন।',
  'Existing dataset':'আগে সংগ্রহ করা তথ্য', 'Matched comparisons':'মিল আছে এমন দলের তুলনা', 'New measurements':'নতুন করে মাপা তথ্য',
  'Check the same measures are available for every group. A relationship alone cannot establish a cause.':'সব দলের জন্য একই মাপ আছে কি না দেখুন। শুধু সম্পর্ক দেখে কারণ নিশ্চিত করা যায় না।',
  'Who would use the solution?':'সমাধানটি কারা ব্যবহার করবেন?', 'Start with a group and one problem they face.':'একটি দল এবং তাদের একটি সমস্যা নিয়ে শুরু করুন।',
  'Learners':'যারা শিখছেন', 'Staff or practitioners':'কর্মী বা পেশাজীবী', 'Members of the public':'সাধারণ মানুষ',
  'A less time-consuming way for librarians to check returned books.':'কম সময়ে ফেরত আসা বই পরীক্ষা করার উপায়।',
  'How could you tell if it helps?':'এটি কাজে দিচ্ছে কীভাবে বুঝবেন?',
  'Choose a clear baseline and practical success criteria before evaluating a tool.':'আগে ঠিক করুন কিসের সঙ্গে তুলনা করবেন এবং কোন ফলকে সফলতা বলবেন।',
  'Prototype testing':'প্রাথমিক নমুনা পরীক্ষা', 'Benchmark comparison':'নির্দিষ্ট মানের সঙ্গে তুলনা', 'User feedback':'ব্যবহারকারীর মতামত',
  'Compare the new workflow with the existing one using time, error rate, or ease-of-use measures.':'পুরনো ও নতুন পদ্ধতির সময়, ভুলের হার বা ব্যবহার কতটা সহজ তা তুলনা করুন।',
  'Which studies would count?':'কোন গবেষণাগুলো রাখবেন?',
  'Think about subject, dates, publication types and which databases you can access.':'বিষয়, সময়, প্রকাশনার ধরন আর কোথা থেকে গবেষণাপত্র পাবেন তা ভাবুন।',
  'Recent peer-reviewed studies':'বিশেষজ্ঞদের পর্যালোচিত সাম্প্রতিক গবেষণা', 'Research from a defined setting':'নির্দিষ্ট প্রেক্ষাপটের গবেষণা',
  'Studies using comparable methods':'একই ধরনের পদ্ধতিতে করা গবেষণা',
  'Peer-reviewed articles from 2020 onward covering one population.':'নির্দিষ্ট জনগোষ্ঠী নিয়ে ২০২০ সাল থেকে প্রকাশিত বিশেষজ্ঞদের পর্যালোচিত প্রবন্ধ।',
  'How will you bring papers together?':'গবেষণাগুলো কীভাবে একসঙ্গে দেখবেন?',
  'Define which sources count and record the databases, dates and inclusion rules you use.':'কোন সূত্র গ্রহণ করবেন ঠিক করুন। কোথায়, কবে ও কোন নিয়মে খুঁজেছেন লিখুন।',
  'Map the literature':'কী কী গবেষণা হয়েছে দেখব', 'Focused review':'একটি প্রশ্ন ধরে পর্যালোচনা করব', 'Compare review protocols':'পর্যালোচনার নিয়ম তুলনা করব',
  'Start with a mapping review if you need to see what kinds of evidence exist.':'কী ধরনের প্রমাণ পাওয়া যায় বুঝতে প্রথমে গবেষণাগুলো বিষয় অনুযায়ী সাজান।',
  'Which direction would you like to keep open?':'কোন দিকটি দেখতে চান?', 'Explore possibilities while you get familiar with your topic.':'বিষয়টি জানার পাশাপাশি সম্ভাবনাগুলো দেখুন।',
  'Describe what happens':'কী ঘটছে বর্ণনা করব', 'Compare ideas in the literature':'আগের গবেষণার ধারণা তুলনা করব', 'Look at a specific setting':'নির্দিষ্ট প্রেক্ষাপট দেখব',
  'Save a broad question and refine it after reading abstracts and methods.':'প্রথমে সাধারণ একটি প্রশ্ন রাখুন। গবেষণার সারাংশ আর পদ্ধতি পড়ে প্রশ্নটি আরও নির্দিষ্ট করুন।',
  'Where would your research take place?':'কোথায় বা কোন প্রেক্ষাপটে কাজ করবেন?',
  'A place, time period, or source collection can make your idea easier to investigate.':'জায়গা, সময় বা সূত্র নির্দিষ্ট হলে কাজটি করা সহজ হতে পারে।',
  'One institution':'একটি প্রতিষ্ঠান', 'A local community':'একটি এলাকার মানুষ', 'Published records':'প্রকাশিত নথি',
  'What can you work with?':'কী কী ব্যবহার করতে পারবেন?', 'Choose resources you could realistically access.':'যা সত্যিই পাওয়ার সুযোগ আছে তা বেছে নিন।',
  'Library databases':'লাইব্রেরির তথ্যভান্ডার', 'Public data':'সবার জন্য উন্মুক্ত তথ্য', 'Supervisor support':'তত্ত্বাবধায়কের সহায়তা', 'Access to a study setting':'গবেষণার জায়গায় যাওয়ার সুযোগ',
  'Check permissions, time, skills and ethics before committing to an approach.':'পদ্ধতি ঠিক করার আগে অনুমতি, সময়, দক্ষতা ও নৈতিকতার বিষয়গুলো দেখুন।',
  'Read the saved literature before choosing an approach.':'পদ্ধতি ঠিক করার আগে রাখা গবেষণাপত্রগুলো পড়ুন।',
  'Business & management':'ব্যবসা ও ব্যবস্থাপনা', 'Information systems':'তথ্যব্যবস্থা', 'Entrepreneurship':'উদ্যোক্তা ও উদ্যোগ',
  'Finance & inclusion':'অর্থায়ন ও আর্থিক অন্তর্ভুক্তি', 'Marketing':'বিপণন', 'Supply chains':'সরবরাহব্যবস্থা',
  'Computing & engineering':'কম্পিউটার ও প্রকৌশল', 'Human–computer interaction':'মানুষ ও কম্পিউটারের মিথস্ক্রিয়া', 'Machine learning':'মেশিন লার্নিং',
  'Cybersecurity':'সাইবার নিরাপত্তা', 'Energy systems':'জ্বালানিব্যবস্থা', 'Software engineering':'সফটওয়্যার প্রকৌশল',
  'Environment & life sciences':'পরিবেশ ও জীববিজ্ঞান', 'Climate adaptation':'জলবায়ুর সঙ্গে অভিযোজন', 'Water quality':'পানির গুণমান',
  'Biodiversity':'জীববৈচিত্র্য', 'Microbiology':'অণুজীববিজ্ঞান', 'Bioinformatics':'বায়োইনফরমেটিকস',
  'Social sciences & humanities':'সমাজবিজ্ঞান ও মানবিক', 'Migration':'অভিবাসন', 'Media & communication':'গণমাধ্যম ও যোগাযোগ',
  'Language & literature':'ভাষা ও সাহিত্য', 'Education':'শিক্ষা', 'Gender & society':'লিঙ্গ ও সমাজ',
  'Law & governance':'আইন ও শাসনব্যবস্থা', 'Environmental law':'পরিবেশ আইন', 'Digital rights':'ডিজিটাল অধিকার', 'Labor law':'শ্রম আইন',
  'Public policy':'জননীতি', 'Comparative law':'তুলনামূলক আইন',
  'Health & pharmacy':'স্বাস্থ্য ও ওষুধবিজ্ঞান', 'Public health':'জনস্বাস্থ্য', 'Health systems':'স্বাস্থ্যব্যবস্থা',
  'Pharmacovigilance':'ওষুধের বিরূপ প্রতিক্রিয়া পর্যবেক্ষণ', 'Nutrition':'পুষ্টি', 'Health communication':'স্বাস্থ্যবিষয়ক যোগাযোগ',
  'Student wellbeing':'শিক্ষার্থীদের ভালো থাকা', 'Technology use':'প্রযুক্তির ব্যবহার', 'Environmental change':'পরিবেশের পরিবর্তন', 'Public services':'জনসেবা',
  'Consumer behavior':'ক্রেতার আচরণ', 'Financial technology':'আর্থিক প্রযুক্তি', 'Employee motivation':'কর্মীদের প্রেরণা',
  'AI in education':'শিক্ষায় কৃত্রিম বুদ্ধিমত্তা', 'Accessible interfaces':'সবার ব্যবহারযোগ্য ইন্টারফেস', 'Software maintenance':'সফটওয়্যার রক্ষণাবেক্ষণ',
  'Urban biodiversity':'শহরের জীববৈচিত্র্য', 'Sustainable agriculture':'টেকসই কৃষি', 'Air quality':'বাতাসের গুণমান',
  'Community participation':'স্থানীয় মানুষের অংশগ্রহণ', 'Online communities':'অনলাইন গোষ্ঠী',
  'Data protection':'তথ্য সুরক্ষা', 'Access to justice':'বিচার পাওয়ার সুযোগ', 'Public procurement':'সরকারি কেনাকাটা',
  'Medication safety':'ওষুধের নিরাপদ ব্যবহার', 'Access to care':'চিকিৎসা পাওয়ার সুযোগ', 'Health literacy':'স্বাস্থ্যবিষয়ক তথ্য বোঝার দক্ষতা',
  'Student motivation':'শিক্ষার্থীর প্রেরণা', 'Learning technologies':'শেখার প্রযুক্তি', 'Teaching methods':'শেখানোর পদ্ধতি',
  'Academic habits':'পড়াশোনার অভ্যাস', 'Educational accessibility':'সবার শিক্ষার সুযোগ', 'Assessment feedback':'মূল্যায়নের পর মতামত',
  'Inclusive teaching':'সবাইকে নিয়ে শেখানো', 'Peer learning':'সহপাঠীদের কাছ থেকে শেখা',
  'Recent research papers':'সাম্প্রতিক গবেষণাপত্র', 'Published reviews':'প্রকাশিত পর্যালোচনা', 'Reports and working papers':'প্রতিবেদন ও প্রাথমিক গবেষণাপত্র',
  'Practitioners':'পেশাজীবী', 'Published first-person accounts':'নিজের অভিজ্ঞতা নিয়ে প্রকাশিত লেখা', 'Existing tools':'চলতি সরঞ্জাম',
  'Public datasets':'উন্মুক্ত তথ্যসমষ্টি', 'Published case studies':'প্রকাশিত কেস স্টাডি', 'Published policies':'প্রকাশিত নীতিমালা',
  'Public records':'উন্মুক্ত নথি', 'A defined time period':'নির্দিষ্ট সময়কাল',
  'Understand an experience':'অভিজ্ঞতা বুঝতে চাই', 'Explore how people describe something.':'মানুষ কীভাবে নিজের অভিজ্ঞতার কথা বলেন শুনুন।',
  'Explore why it happens':'কেন ঘটে জানতে চাই', 'Look at possible explanations.':'সম্ভাব্য ব্যাখ্যাগুলো দেখুন।',
  'Compare two things':'দুটি বিষয় তুলনা করতে চাই', 'Look for differences between alternatives.':'বিকল্পগুলো কোথায় আলাদা দেখুন।',
  'Look for a relationship':'সম্পর্ক খুঁজতে চাই', 'Check what changes together.':'কী কী একসঙ্গে বদলায় দেখুন।',
  'Describe a pattern':'ধরন বর্ণনা করতে চাই', 'Find out what is happening.':'কী ঘটছে দেখুন।',
  'Improve something':'আরও ভালো করতে চাই', 'Consider what could work better.':'কীভাবে আরও ভালো হতে পারে ভাবুন।',
  'Bring together what papers say.':'গবেষণার ফলগুলো একসঙ্গে দেখুন।',
  'I’m still exploring':'এখনও ভাবছি', 'Keep the question open while you read.':'পড়তে পড়তে প্রশ্ন ঠিক করুন।',
  'Atlas Idea Lab':'অ্যাটলাস আইডিয়া ল্যাব', 'Context':'প্রেক্ষাপট', 'Review':'ফিরে দেখুন',
  'What would you like to find out?':'কী জানতে চান?', 'Would a narrower scope help?':'বিষয়টি আরও নির্দিষ্ট করবেন?',
  'Which direction feels worth exploring?':'কোন দিকটি নিয়ে কাজ করতে চান?', 'Your idea is taking shape':'আপনার ধারণা এখন আরও স্পষ্ট',
  'Step-by-step guidance':'ধাপে ধাপে সহায়তা', 'Occasional suggestions':'মাঝেমধ্যে পরামর্শ', 'Independent exploration':'নিজের মতো খোঁজা',
  'This change will replace your edited title or question with a new starting point. Continue?':'এতে আপনার সম্পাদিত শিরোনাম বা প্রশ্ন বদলে যাবে। এগিয়ে যাবেন?',
  'This idea could not be saved on this device. Leave without saving the latest changes?':'এই যন্ত্রে ধারণাটি রাখা যায়নি। শেষ পরিবর্তনগুলো না রেখেই বের হবেন?',
  'Help with this step':'এই ধাপে সহায়তা', 'Provisional question':'আপাতত যে প্রশ্ন রাখবেন',
  'Start with a subject you’d enjoy reading about. You can change it later.':'যে বিষয়ে পড়তে ভালো লাগে তা দিয়ে শুরু করুন। পরে বদলাতে পারবেন।',
  'A smaller topic gives you clearer keywords. Choose one or use a phrase you already have.':'বিষয়টি ছোট করলে কী লিখে খুঁজবেন তা বোঝা সহজ হয়। একটি বাছুন বা নিজে লিখুন।',
  'Choose what you want to learn. You can decide how to study it later.':'কী জানতে চান বেছে নিন। কীভাবে কাজ করবেন তা পরে ঠিক করতে পারবেন।',
  'Scope can be a set of sources, a time period, a system or a group you can access.':'কিছু সূত্র, একটি সময়কাল, কোনো ব্যবস্থা বা যাদের কাছে পৌঁছাতে পারবেন এমন একটি দল বেছে নিতে পারেন।',
  'Treat these questions as starting points. Check existing research, available evidence and permissions before choosing one.':'এগুলো খসড়া প্রশ্ন। চূড়ান্ত করার আগে আগের গবেষণা, প্রমাণ ও অনুমতি যাচাই করুন।',
  'Your question stays a draft. Read relevant work and check what you can realistically study before committing to a design.':'প্রশ্নটি খসড়া থাকবে। পরিকল্পনা চূড়ান্ত করার আগে আগের কাজ পড়ুন ও বাস্তবে কী করা সম্ভব দেখুন।',
  'From your workspace preferences:':'আপনার পছন্দ অনুযায়ী', 'More than one subject':'একাধিক বিষয়', 'Enter my own idea':'নিজের ধারণা লিখব',
  'Fewer topics':'কম বিষয় দেখুন', 'More topics':'আরও বিষয় দেখুন', 'Surprise me':'অন্য একটি দেখান',
  'Or enter your own topic':'অথবা নিজের বিষয় লিখুন', 'Leave the scope open':'এখনই নির্দিষ্ট করব না', 'Or add your own scope':'অথবা নিজের মতো সীমা ঠিক করুন',
  '(optional)':'(ঐচ্ছিক)', 'Choose a starting point. You can edit the wording in the next step.':'একটি শুরুর প্রশ্ন বাছুন। পরের ধাপে ভাষা বদলাতে পারবেন।',
  'Explore more ideas':'আরও ধারণা দেখুন', 'Edit title and question':'শিরোনাম ও প্রশ্ন বদলান', 'Guidance':'সহায়তা',
  'Guide me closely':'ধাপে ধাপে দেখান', 'Explore independently':'নিজের মতো দেখব', 'Explore related papers':'সম্পর্কিত গবেষণাপত্র দেখুন',
  'Open my existing Atlas Journey':'আগের অ্যাটলাস যাত্রা খুলুন', 'Continue in Atlas Journey':'অ্যাটলাস যাত্রায় এগিয়ে যান',
  'Your existing Journey draft stays intact.':'যাত্রার আগের খসড়া অক্ষুণ্ণ থাকবে।', 'Search keywords':'যা লিখে খুঁজবেন',
  'Only these keywords go to the scholarly search provider.':'গবেষণাপত্র খোঁজার সেবায় শুধু এই শব্দগুলো পাঠানো হবে।',
  'Search in Discover':'অনুসন্ধানে খুঁজুন', 'Your emerging idea':'আপনার ধারণা', 'Pick something you’d like to learn more about.':'কী নিয়ে আরও জানতে চান বেছে নিন।',
  'Idea Lab could not save the latest changes on this device.':'এই যন্ত্রে সর্বশেষ পরিবর্তন রাখা যায়নি।',
  'Start over and discard this Idea Lab draft?':'এই খসড়া মুছে নতুন করে শুরু করবেন?', 'Start over':'আবার শুরু করুন',
  'Create my research project':'আমার গবেষণা প্রকল্প তৈরি করুন',
  'Resolve the open workspace or storage issue before creating a project.':'আগে সংরক্ষণ বা প্রকল্পের সমস্যাটি সমাধান করুন।',
  'Choose a topic before creating your project.':'প্রকল্প তৈরির আগে বিষয় বেছে নিন।',
  'Back up and remove an old project before adding another.':'নতুন প্রকল্পের আগে একটি পুরনো প্রকল্পের ব্যাকআপ রেখে সেটি সরান।',
  'Some details could not be saved. Check your title and question.':'কিছু তথ্য রাখা যায়নি। শিরোনাম ও প্রশ্ন দেখুন।',
  'Could not prepare Atlas Journey on this device. Your idea is still here.':'এই যন্ত্রে অ্যাটলাস যাত্রা প্রস্তুত করা যায়নি। আপনার ধারণা এখনও এখানে আছে।',
  'Selected papers':'বেছে নেওয়া গবেষণাপত্র', 'Remove':'সরান', 'Recommended searches':'যা লিখে খুঁজতে পারেন',
  'Find recommended papers':'এই বিষয়ে গবেষণা খুঁজুন', 'Look for reviews':'পর্যালোচনা খুঁজুন', 'Explore a related angle':'অন্য দিক থেকে দেখুন',
  'Use saved papers':'রাখা গবেষণাপত্র ব্যবহার করুন', 'Search saved papers':'রাখা গবেষণাপত্র খুঁজুন',
  'Remove from plan':'পরিকল্পনা থেকে সরান', 'Add to plan':'পরিকল্পনায় যোগ করুন',
  'No matching saved papers. Try a recommended search.':'রাখা গবেষণাপত্রে মিল নেই। প্রস্তাবিত শব্দ দিয়ে খুঁজুন।',
  'Show more saved papers':'আরও রাখা গবেষণাপত্র দেখুন', 'Done':'শেষ', 'Search another topic':'অন্য বিষয়ে খুঁজুন',
  'Search terms':'যা লিখে খুঁজবেন', 'e.g. campus food waste':'যেমন, ক্যাম্পাসে খাবারের অপচয়', 'Find papers':'গবেষণাপত্র খুঁজুন',
  'Search options and full paper search':'খোঁজার বিকল্প ও বিস্তারিত অনুসন্ধান', 'Source':'উৎস', 'Sort':'ক্রম',
  'Relevance':'প্রাসঙ্গিকতা', 'Journal quartile':'জার্নালের কোয়ার্টাইল', 'Newest first':'নতুনগুলো আগে', 'Most cited':'সবচেয়ে বেশি উদ্ধৃত',
  'Quartile':'কোয়ার্টাইল', 'Any quartile':'সব কোয়ার্টাইল', 'Ranking unavailable':'অবস্থান জানা নেই',
  'Full paper search':'বিস্তারিত অনুসন্ধান', 'Looking for papers…':'গবেষণাপত্র খোঁজা হচ্ছে…',
  'None of these records match the selected quartile.':'এই কোয়ার্টাইলে কোনো গবেষণাপত্র নেই।', 'No records returned. Try shorter or different search terms.':'ফল পাওয়া যায়নি। কম বা অন্য শব্দ দিয়ে খুঁজুন।',
  'Quartiles describe a journal’s subject category and year. Check the paper’s methods separately.':'বিষয় ও বছর অনুযায়ী জার্নালের অবস্থান বোঝায় কোয়ার্টাইল। গবেষণার পদ্ধতি আলাদাভাবে যাচাই করুন।',
  'Open-access link':'বিনা মূল্যে পড়ার লিংক', 'Authors not supplied':'লেখকের নাম নেই', 'Preview record':'একনজরে দেখুন',
  'Saved to plan':'পরিকল্পনায় রাখা হয়েছে', 'Save to plan':'পরিকল্পনায় রাখুন', 'Search related keywords':'সম্পর্কিত শব্দ দিয়ে খুঁজুন',
  'The selected service could not complete the search. Try another provider or continue with your plan.':'অনুসন্ধান শেষ হয়নি। সংযোগ পরীক্ষা করে আবার চেষ্টা করুন, অন্য উৎস বাছুন বা পরিকল্পনা নিয়ে এগিয়ে যান।',
} as const;

export const journeyLabel = (message: string, bn: boolean) =>
  bn && Object.hasOwn(journeyBangla,message) ? journeyBangla[message as keyof typeof journeyBangla] : message;

export function journeyCopy(bn: boolean) {
  const t = (key: keyof typeof journeyBangla) => journeyLabel(key,bn);
  const label = (value: string) => journeyLabel(value,bn);
  const num = (value: number) => value.toLocaleString(bn ? 'bn-BD' : 'en');
  return {t,label,num};
}

const subjects: Record<string,string> = {
  business:'Business & management', computing:'Computing & engineering', engineering:'Computing & engineering',
  science:'Environment & life sciences', health:'Health & pharmacy', social:'Social sciences & humanities',
  humanities:'Social sciences & humanities', law:'Law & governance', environment:'Environment & life sciences',
};
export const studySuggestion = (area:string) => Object.hasOwn(subjects,area) ? subjects[area] : undefined;

export function questionExamples(answers:Record<string,string[]>) {
  const topic = interest(answers) || 'এই বিষয়';
  const setting = answer(answers,'context');
  const subject = setting ? `${topic} (প্রেক্ষাপট — ${setting})` : topic;
  const goal = answer(answers,'goal');
  const open = `${subject} নিয়ে কী জানা গেছে আর কী এখনও অস্পষ্ট?`;
  const people = answer(answers,'people') || 'অংশগ্রহণকারীরা';
  const groups = answer(answers,'comparison') || 'বিভিন্ন দল';
  const users = answer(answers,'users') || 'ব্যবহারকারীরা';
  const first = goal==='Explore experiences' ? `${subject} নিয়ে নিজের অভিজ্ঞতা কীভাবে বর্ণনা করেন ${people}?`
    : goal==='Identify related factors' || goal==='Compare alternatives' ? `${subject} নিয়ে ${groups} তুলনা করলে কী পার্থক্য দেখা যায়?`
    : goal==='Build a solution' || goal==='Evaluate a system' ? `${subject} নিয়ে ${users} যে সমস্যায় পড়েন তা কীভাবে সমাধান করা যেতে পারে?`
    : goal==='Review existing research' ? `${subject} নিয়ে প্রকাশিত গবেষণায় কী ফল ও সীমাবদ্ধতা পাওয়া গেছে?`
    : `${subject} নিয়ে কোন ধরনের প্রবণতা খুঁজে দেখা যায়?`;
  return [first,open];
}

// These are optional writing prompts. A language switch never replaces an existing
// question. Selecting a Bangla draft is a separate, explicit edit.
type Prompt = readonly [label:string, question:string];
const prompts: Record<IdeaDraft['intent'], readonly [Prompt,Prompt,Prompt]> = {
  experience:[['দৈনন্দিন অভিজ্ঞতা','মানুষ নিজের অভিজ্ঞতা কীভাবে বর্ণনা করেন?'],['বাধা ও সহায়তা','মানুষ কী কী বাধা আর সহায়তার কথা বলেন?'],['ভিন্ন দৃষ্টিভঙ্গি','মানুষের দৃষ্টিভঙ্গিতে কী পার্থক্য আছে?']],
  why:[['সম্ভাব্য কারণ','পার্থক্যের কী কী ব্যাখ্যা থাকতে পারে?'],['পরিস্থিতি ও বাধা','কোন পরিস্থিতির সঙ্গে বাধার সম্পর্ক আছে?'],['বিকল্প ব্যাখ্যা','কী কী ভিন্ন ব্যাখ্যা প্রস্তাব করা হয়েছে?']],
  compare:[['পদ্ধতির তুলনা','প্রচলিত পদ্ধতির মধ্যে কী পার্থক্য আছে?'],['প্রেক্ষাপটের তুলনা','ভিন্ন প্রেক্ষাপটে প্রমাণ কতটা আলাদা?'],['সময় ধরে তুলনা','সময়ের সঙ্গে কী কী পার্থক্য ধরা পড়েছে?']],
  relate:[['একসঙ্গে পরিবর্তন','কোন বিষয়গুলো একসঙ্গে বদলায়?'],['সম্পর্কের ধারাবাহিকতা','বিভিন্ন গবেষণায় একই সম্পর্ক কতটা দেখা যায়?'],['বিকল্প কারণ','আর কী কারণে এমন সম্পর্ক দেখা যেতে পারে?']],
  describe:[['সাধারণ ধরন','কোন বিষয়গুলো বারবার দেখা যায়?'],['ভিন্নতা','কোথায় সবচেয়ে বেশি ভিন্নতা দেখা যায়?'],['সময়ের সঙ্গে পরিবর্তন','সময়ের সঙ্গে কী পরিবর্তন দেখা যায়?']],
  improve:[['বাস্তব উন্নতি','ফল ভালো করতে কোন পরিবর্তন পরীক্ষা করা যায়?'],['লাভ ও সীমাবদ্ধতা','উন্নতির জন্য কোন সুবিধা ও অসুবিধা বিবেচনা করতে হবে?'],['চলতি পদ্ধতি','চলতি পদ্ধতির কোন সীমাবদ্ধতা দূর করা যায়?']],
  review:[['প্রমাণের ধরন','গবেষকেরা কী ধরনের প্রমাণ প্রকাশ করেছেন?'],['ফলের তুলনা','প্রকাশিত গবেষণার ফল কোথায় মেলে বা মেলে না?'],['আগের পদ্ধতি','প্রকাশিত গবেষণায় কী পদ্ধতি ব্যবহার করা হয়েছে?']],
  unsure:[['প্রমাণ খুঁজুন','ইতিমধ্যে কী জানা গেছে?'],['পরিধি ছোট করুন','কোন দিকটি নিয়ে আরও কাজ করা যায়?'],['ব্যাখ্যার তুলনা','বিভিন্ন সূত্রে কী কী ব্যাখ্যা পাওয়া যায়?']],
};
const extra: readonly Prompt[] = [['সমস্যা চিহ্নিত করুন','বিভিন্ন সূত্রে মূল সমস্যাটি কীভাবে চিহ্নিত করা হয়েছে?'],['কী মাপা সম্ভব','কী ধরনের প্রমাণ দিয়ে বিষয়টি খতিয়ে দেখা যায়?'],['অনিশ্চয়তা খুঁজুন','যে প্রমাণ আছে তাতে কী এখনও অনিশ্চিত?']];
export function ideaExamples(draft:IdeaDraft) {
  const topic = draft.topic.trim();
  const about = draft.context.trim() ? `${topic} (প্রেক্ষাপট — ${draft.context.trim()})` : topic;
  return [...prompts[draft.intent], ...extra].map(([label,question])=>({
    label, title:`${topic} — ${label}`.slice(0,200),question:`${about} নিয়ে ${question}`,
  }));
}
