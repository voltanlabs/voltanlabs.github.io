import {readdirSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
const excluded=new Set(['archive','studio','docs','tests','partials','node_modules']);
let errors=0,count=0;
function walk(dir){for(const entry of readdirSync(dir,{withFileTypes:true})){if(entry.name.startsWith('.')||excluded.has(entry.name))continue;const path=join(dir,entry.name);if(entry.isDirectory()){walk(path);continue;}if(!path.endsWith('.html'))continue;count++;const h=readFileSync(path,'utf8');const scripts=[...h.matchAll(/<script\b[^>]*src\s*=\s*["'][^"']*includes\.js[^"']*["'][^>]*>/gi)];const header=h.search(/id=["']vl-header["']/),footer=h.search(/id=["']vl-footer["']/);const fail=m=>{console.error(path+': '+m);errors++;};if(scripts.length>1)fail('duplicate shared loader');if((header>=0||footer>=0)&&scripts.length!==1)fail('shared mount without exactly one loader');if(scripts.length===1&&(header<0||footer<0||scripts[0].index<Math.max(header,footer)))fail('loader must follow both shared mounts');if(/<script\b[^>]*src=["'][^"']*\.html(?:\?[^"']*)?["'][^>]*>/i.test(h))fail('HTML script source');}}
walk('.');console.log('Checked '+count+' HTML pages');if(errors)process.exitCode=1;
