import {readFileSync,existsSync,writeFileSync,mkdtempSync,rmSync,renameSync,realpathSync} from "node:fs";
import {resolve,dirname,join} from "node:path";
import {tmpdir} from "node:os";
import {execFileSync} from "node:child_process";
import {createHash} from "node:crypto";
import {parseGLB,inventory,gate,tests} from "./asset-gate.mjs";
const args=process.argv.slice(2);
if(args[0]==="--self-test"){console.log("PASS",tests());process.exit(0)}
if(args.length!==4)throw Error("usage: node optimize-static.mjs GLTFPACK INPUT.glb OUTPUT.glb RATIO");
const [binary,input,output,ratio]=args;
const src=realpathSync(input),dst=resolve(output),r=Number(ratio);
if(src===dst||existsSync(dst)||existsSync(dst+".report.json")||!dst.endsWith(".glb")||!(r>0&&r<=1))throw Error("New .glb output and ratio in (0,1] required");
const inputBytes=readFileSync(src),a=inventory(parseGLB(inputBytes));
gate(a,a);
const temp=mkdtempSync(join(dirname(dst),".meshopt-"));
const candidate=join(temp,"candidate.glb");
try{
 execFileSync(binary,["-i",src,"-o",candidate,"-si",String(r),"-kn","-km","-ke","-noq"],{stdio:"inherit"});
 const out=readFileSync(candidate),b=inventory(parseGLB(out)),report=gate(a,b);
 const hash=(bytes)=>createHash("sha256").update(bytes).digest("hex");
 const evidence={...report,inputBytes:inputBytes.length,outputBytes:out.length,sourceSHA256:hash(inputBytes),outputSHA256:hash(out),optimizerSHA256:hash(readFileSync(binary)),ratio:r,productionApproved:false};
 // Never overwrite source, never automatically swap a production asset.
 writeFileSync(dst,out,{flag:"wx"});
 writeFileSync(dst+".report.json",JSON.stringify(evidence,null,2)+"\n",{flag:"wx"});
 console.log(evidence);
}finally{rmSync(temp,{recursive:true,force:true})}
