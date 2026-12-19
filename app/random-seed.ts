/** A new first round on every visit; later rounds count up from it. */
export const randomSeed=()=>1+Math.floor(Math.random()*1e6);
