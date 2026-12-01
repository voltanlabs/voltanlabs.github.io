import {readFileSync,writeFileSync} from 'node:fs';
const pages=["about.html","contact.html","features.html","index.html","music.html","privacy.html","tools.html","technology-vault/index.html","sprites-battle.html","voltanquest.html","character-forge/index.html","gif-forge/index.html","sprite-sheet-forge/index.html","databyte-admin-briefing.html","voltarcade.html","databytedex.html"];
const header=readFileSync('partials/header.html','utf8').trim();
const mount=/<div id=["']vl-header["'](?: data-vl-prerendered="true")?>\s*(?:<header\b[\s\S]*?<\/header>\s*)?<\/div>/;
let stale=false;
for(const path of pages){const old=readFileSync(path,'utf8');if(!mount.test(old))throw new Error('Unexpected header mount: '+path);const next=old.replace(mount,()=>'<div id="vl-header" data-vl-prerendered="true">\n'+header+'\n</div>');if(next!==old){stale=true;if(!process.argv.includes('--check'))writeFileSync(path,next);else console.error('Stale header: '+path);}}
if(stale&&process.argv.includes('--check'))process.exitCode=1;
