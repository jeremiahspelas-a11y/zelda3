import fs from 'node:fs';
import path from 'node:path';
import {CELLS,makeCatalog,readDraft} from './model.mjs';
const [file,root='kakariko-reference/private-site/dist/connected-village']=process.argv.slice(2);
if(!file){
 console.error('Usage: node validate-draft.mjs <draft.json> [connected-village directory]');
 process.exit(2);
}
try {
 if(fs.statSync(file).size>150000)throw Error('Draft file is too large.');
 const model=JSON.parse(fs.readFileSync(path.join(root,'asset-studio/studio.json'),'utf8'));
 const field=fs.readFileSync(path.join(root,'world/light-field.bin'));
 if(field.length!==CELLS*CELLS*6)throw Error('This build does not have the expected native Light World field.');
 const items=readDraft(fs.readFileSync(file,'utf8'),makeCatalog(model),field.subarray(0,CELLS*CELLS));
 const screens=[...new Set(items.map(p=>p.screen))].sort((a,b)=>a-b);
 console.log(JSON.stringify({valid:true,placements:items.length,screens,applied:false}));
} catch(error) {
 console.error(error.message);
 process.exitCode=1;
}
