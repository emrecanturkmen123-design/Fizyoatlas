/** Ref for a row that scrolls sideways: `data-more` tells the styles which end still hides items ("start", "end" or "both"). */
export function scrollHint(row:HTMLElement|null){
 if(!row)return;
 const update=()=>{
  const start=row.scrollLeft>4,end=row.scrollLeft+row.clientWidth<row.scrollWidth-4;
  if(start||end)row.dataset.more=start&&end?'both':start?'start':'end';else delete row.dataset.more;
 };
 update();row.addEventListener('scroll',update,{passive:true});
 const resize=typeof ResizeObserver==='undefined'?undefined:new ResizeObserver(update);
 resize?.observe(row);for(const item of row.children)resize?.observe(item);
 return()=>{row.removeEventListener('scroll',update);resize?.disconnect();};
}
