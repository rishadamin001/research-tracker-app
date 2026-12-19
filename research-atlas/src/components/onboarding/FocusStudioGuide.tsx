import {useGuided} from '../guided/context';
import { Command, Layers3, List, PenLine, Sparkles } from 'lucide-react';

export function FocusStudioGuide({ openCommands }: { openCommands: () => void }) {
  const {bn}=useGuided();
  return <details className="focus-studio-guide">
    <summary><Sparkles size={16} aria-hidden="true"/>{bn?'ফোকাস স্টুডিওর সরঞ্জাম':'Focus Studio tools'}</summary>
    <ul>
      <li><Command size={16} aria-hidden="true"/><span><strong>Command Center</strong>{bn?' থেকে কাজ ও পাতা খুঁজুন। ':' finds actions and pages. '}<button className="text-button" type="button" onClick={openCommands}>{bn?'কাজ খুঁজুন':'Find an action'}</button></span></li>
      <li><Layers3 size={16} aria-hidden="true"/><span><strong>Smart Collections</strong>{bn?' লাইব্রেরিতে গবেষণাপত্র গুছিয়ে রাখে।':' groups papers in the Library.'}</span></li>
      <li><List size={16} aria-hidden="true"/><span><strong>Compact views</strong>{bn?' ব্যবহার করলে অনুসন্ধান ও লাইব্রেরিতে একসঙ্গে বেশি গবেষণাপত্র দেখা যায়।':' fit more papers in Discover and the Library.'}</span></li>
      <li><PenLine size={16} aria-hidden="true"/><span><strong>Zen Writing</strong>{bn?' খসড়ার আশপাশ খালি রাখে।':' clears the space around your draft.'}</span></li>
    </ul>
  </details>;
}
