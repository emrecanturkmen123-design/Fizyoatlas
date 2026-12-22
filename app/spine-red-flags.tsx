import { RED_FLAGS, RED_FLAG_SOURCES } from './spine-clinic-data';
import { Sources } from './spine-stage';

export function RedFlags() {
  return <section className="spine-flags" aria-label="Kırmızı bayraklar">
    <h3>Kırmızı bayraklar</h3>
    {RED_FLAGS.map(group => <div key={group.when}><h4>{group.when}</h4><ul>{group.signs.map(([name, sign]) => <li key={name}><strong>{name}:</strong> {sign}</li>)}</ul></div>)}
    <p>Tek bir bulgu tanı koydurmaz; öykü ve muayeneyle birlikte değerlendir. Beklenen düzelme yoksa ya da yeni nörolojik belirti çıktıysa yeniden tara.</p>
    <Sources list={RED_FLAG_SOURCES}/>
  </section>;
}
