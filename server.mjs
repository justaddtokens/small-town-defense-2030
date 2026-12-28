// Node 24+, no npm packages. Run behind HTTPS to share a single board with players.
import http from 'node:http';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {execFile} from 'node:child_process';
const check=process.argv.includes('--check-launch');
const desktop=check||process.argv.includes('--play');
const game=readFileSync(new URL('./Small-Town-Defense-2030.html',import.meta.url));
const db=new DatabaseSync(check?':memory:':process.env.DATABASE||'scores.sqlite');
db.exec('CREATE TABLE IF NOT EXISTS scores(id TEXT PRIMARY KEY, board TEXT, score INTEGER, wave INTEGER, medal TEXT, call TEXT);CREATE INDEX IF NOT EXISTS ranking ON scores(board,score DESC)');
const best=db.prepare('SELECT score,wave,medal,call FROM scores WHERE board=? ORDER BY score DESC,rowid ASC LIMIT 10');
const add=db.prepare('INSERT OR IGNORE INTO scores VALUES(?,?,?,?,?,?)');
const day=t=>new Date(t).toISOString().slice(0,10);
const recent=new Map();
setInterval(()=>recent.clear(),60000).unref();
const server=http.createServer(async(req,res)=>{
 const reply=(status,message)=>{res.writeHead(status,{'content-type':'application/json','cache-control':'no-store'});res.end(JSON.stringify(message))};
 try{
  const url=new URL(req.url,'http://localhost');
  if(req.method==='GET'&&['/','/index.html'].includes(url.pathname)){
   res.writeHead(200,{'content-type':'text/html; charset=utf-8','cache-control':'no-cache'});res.end(game);return
  }
  if(url.pathname!=='/api/scores')return reply(404,{});
  const key=url.searchParams.get('board'),now=Date.now();
  if(!['casual','normal','hard','survival','daily-'+day(now),'daily-'+day(now-86400000)].includes(key))return reply(400,{});
  if(req.method==='POST'){
   if(req.headers['content-type']!=='application/json'||req.headers['sec-fetch-site']==='cross-site')return reply(403,{});
   const ip=req.socket.remoteAddress;
   recent.set(ip,(recent.get(ip)||0)+1);
   if(recent.get(ip)>30)return reply(429,{});
   let body='';
   for await(const chunk of req){body+=chunk;if(body.length>768)return reply(413,{})}
   const {id,category,score,wave,medal,call,won,integrity}=JSON.parse(body);
   const valid=category===key&&typeof id==='string'&&/^[0-9a-f]{32}$/.test(id)&&typeof call==='string'&&/^(Ember|Kite|Aspen|Finch|Swift|Cedar|Sparrow|Lynx) [A-F0-9]{4}$/.test(call)&&
    Number.isInteger(score)&&score>=0&&score%25===0&&Number.isInteger(wave)&&wave>=1&&wave<=(key==='survival'?100000:5)&&score<=wave*1000000&&
    typeof won==='boolean'&&(!won||(wave===5&&key!=='survival'))&&Number.isInteger(integrity)&&integrity>=0&&integrity<=1000&&
    ['','Bronze','Silver','Gold','Platinum'].includes(medal);
   if(!valid)return reply(400,{});
   add.run(id,key,score,wave,medal,call)
  }else if(req.method!=='GET')return reply(405,{});
  reply(200,{version:2030,rows:best.all(key)})
 }catch{reply(400,{})}
});
if(!desktop){
 server.listen(Number(process.env.PORT||2030),process.env.HOST||'127.0.0.1',()=>console.log('Small Town Defense 2030 listening on port '+server.address().port));
}else{
 // Desktop play stays on this computer. Never open an unrelated service on a busy port.
 const host='127.0.0.1';
 let port=2030;
 server.on('error',err=>{
  if(port===2030&&(err.code==='EADDRINUSE'||err.code==='EACCES')){
   port=0;
   server.listen(port,host);
  }else throw err;
 });
 server.once('listening',async()=>{
  const url='http://'+host+':'+server.address().port+'/';
  try{
   const page=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(5000)});
   if(!page.ok||!game.equals(Buffer.from(await page.arrayBuffer()))||
      !game.includes('Start defense')||!game.includes('Small Town Defense 2030'))
     throw Error('The local game did not pass its startup check.');
   console.log('Small Town Defense 2030 is ready.\n'+url);
   if(check){server.close();return}
   console.log('Keep this window open while playing. Close it to stop the game server.');
   console.log('If your browser does not open, paste the address above into Edge or Chrome.');
   execFile('explorer.exe',[url],{windowsHide:true},err=>{
    if(err&&err.code!==1)console.error('Could not open the default browser. Use the address above.');
   });
  }catch(err){console.error(err.message);process.exitCode=1;server.close()}
 });
 server.listen(port,host);
}
