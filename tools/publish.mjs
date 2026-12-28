// Release a reviewed GitHub commit to the existing Worker. No GitHub writes.
import {spawnSync} from 'node:child_process';
import {existsSync, readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {setTimeout as delay} from 'node:timers/promises';
import {lookup} from 'node:dns/promises';

const root=fileURLToPath(new URL('../',import.meta.url));
process.chdir(root);
const owner='justaddtokens', name='small-town-defense-2030';
const repo=owner+'/'+name, repoUrl='https://github.com/'+repo;
const wrangler='node_modules/wrangler/bin/wrangler.js';
const liveUrl='https://small-town-defense-2030.x-games.workers.dev/';
const env={...process.env,WRANGLER_HIDE_BANNER:'true',WRANGLER_SEND_METRICS:'false',NO_COLOR:'1'};
function check(ok,message){if(!ok)throw Error(message)}
function run(exe,args,options={}){
  const result=spawnSync(exe,args,{env,encoding:'utf8',stdio:options.live?'inherit':['inherit','pipe','pipe']});
  if(result.error) throw result.error;
  const out=(result.stdout||'').trim(), err=(result.stderr||'').trim();
  if(result.status!==0){
    if(options.allowLoggedOut && /"loggedIn"\s*:\s*false/.test(out+'\n'+err))return '{"loggedIn":false}';
    throw Error(err||out||exe+' failed, exit '+result.status);
  }
  return out;
}
const gh=(...args)=>run('gh',args);
const git=(...args)=>run('git',args);
const wr=(args,opts)=>run(process.execPath,[wrangler,...args],opts);
function ensureBuild(){
  check(existsSync(wrangler),'Run npm ci first to install the pinned build tools.');
  const config=JSON.parse(readFileSync('wrangler.jsonc','utf8'));
  check(config.name===name&&config.assets.directory==='./dist'&&config.workers_dev,'Unexpected Worker configuration.');
  run('python',['build.py','--site'],{live:true});
  wr(['deploy','--dry-run'],{live:true});
}
function verifySource(){
  check(git('branch','--show-current')==='main'&&!git('status','--porcelain'),'Use a clean, committed main branch.');
  const origin=git('remote','get-url','--all','origin');
  check([repoUrl,repoUrl+'.git','git@github.com:'+repo+'.git'].includes(origin),'Expected origin '+repoUrl);
  check(gh('api','user','--jq','.login').toLowerCase()===owner,'Sign in to GitHub CLI as '+owner+' first.');
  const meta=JSON.parse(gh('api','repos/'+repo,'--jq','{name:.full_name,admin:.permissions.admin}'));
  check(meta.name.toLowerCase()===repo&&meta.admin===true,'Expected admin access to '+repo);
  const sha=git('rev-parse','HEAD');
  check(gh('api','repos/'+repo+'/commits/main','--jq','.sha')===sha,
    'Local HEAD must equal GitHub main. Merge your PR and pull main before releasing.');
  console.log('Verified GitHub main: '+repo+' @ '+sha.slice(0,10));
  return sha;
}
async function publishCloudflare(builtSha){
  let user=JSON.parse(wr(['whoami','--json'],{allowLoggedOut:true}));
  if(!user.loggedIn){
    console.log('Complete the Cloudflare CLI login.');
    wr(['login'],{live:true});
    user=JSON.parse(wr(['whoami','--json']));
  }
  check(user.loggedIn===true,'Cloudflare login was not completed.');
  if(!env.CLOUDFLARE_ACCOUNT_ID&&user.accounts?.length>1){
    const {createInterface}=await import('node:readline/promises');
    const rl=createInterface({input:process.stdin,output:process.stdout});
    try{
      user.accounts.forEach((account,i)=>console.log((i+1)+'. '+account.name));
      const n=Number(await rl.question('Select your Cloudflare account by number: '));
      check(Number.isInteger(n)&&user.accounts[n-1]?.id,'No valid Cloudflare account selected.');
      env.CLOUDFLARE_ACCOUNT_ID=user.accounts[n-1].id;
    }finally{rl.close()}
  }
  // Refuse first-time deployments, including a missing Worker in the wrong account.
  const deployments=JSON.parse(wr(['deployments','list','--name',name,'--json']));
  check(Array.isArray(deployments)&&deployments.length>0,'Expected the existing Worker '+name+'. Check the Cloudflare account.');
  const sha=verifySource();
  check(sha===builtSha,'Checkout changed during release. Build again.');
  const output=wr(['deploy','--keep-vars','--message','codex '+sha.slice(0,10)]);
  console.log(output);
  const url=output.match(/https:\/\/small-town-defense-2030\.[\w-]+\.workers\.dev\b/i)?.[0];
  check(url+'/'===liveUrl,'Unexpected deployment URL. Check the Worker dashboard.');
  const local=readFileSync('dist/index.html');
  for(let i=0;i<10;i++){
    if(i) await delay(3500);
    try{
      const response=await fetch(url+'/',{redirect:'error',signal:AbortSignal.timeout(12000)});
      if(response.ok&&Buffer.from(await response.arrayBuffer()).equals(local)){
        console.log('Verified live game: '+url+'/');return;
      }
    }catch{}
  }
  throw Error('Wrangler reported '+url+' but the served HTML could not be verified. Check that address before sharing.');
}
async function main(){
  const args=process.argv.slice(2);
  check(!args.length||(args.length===1&&args[0]==='--check'),'Usage: node tools/publish.mjs [--check]');
  if(args.length)return ensureBuild();
  console.log('Release target: '+repo+' main to '+liveUrl);
  for(const host of ['api.github.com','api.cloudflare.com'])await lookup(host);
  const sha=verifySource();
  ensureBuild();
  await publishCloudflare(sha);
}
main().catch(e=>{console.error('Publication stopped: '+e.message);process.exitCode=1});
