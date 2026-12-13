import {mkdtemp,writeFile,mkdir,rm,chmod} from "node:fs/promises";
import {createWriteStream} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {pipeline} from "node:stream/promises";
import {Readable,Transform} from "node:stream";
import {createHash} from "node:crypto";
import {execFile} from "node:child_process";
import {promisify} from "node:util";
const run=promisify(execFile);
const dir=await mkdtemp(join(tmpdir(),"cp036-godot-"));
const asset="Godot_v4.7.2-stable_linux.x86_64",size=77860424;
const expected="cadd3204e728a35d3f13adb7fd0d7902636b79f6b95c40c265eb73b6c35329e4";
// This runner accepts the three lab source files from the pinned source checkout.
const sourceRoot=process.argv[2];if(!sourceRoot)throw Error("Usage: node vm-native-check.mjs /path/to/lab");
const {readFile}=await import("node:fs/promises");
const files=await Promise.all(["project.godot","main.tscn","lab.gd"].map(async name=>({name,content:await readFile(join(sourceRoot,name),"utf8")})));
try{
 const response=await fetch("https://github.com/godotengine/godot-builds/releases/download/4.7.2-stable/"+asset+".zip",{signal:AbortSignal.timeout(55000)});
 if(!response.ok||!response.body)throw Error("Godot download HTTP "+response.status);
 const zip=join(dir,"godot.zip"),hash=createHash("sha256");let bytes=0;
 const tap=new Transform({transform(chunk,enc,cb){bytes+=chunk.length;if(bytes>size){cb(Error("Oversized archive"));return}hash.update(chunk);cb(null,chunk)}});
 await pipeline(Readable.fromWeb(response.body),tap,createWriteStream(zip,{flags:"wx"}));
 if(bytes!==size||hash.digest("hex")!==expected)throw Error("Godot archive integrity failure");
 const home=join(dir,"home"),project=join(dir,"project");await mkdir(home);await mkdir(project);
 const opts={cwd:dir,env:{PATH:"/usr/local/bin:/usr/bin:/bin",HOME:home,XDG_DATA_HOME:join(home,"data"),XDG_CONFIG_HOME:join(home,"config"),XDG_CACHE_HOME:join(home,"cache")},timeout:20000,maxBuffer:2000000};
 await run("python3",["-c","import zipfile,sys; zipfile.ZipFile(sys.argv[1]).extract(sys.argv[2],sys.argv[3])",zip,asset,dir],opts);
 const exe=join(dir,asset);await chmod(exe,0o700);
 for(const f of files)await writeFile(join(project,f.name),f.content,{flag:"wx"});
 const ver=await run(exe,["--version"],opts);
 const imp=await run(exe,["--headless","--path",project,"--editor","--import"],opts);
 const result=await run(exe,["--headless","--verbose","--path",project,"--quit-after","600"],opts);
 const log=imp.stdout+imp.stderr+result.stdout+result.stderr;
 if(!ver.stdout.includes("4.7.2.stable")||/^(SCRIPT ERROR|ERROR):/m.test(log)||!log.includes("CP031_RESULT navigation=true collision=true"))throw Error("Godot acceptance failed\n"+log.slice(-5000));
 console.log(JSON.stringify({engine:ver.stdout.trim(),archiveSha256:expected,importPassed:true,labResult:log.split("\n").find(l=>l.includes("CP031_RESULT")),backendMessages:log.split("\n").filter(l=>/Jolt|PhysicsServer3D/.test(l)).slice(0,15),warningLines:log.split("\n").filter(l=>/^WARNING:/.test(l)),exitCode:0}));
}finally{await rm(dir,{recursive:true,force:true})}
