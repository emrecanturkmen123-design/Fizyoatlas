import type {ComponentProps} from 'react';

/** Reads "2,8" and "2.8" alike; anything else is not a measurement. */
export function parseDecimal(value:string){
 const text=value.trim().replace(',','.');
 return /^\d+(\.\d+)?$/.test(text)?Number(text):NaN;
}
/** A number field that accepts the Turkish decimal comma in every browser language. */
export function DecimalInput({value,onValue,whole,...props}:{value:string;onValue:(value:string)=>void;whole?:boolean}&Omit<ComponentProps<'input'>,'value'|'onChange'|'type'|'inputMode'>){
 return <input {...props} type="text" inputMode={whole?'numeric':'decimal'} autoComplete="off" value={value} aria-invalid={value!==''&&!Number.isFinite(parseDecimal(value))||undefined} onChange={e=>onValue(e.target.value)}/>;
}
