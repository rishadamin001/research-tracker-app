import type { PlannerTarget } from './planner-guide';

type PracticeOption = { answer: string; feedback: string };
type WorkedExample = { discipline: string; scenario: string; reasoning: string };

export type PracticeLesson = {
  id: string;
  title: string;
  takeaway: string;
  examples: readonly [WorkedExample, WorkedExample];
  question: string;
  options: PracticeOption[];
  correct: number;
  multiple?: { correct: readonly number[]; success: string; retry: string };
  reflection: string;
  application: { target: PlannerTarget; label: string; task: string; check: string };
};

export const practiceLessons: PracticeLesson[] = [
  {
    id: 'research', title: 'Understand research', takeaway: 'Start with a question, gather evidence, and explain what the evidence can support.',
    examples: [
      { discipline: 'Education', scenario: 'A campus wants to know when students use its library.', reasoning: 'Entry counts can describe usage. They cannot explain why students choose particular hours.' },
      { discipline: 'Business', scenario: 'A shop tries a new checkout layout.', reasoning: 'Recording waiting times can help compare conditions. Staffing changes may also explain a difference.' },
    ],
    question: 'Which two steps help turn a hunch into a research plan?',
    options: [{ answer: 'Write a specific question', feedback: 'A specific question guides what to measure.' },
      { answer: 'Decide what evidence could answer it', feedback: 'Choose evidence that addresses the question.' },
      { answer: 'Choose the conclusion before collecting evidence', feedback: 'A conclusion should follow the evidence.' }],
    correct: 0, multiple: { correct: [0, 1], success: 'A specific question and relevant evidence give the study a clear direction.', retry: 'Select the steps that guide the investigation. The conclusion comes after examining evidence.' },
    reflection: 'Name one hunch you could turn into a question.',
    application: { target: 'question', label: 'Open my working question', task: 'Write a question that evidence could help answer.', check: 'Could another person tell what you would investigate?' },
  },
  {
    id: 'question',
    title: 'Frame a research question',
    takeaway: 'Choose a group or place, then ask something you can actually investigate.',
    examples: [{
      discipline: 'Education',
      scenario: 'What makes it difficult for first-year commuters at this campus to use the evening shuttle this term?',
      reasoning: 'The group, place, and period set the scope. Interviews can describe reported barriers within that scope.',
    }, {
      discipline: 'Environmental science',
      scenario: 'A student wants to study urban heat. They ask how midday surface temperatures differ between paired shaded and unshaded pavements on three streets during one week.',
      reasoning: 'The surfaces, time, and location define what to measure. Measuring each pair at the same time makes the comparison easier to interpret.',
    }],
    question: 'Which question could a student investigate by interviewing library users at one campus this term?',
    options: [
      { answer: 'How can we fix education?', feedback: 'This asks for a solution across all of education. Choose a specific experience and group that the available interviews can describe.' },
      { answer: 'What keeps first-year students at this campus from using the library after class?', feedback: 'This identifies a group, setting, and experience that interviews can explore.' },
      { answer: 'Does every student benefit from a library?', feedback: 'Interviews at one campus cannot speak for every student. Narrow the population and describe what counts as a benefit.' },
    ],
    correct: 1,
    reflection: 'Name one group and setting for your question. What evidence could you realistically collect?',
    application: { target: 'question', label: 'Open my working question', task: 'Draft one question around a group, setting, or set of records you can study. Commit the revision when you are happy with the wording.', check: 'Point to the words that limit the scope and name the evidence that would answer the question.' },
  },
  {
    id: 'search',
    title: 'Search the literature',
    takeaway: 'Search the main ideas in your question. Save your search words, database and filters.',
    examples: [{
      discipline: 'Education',
      scenario: 'Try “student commute attendance”, then “travel time class attendance”. Compare the papers you find.',
      reasoning: 'Authors use different words for similar concepts. Keep the query and database together so you can revisit what each search covered.',
    }, {
      discipline: 'Computing',
      scenario: 'For a question about making web forms accessible, try “screen reader web forms” and then “assistive technology form labels.”',
      reasoning: 'Both searches cover a user need and a part of the interface. Comparing their results lets you see which terms find relevant studies you missed the first time.',
    }],
    question: 'One search returned four papers. What should you do before proposing a research gap?',
    options: [
      { answer: 'Declare a gap because the result list is short.', feedback: 'A short list can reflect the query or the database’s coverage. Try other terms and sources before drawing a conclusion.' },
      { answer: 'Sort by citations and keep just the top result.', feedback: 'Citation counts say little about which terms or databases you missed. Check relevance and expand the search.' },
      { answer: 'Try related terms and another database, then record what each search covered.', feedback: 'You can assess a possible gap after comparing coverage and reading the relevant studies.' },
    ],
    correct: 2,
    reflection: 'Write two ways authors might describe the same concept in your topic.',
    application: { target: 'paper-search', label: 'Run a paper search', task: 'Search two core concepts from your question. Change one term and run a second search.', check: 'Find both queries and their providers in Search history. Compare which relevant studies each search found.' },
  },
  {
    id: 'evaluate',
    title: 'Evaluate a source',
    takeaway: 'Check who was studied and how. Can that evidence answer your question?',
    examples: [{
      discipline: 'Education',
      scenario: 'A highly cited paper surveys residential students. You want to understand why commuters miss early classes.',
      reasoning: 'The journal’s citation quartile and the paper’s citation count describe different things. Read the sample and measurements to judge whether the paper addresses your question.',
    }, {
      discipline: 'Public health',
      scenario: 'Your review covers park access for older adults. A study estimates walking times to parks using city maps alone.',
      reasoning: 'It can inform the map-based part of your review. If your inclusion rule requires reported experiences from older adults, record which part of the rule the paper fails.',
    }],
    question: 'What should determine whether a study meets your screening criteria?',
    options: [
      { answer: 'Its population, design, and outcomes match the criteria I recorded.', feedback: 'Matching the study to explicit criteria makes the decision relevant and traceable.' },
      { answer: 'The journal has a top citation quartile.', feedback: 'Quartiles describe a journal’s citation standing for a category and edition. They cannot establish the fit or quality of an individual study.' },
      { answer: 'The paper has more citations than the other results.', feedback: 'Citation counts reflect attention in a provider’s index. Check the study itself for what it measured and how it was designed.' },
    ],
    correct: 0,
    reflection: 'Write one inclusion criterion and explain how you would check it in a paper.',
    application: { target: 'screen', label: 'Open screening criteria', task: 'Write one rule in Screening criteria. Apply it to a saved source and record Include, Maybe, or Exclude with a reason.', check: 'Your reason names a study characteristic that explains the decision against your rule.' },
  },
  {
    id: 'interpret',
    title: 'Separate findings from interpretation',
    takeaway: 'Save what the authors found and its page or section. Write your own explanation separately.',
    examples: [{
      discipline: 'Education',
      scenario: 'A fictional abstract says 12 of 20 students interviewed mentioned unreliable bus schedules.',
      reasoning: 'Record the count and mark the abstract as your basis. “Unreliable schedules may deter students from attending class” is an interpretation that needs separate evidence.',
    }, {
      discipline: 'History',
      scenario: 'City council minutes record a vote to move a market. Your research question asks what traders thought about the move.',
      reasoning: 'Record the vote with the date and page of the minutes. A view about the traders’ reaction belongs in your interpretation until you find evidence of what they said.',
    }],
    question: 'What could you record as a source finding when you have read only that abstract?',
    options: [
      { answer: 'Unreliable buses cause absence across all universities.', feedback: 'The example reports what a small group said. It does not measure causation or support a conclusion about all universities.' },
      { answer: 'The abstract reports that 12 of 20 interviewees mentioned unreliable schedules.', feedback: 'This preserves the reported result and identifies the part of the paper you read.' },
      { answer: 'The full text confirms unreliable schedules were the most common cause.', feedback: 'You have only read the abstract, and the excerpt does not rank causes. Record your basis and check the full text when available.' },
    ],
    correct: 1,
    reflection: 'Write one sentence reporting the finding and another giving your interpretation. What evidence would connect the two?',
    application: { target: 'extract', label: 'Record a located finding', task: 'Record a saved source’s finding and where you read it. Put your own explanation in the interpretation field.', check: 'A reader can locate the result and tell which wording reports the finding and which wording is yours.' },
  },
  {
    id: 'methods',
    title: 'Choose feasible methods',
    takeaway: 'Choose a method you can carry out with the people, data and permissions available.',
    examples: [{
      discipline: 'Education',
      scenario: 'To learn why commuters choose certain study spaces, a student plans interviews and arranges consent.',
      reasoning: 'Interviews can show how participants explain their choices. Estimating how widespread those choices are would require a sampling and measurement plan.',
    }, {
      discipline: 'Engineering',
      scenario: 'A student compares two insulation samples using the same temperature sensors and enclosure over repeated trials.',
      reasoning: 'Keeping the setup constant helps compare the samples. Record sensor accuracy and the number of trials. Identify which full-building conditions remain untested.',
    }],
    question: 'Which plan fits a question about how students explain their choice of study space?',
    options: [
      { answer: 'Use attendance counts alone to infer why each student chose a space.', feedback: 'Counts describe use. They do not capture students’ explanations. Choose a method that can ask about reasons.' },
      { answer: 'Collect identifiable interviews before checking consent and approval.', feedback: 'Plan recruitment, consent, and data handling before collecting interview data. Follow your institution’s requirements.' },
      { answer: 'Plan interviews with feasible recruitment, consent, and a way to analyze the responses.', feedback: 'This fits a question about experiences and specifies how you can collect and interpret the evidence.' },
    ],
    correct: 2,
    reflection: 'What is one practical or ethical constraint on your study, and how would you adapt the method?',
    application: { target: 'methods', label: 'Draft my methods plan', task: 'Write how you will select, collect, and analyze evidence. Add one practical constraint and one check for permissions or ethics.', check: 'Someone else can tell what you would measure or record and how you would use it to answer the question.' },
  },
  {
    id: 'writing',
    title: 'Write with evidence',
    takeaway: 'Write only what the study supports, and give the reader a citation they can follow.',
    examples: [{
      discipline: 'Education',
      scenario: 'A paragraph says, “Study space always improves grades.” Its source reports that interviewed students valued quiet rooms.',
      reasoning: 'Write “Interviewed students reported valuing quiet rooms” and cite the located finding. A claim about grades would need evidence that measures grades.',
    }, {
      discipline: 'Ecology',
      scenario: 'A field study records more pollinator visits to planted strips than to nearby mown strips during one summer.',
      reasoning: 'Write “In the sampled strips, the study recorded more pollinator visits to planted areas that summer” and cite its results table. A claim about year-round change would need more observations.',
    }],
    question: 'Which revision accurately uses a survey that found an association between long commutes and missed classes?',
    options: [
      { answer: 'In this survey, longer commutes were associated with more missed classes. Cite the survey result.', feedback: 'This attributes the result and uses wording that fits an association observed in the survey.' },
      { answer: 'Long commutes cause students to miss class. Cite the survey result.', feedback: 'Adding a citation does not establish causality. Keep the wording at the level supported by the survey.' },
      { answer: 'Long commutes cause students to miss class. Add several citations on transport generally.', feedback: 'A group of loosely related citations does not support a causal claim. Find evidence for the specific sentence or narrow the sentence.' },
    ],
    correct: 0,
    reflection: 'Write a supported sentence for your topic. Which part of its source can a reader check?',
    application: { target: 'draft', label: 'Open Writing Studio', task: 'Add a sentence using one recorded finding. Link its citation and locator, then read the sentence beside the finding.', check: 'The sentence names the scope and any relevant caveat, and its citation leads to the recorded evidence.' },
  },
  {
    id: 'gap', title: 'Investigate a possible research gap', takeaway: 'Treat a gap as a possibility to verify across relevant sources.',
    examples: [
      { discipline: 'Education', scenario: 'A review covers campus libraries but omits commuter students.', reasoning: 'Record the omission, then check later studies and alternate terms before making a claim.' },
      { discipline: 'Environmental science', scenario: 'One study measures flooding in cities.', reasoning: 'A rural comparison could be useful, but this study alone cannot tell you whether someone already made it.' },
    ],
    question: 'A paper says rural areas were outside its scope. What should you do next?',
    options: [{ answer: 'Record the limitation and search for rural studies', feedback: 'Searching related work lets you test whether the limitation points to a broader gap.' },
      { answer: 'Declare that no rural studies exist', feedback: 'One paper cannot establish what the rest of the literature covers.' },
      { answer: 'Ignore the limitation', feedback: 'It could be useful if you can verify it across other sources.' }],
    correct: 0, reflection: 'What alternate search terms could help you check the possible gap?',
    application: { target: 'paper-search', label: 'Search for related studies', task: 'Search two ways for evidence about a possible gap.', check: 'Record the sources and any findings that contradict your initial idea.' },
  },
  {
    id: 'publish', title: 'Prepare to publish', takeaway: 'Check the venue’s scope, review process and author requirements before submitting.',
    examples: [
      { discipline: 'Health sciences', scenario: 'A journal requests an ethics approval statement.', reasoning: 'Check the author instructions and report the approval or exemption that actually applies.' },
      { discipline: 'Computing', scenario: 'A conference uses anonymous review.', reasoning: 'Check its instructions for manuscript metadata, self-citations and supplementary files.' },
    ],
    question: 'An invitation promises quick publication. What should you check first?',
    options: [{ answer: 'The venue’s official scope, review process and fees', feedback: 'Use the venue’s own information and check any indexing claims separately.' },
      { answer: 'Only the email’s publication promise', feedback: 'An invitation is not evidence of a review process or indexing.' },
      { answer: 'Whether the venue accepts every topic', feedback: 'Check whether its scope matches the work and how submissions are reviewed.' }],
    correct: 0, reflection: 'Which author instruction would you need to check for your project?',
    application: { target: 'publish', label: 'Open publication planning', task: 'Compare one venue’s requirements against your draft.', check: 'Confirm scope, costs, and submission rules from the venue’s own site.' },
  },
];
