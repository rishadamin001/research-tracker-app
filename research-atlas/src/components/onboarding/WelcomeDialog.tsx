import { Compass, LibraryBig, PencilLine } from 'lucide-react';
import { AtlasDialog } from '../shared/AtlasDialog';
export function WelcomeDialog({ start, explore, skip }: { start: () => void; explore: () => void; skip: () => void }) {
  return <AtlasDialog title="Welcome to Research Atlas" description="Get to know Guided Explorer. Take a short tour or open a walkthrough whenever you need it." onClose={skip}>
    <div className="welcome-path" aria-hidden="true"><span><Compass size={20}/>Explore</span><span><LibraryBig size={20}/>Gather evidence</span><span><PencilLine size={20}/>Write</span></div>
    <div className="button-row"><button data-initial-focus className="button" onClick={start}>Start Tutorial</button><button className="button secondary" onClick={explore}>Explore Freely</button><button className="text-button" onClick={skip}>Skip</button></div>
  </AtlasDialog>;
}
