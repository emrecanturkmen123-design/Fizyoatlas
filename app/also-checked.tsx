import { Button } from '@/components/ui/button';
import { ALSO_CHECKED, ALSO_NOTE } from './root-level-data';

/** Always visible: the movements a clinical screen adds to the key movement of the level. */
export function AlsoChecked({ level, active, onPick }: { level: string; active?: string; onPick?: (muscle: string) => void }) {
  const items = ALSO_CHECKED[level];
  if (!items) return null;
  return <div className="also-checked">
    <h4>Klinikte ayrıca bakılır</h4>
    <ul>{items.map(item => <li key={item.move}><strong>{item.move}</strong> {onPick
      ? <Button variant="link" size="sm" aria-pressed={!!active && item.keys.includes(active)} onClick={() => onPick(item.keys[0])}>{item.muscles}</Button>
      : <span>{item.muscles}</span>}</li>)}</ul>
    {ALSO_NOTE[level] && <p>{ALSO_NOTE[level]}</p>}
  </div>;
}
