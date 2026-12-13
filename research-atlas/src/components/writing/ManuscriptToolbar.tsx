import { LayoutPanelLeft, PanelRight } from 'lucide-react';

type Toggle = React.Dispatch<React.SetStateAction<boolean>>;
type Props = {
  mobile: boolean;
  showOutline: boolean;
  showDesk: boolean;
  sectionFocus: boolean;
  setShowOutline: Toggle;
  setShowDesk: Toggle;
  setSectionFocus: Toggle;
  openPreview: () => void;
  focusExports: () => void;
};

export function ManuscriptToolbar({ mobile, showOutline, showDesk, sectionFocus, setShowOutline, setShowDesk, setSectionFocus, openPreview, focusExports }: Props) {
  return <div className="button-row">
        <button type="button" className="button secondary small" data-tour="writing-outline" aria-expanded={showOutline} aria-haspopup={mobile ? 'dialog' : undefined} onClick={() => setShowOutline(value => !value)}><LayoutPanelLeft size={16} aria-hidden="true" />Outline</button>
        <button type="button" className="button secondary small" data-tour="writing-desk" aria-label="Research Desk" aria-expanded={showDesk} aria-haspopup={mobile ? 'dialog' : undefined} onClick={() => setShowDesk(value => !value)}><PanelRight size={16} aria-hidden="true" />{mobile ? 'Desk' : 'Research Desk'}</button>
        <button type="button" className="button secondary small" data-tour="writing-preview" aria-label="Preview manuscript" aria-haspopup="dialog" onClick={openPreview}>{mobile ? 'Preview' : 'Preview manuscript'}</button>
        <button type="button" className="button secondary small" aria-pressed={sectionFocus} onClick={() => setSectionFocus(value => !value)}>Section focus</button>
        <button type="button" className="button small" onClick={focusExports}>Export</button>
      </div>;
}
