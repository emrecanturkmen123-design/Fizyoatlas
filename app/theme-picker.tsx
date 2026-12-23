import { useBackLayer } from './back-layers';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { THEMES, themeColor, type ThemeId } from './theme-colors';
import { chooseTheme, currentTheme } from './theme';

function ThemeSwatch({ id }: { id: ThemeId }) {
  return <i className="theme-swatch" aria-hidden="true" style={{ background: `linear-gradient(135deg,${themeColor('#8c1d3b', id, 'b')} 50%,${themeColor('#e2cccd', id, 'b')} 50%)` }}/>;
}

export function ThemePicker({ chosen, onChoose }: { chosen: ThemeId; onChoose: (id: ThemeId) => void }) {
  return <fieldset className="theme-picker"><legend>Renk teması</legend>
    {THEMES.map(({ id, name }) => <label key={id}>
      <input type="radio" name="tema" value={id} checked={chosen === id} onChange={() => { chooseTheme(id); onChoose(id); }}/>
      <ThemeSwatch id={id}/>{name}
    </label>)}
  </fieldset>;
}

/** Top bar button: the word Tema beside the swatch of the theme in use. */
export default function ThemeButton() {
  const [chosen, setChosen] = useState(currentTheme);
  const [open, setOpen] = useState(false);
  useBackLayer(open, () => setOpen(false));
  return <Popover open={open} onOpenChange={setOpen}>
    <PopoverTrigger render={<Button variant="ghost" className="theme-button" aria-label={`Tema: ${THEMES.find(t => t.id === chosen)!.name}`}/>}><ThemeSwatch id={chosen}/><span>Tema</span></PopoverTrigger>
    <PopoverContent align="end" sideOffset={8} className="theme-popover" aria-label="Renk teması"><ThemePicker chosen={chosen} onChoose={setChosen}/></PopoverContent>
  </Popover>;
}
