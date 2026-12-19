import {execFileSync} from 'node:child_process';
/** True when this clone still holds the commit. The repository history was restarted on 11 October 2026,
 * so comparisons with older commits can only run in a clone that kept them. */
export function hasBaseline(commit){
 try{execFileSync('git',['cat-file','-e',commit+'^{commit}'],{stdio:'ignore'});return true;}catch{return false;}
}
export function skipped(commit){console.log(`SKIPPED: geometry comparison with ${commit.slice(0,7)}; that commit is not in this clone. Source hashes and all other checks still run.`);}
