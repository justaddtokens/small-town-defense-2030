// First publication from the owner's local checkout. Uses the CLI credential stores.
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
const gitAuth=['-c','credential.helper=','-c','credential.helper=!gh auth git-credential'];
const env={...process.env,WRANGLER_HIDE_BANNER:'true',WRANGLER_SEND_METRICS:'false',NO_COLOR:'1'};
function check(ok,message){if(!ok)throw Error(message)}
function run(exe,args,options={}){
  const result=spawnSync(exe,args,{env,encoding:'utf8',stdio:options.live?'inherit':['inherit','pipe','pipe']});
  if(result.error) throw result.error;
  const out=(result.stdout||'').trim(), err=(result.stderr||'').trim();
  if(result.status!==0){
    if(options.accept && options.accept.test(err+'\n'+out))return null;
    throw Error(err||out||exe+' failed, exit '+result.status);
  }
  return out;
}
const gh=(...args)=>run('gh',args);
const git=(...args)=>run('git',args);
const wr=(args,opts)=>run(process.execPath,[wrangler,...args],opts);
function ensureBuild(){
  check(existsSync(wrangler),'Run npm ci first to install the pinned build tools.');
  check(git('branch','--show-current')==='main'&&!git('status','--porcelain'),'Use a clean, committed main branch.');
  const remotes=git('remote').split(/\s+/);
  if(remotes.includes('origin')){
    for(const args of [[],['--push']]){
      const url=git('remote','get-url',...args,'--all','origin');
      check(url===repoUrl+'.git'||url===repoUrl,'Existing origin does not match '+repoUrl);
    }
  }
  const config=JSON.parse(readFileSync('wrangler.jsonc','utf8'));
  check(config.name===name&&config.assets.directory==='./dist'&&config.workers_dev,'Unexpected Worker configuration.');
  run('python',['build.py','--site'],{live:true});
  wr(['deploy','--dry-run'],{live:true});
}
function signIn(){
  const sw=run('gh',['auth','switch','--hostname','github.com','--user',owner],{accept:/./s});
  if(sw===null){
    console.log('Complete the GitHub CLI login as '+owner+'.');
    run('gh',['auth','login','--hostname','github.com','--git-protocol','https','--web'],{live:true});
  }
  check(gh('api','user','--jq','.login').toLowerCase()===owner,'Wrong GitHub account. Expected '+owner+'.');
}
function privateRepo(){
  const meta=JSON.parse(gh('api','repos/'+repo,'--jq','{name:.full_name,private:.private,push:.permissions.push}'));
  check(meta.name.toLowerCase()===repo&&meta.private===true&&meta.push===true,'GitHub did not confirm a writable private repo.');
}
function publishGit(){
  if(run('gh',['api','repos/'+repo,'--jq','.full_name'],{accept:/HTTP 404/})===null){
    run('gh',['repo','create',repo,'--private','--description','Five minutes to defend the voxel town of Foundry Heights.'],{live:true});
  }
  privateRepo();
  if(!git('remote').split(/\s+/).includes('origin'))git('remote','add','origin',repoUrl+'.git');
  const sha=git('rev-parse','HEAD');
  const heads=git(...gitAuth,'ls-remote','--heads','origin');
  check(!heads||heads.split('\n').some(row=>row.trim()===sha+'\trefs/heads/main'),
    'The remote already has different work. Left it untouched.');
  run('git',[...gitAuth,'push','--set-upstream','origin','main'],{live:true});
  privateRepo();
  check(gh('api','repos/'+repo+'/commits/main','--jq','.sha')===sha,'The remote commit could not be verified.');
  console.log('Private repository verified: '+repoUrl+' @ '+sha.slice(0,10));
}
async function publishCloudflare(){
  if(wr(['whoami','--json'],{accept:/./s})===null){
    console.log('Complete the Cloudflare CLI login.');
    wr(['login'],{live:true});
  }
  const user=JSON.parse(wr(['whoami','--json']));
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
  const previous=wr(['deployments','list','--name',name,'--json'],{accept:/10007|10090|worker(s script)? (does not exist|not found)|service not found/i});
  if(previous!==null && JSON.parse(previous)?.length!==0){
    throw Error('A Worker with this name already exists. No overwrite attempted. Check its deployment before updating.');
  }
  const output=wr(['deploy','--keep-vars','--message','codex '+git('rev-parse','--short','HEAD')]);
  console.log(output);
  const url=output.match(/https:\/\/small-town-defense-2030\.[\w-]+\.workers\.dev\b/i)?.[0];
  check(url,'Deployment returned no workers.dev URL. Check the Worker dashboard.');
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
  console.log('Target: private GitHub '+repo+' and public Cloudflare Worker '+name);
  ensureBuild();
  if(process.argv.includes('--check'))return;
  for(const host of ['api.github.com','github.com','api.cloudflare.com'])await lookup(host);
  const previous=gh('auth','status','--json','hosts','--jq','.hosts["github.com"][]? | select(.active) | .login');
  try{
    signIn();
    publishGit();
  }finally{
    if(previous&&previous!==owner)run('gh',['auth','switch','--hostname','github.com','--user',previous],{live:true});
  }
  await publishCloudflare();
}
main().catch(e=>{console.error('Publication stopped: '+e.message);process.exitCode=1});
