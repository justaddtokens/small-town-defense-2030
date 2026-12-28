// Local records are immediate. Posting a score to the host is always opt-in.
const archive=readTown('records',{}),online=/^https?:$/.test(location.protocol);
let lastRecord=null,shared=false,boardSerial=0;
function board(){return archive[category()]||[]}
function medalOf(win){
 if(!stops)return '';
 if(mode==='survival')return actualWave()>=10?'Platinum':actualWave()>=7?'Gold':actualWave()>=5?'Silver':actualWave()>=3?'Bronze':'';
 if(!win)return stage>=2?'Bronze':'';
 return integrity()>=.975&&ops.badges>=4?'Platinum':integrity()>=.90?'Gold':'Silver'
}
function recordRun(win){
 newUnlock=win&&!unlocked;
 if(win){unlocked=true;saveTown('survival',true)}
 const call=['Ember','Kite','Aspen','Finch','Swift','Cedar','Sparrow','Lynx'][parseInt(runId.slice(0,2),16)%8]+' '+runId.slice(2,6).toUpperCase();
 lastRecord={id:runId,category:category(),score:points,call,wave:actualWave(),integrity:round(1000*integrity()),won:win,medal:medalOf(win)};
 archive[category()]=[lastRecord,...board()].sort((a,b)=>b.score-a.score).slice(0,10);
 for(const key of Object.keys(archive).filter(k=>k.startsWith('daily-')).sort().slice(0,-14))delete archive[key];
 saveTown('records',archive);
 $('submitScore').hidden=!shared;$('submitScore').disabled=false;put('submitScore','Post score as '+call)
}
async function scoresAPI(row=null){
 const signal=new AbortController(),timer=setTimeout(()=>signal.abort(),4500);
 try{
  const url=new URL('/api/scores',location.origin);
  url.searchParams.set('board',category());
  const response=await fetch(url,{method:row?'POST':'GET',headers:row?{'Content-Type':'application/json'}:{},body:row?JSON.stringify(row):null,credentials:'omit',cache:'no-store',signal:signal.signal});
  if(!response.ok)throw Error('No board');
  const data=await response.json();
  if(data.version!==2030||!Array.isArray(data.rows))throw Error('Unsupported');
  return data.rows
 }finally{clearTimeout(timer)}
}
function paintRows(list){
 const root=$('scores');root.replaceChildren();
 if(!list.length){root.textContent='No scores yet. Finish a defense to set the first record.';return}
 for(const [i,row] of list.slice(0,10).entries()){
  const tr=document.createElement('div');
  for(const value of [String(i+1).padStart(2,'0'),row.call,row.medal||'Wave '+row.wave,fmt(row.score)]){
   const span=document.createElement('span');span.textContent=value;tr.append(span)
  }
  root.append(tr)
 }
}
async function standings(global=false){
 const id=++boardSerial;
 put('boardName',modeInfo[mode][0]+(mode==='daily'?'  /  '+day:'')+'  ·  Top 10');
 $('localTab').classList.toggle('primary',!global);$('globalTab').classList.toggle('primary',global);
 if(!$('leaders').open)$('leaders').showModal();
 if(!global){paintRows(board());return}
 put('scores','Checking scores…');
 try{const rows=await scoresAPI();if(id===boardSerial)paintRows(rows)}
 catch{if(id===boardSerial)put('scores','Global scores are unavailable. Your device records are saved.')}
}
function initRecords(){
 $('records').onclick=$('endRecords').onclick=$('localTab').onclick=()=>standings();
 $('globalTab').onclick=()=>standings(true);
 $('closeBoard').onclick=()=>$('leaders').close();
 if(SHARED_SCORES&&online)scoresAPI().then(()=>{
  shared=true;$('globalTab').hidden=false;
  if(lastRecord&&lastRecord.id===runId)$('submitScore').hidden=false
 }).catch(()=>{});
 $('submitScore').onclick=async()=>{
  const row=lastRecord;
  $('submitScore').disabled=true;
  try{await scoresAPI(row);if(lastRecord===row)put('submitScore','Score posted')}
  catch{if(lastRecord===row){$('submitScore').disabled=false;put('submitScore','Retry posting score')}}
 }
}
