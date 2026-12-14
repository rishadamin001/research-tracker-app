import { useState } from 'react';

const paths = [
  ['Business', 'A shop reports higher sales after a campaign. What strengthens the comparison?', 'Compare with similar shops without the campaign', 'Report revenue only after the campaign', 'একই সময়ে অন্য দোকানের বিক্রির সঙ্গে তুলনা করলে মৌসুমি প্রভাব বোঝা সহজ হয়।'],
  ['Engineering', 'How should you compare two algorithms?', 'Use different test devices', 'Hold hardware and inputs constant', 'একই যন্ত্র ও ইনপুট ব্যবহার করলে অ্যালগরিদমের পার্থক্য বোঝা সহজ হয়।'],
  ['Social science', 'Whose views might a campus survey miss?', 'Students who study remotely', 'Everyone who answered', 'ক্যাম্পাসে নেওয়া জরিপে দূরশিক্ষার শিক্ষার্থীরা বাদ পড়তে পারেন। এটি নমুনা নির্বাচনের পক্ষপাত।'],
  ['Health', 'What does a correlation establish?', 'Proof of causation', 'An association worth investigating', 'সহসম্পর্ক মানেই কার্যকারণ নয়। অন্য কোনো চলক উভয় ফলকে প্রভাবিত করতে পারে।'],
] as const;
const steps = [['Question','Define the population and outcome.','গবেষণার জনগোষ্ঠী ও ফলাফল নির্দিষ্ট করুন।'],['Methods','Choose a comparison and identify one limitation.','তুলনার পদ্ধতি ও একটি সীমাবদ্ধতা লিখুন।'],['Evidence','Locate a supporting finding and its page.','প্রমাণ ও পৃষ্ঠা নম্বর লিখুন।']] as const;
export function PracticePaths() {
  const [index, choose] = useState(0);
  const [answer, check] = useState(0);
  const [step, advance] = useState(0);
  const path = paths[index];
  const correct = answer === (index % 2 ? 3 : 2);
  return <details className="atlas-tools"><summary>Discipline practice · বাংলা ব্যাখ্যা</summary>
    <label className="field">Practice pathway<select value={index} onChange={e => { choose(+e.target.value); check(0); advance(0); }}>{paths.map(([title],i) => <option key={title} value={i}>{title}</option>)}</select></label>
    <strong>{path[1]}</strong><div className="button-row">{[2,3].map(i => <button key={i} className="button secondary" onClick={() => check(i)}>{path[i]}</button>)}</div>
    {answer > 0 && <div role="status"><strong>{correct ? 'Correct' : 'Try again'}</strong><p lang="bn">{path[4]}</p></div>}
    {correct && <><strong>{step+1}/3 · {steps[step][0]}</strong><p>{steps[step][1]}</p><p lang="bn">{steps[step][2]}</p>
      <button className="text-button" onClick={() => advance((step+1)%3)}>{step === 2 ? 'Restart pathway' : 'Next exercise'}</button></>}
  </details>;
}
