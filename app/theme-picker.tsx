import { useState } from 'react';
import { THEMES, themeColor } from './theme-colors';
import { chooseTheme, currentTheme } from './theme';

export default function ThemePicker() {
  const [chosen, setChosen] = useState(currentTheme);
  return <fieldset className="theme-picker"><legend>Renk teması</legend>
    {THEMES.map(({ id, name }) => <label key={id}>
      <input type="radio" name="tema" value={id} checked={chosen === id} onChange={() => { chooseTheme(id); setChosen(id); }}/>
      <i aria-hidden="true" style={{ background: `linear-gradient(135deg,${themeColor('#8c1d3b', id, 'b')} 50%,${themeColor('#e2cccd', id, 'b')} 50%)` }}/>{name}
    </label>)}
  </fieldset>;
}
