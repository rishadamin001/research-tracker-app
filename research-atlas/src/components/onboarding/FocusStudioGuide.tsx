import { Command, Layers3, List, PenLine, Sparkles } from 'lucide-react';

export function FocusStudioGuide({ openCommands }: { openCommands: () => void }) {
  return <details className="focus-studio-guide">
    <summary><Sparkles size={16} aria-hidden="true"/>Focus Studio tools</summary>
    <ul>
      <li><Command size={16} aria-hidden="true"/><span><strong>Command Center</strong> finds actions and pages. <button className="text-button" type="button" onClick={openCommands}>Find an action</button></span></li>
      <li><Layers3 size={16} aria-hidden="true"/><span><strong>Smart Collections</strong> groups papers in the Library.</span></li>
      <li><List size={16} aria-hidden="true"/><span><strong>Compact views</strong> fit more papers in Discover and the Library.</span></li>
      <li><PenLine size={16} aria-hidden="true"/><span><strong>Zen Writing</strong> clears the space around your draft.</span></li>
    </ul>
  </details>;
}
