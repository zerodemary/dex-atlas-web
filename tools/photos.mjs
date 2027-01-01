// Only the deployment and local photo review opt in. Keep image bytes outside the source tree.
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync,existsSync,mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';

const fingerprints={
 optimus:['jpg','38ef80ffb12981dc65b3ee0041047979a047cf3fe13c89e898aaaa4d0fd417a3'],
 neo:['jpg','474e1f00ee8587007615aa15b068087679a5165c0f8e4c362a618a44d33d258c'],
 mimic:['png','b1b74eac509346969e0846495b5a197235680b5d4f0d3231193b31634c1a0fcd'],
 flex2:['png','c0d013bde388f7d2cb9f20063fe5b4f8dacaae5e8a85c8c7fe49db32543e2671'],
 shadow:['png','60652bdb752043e9b9bc6147fc3a0cb52d97f82853bc4e4e34840f730043ec71'],
 wuji:['webp','70000e9d8d9cc3deb8f2f9538fc4e3cb5aeb985d5265a0fb6315573a91dd4eab'],
 sharpa:['png','2c7f91c48e076875da0dac64f2384ec12603b81870fa5df80fffcaa7a89312c4']
};

export function publishPhoto(p){
 const [ext,sha]=fingerprints[p.id];
 const file=p.id+'-'+sha.slice(0,12)+'.'+ext;
 const cache='.cache/photos/'+file;
 const verify=bytes=>{
  assert.equal(createHash('sha256').update(bytes).digest('hex'),sha,p.model+' photo needs review');
  return bytes;
 };
 let data;
 if(existsSync(cache))data=verify(readFileSync(cache));
 else{
  // The existing Pages copy protects routine builds from upstream URL changes.
  for(const url of ['https://zerodemary.github.io/dex-atlas-web/'+file,p.photoUrl]){
   try{
    const bytes=execFileSync('curl',['-fsSL','--proto','=https','--max-time','25','--retry','2',
     '-A','Dex Atlas (https://zerodemary.github.io/dex-atlas-web/)',url],{maxBuffer:8*1024*1024,stdio:['ignore','pipe','pipe']});
    // Tesla's Q2 2024 update embeds the original JPEG on page 19.
    // Only extract bytes from the pinned edition and verify the JPEG separately.
    if(p.id==='optimus'&&url===p.photoUrl){
     assert.equal(createHash('sha256').update(bytes).digest('hex'),
      '2b883e6deda8a7ec674ac948b9bc939c3d2edf93963499c94f75b400cfd32a06','Tesla PDF needs review');
     const start=5635651;
     data=verify(bytes.subarray(start,start+438989));
    }else data=verify(bytes);
    break;
   }catch(err){
    if(url===p.photoUrl)throw err;
   }
  }
  mkdirSync('.cache/photos',{recursive:true});
  writeFileSync(cache,data);
 }
 writeFileSync('dist/'+file,data);
 p.photo=file;
}
