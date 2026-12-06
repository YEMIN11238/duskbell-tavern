import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..");
const game=path.join(root,"game");
const failures=[];
function files(directory){return fs.readdirSync(directory,{withFileTypes:true}).flatMap(entry=>{
  const file=path.join(directory,entry.name);return entry.isDirectory()?files(file):[file];
});}
function resource(relative,label){
  if(typeof relative!=="string"||!relative){failures.push(`Missing resource path: ${label}`);return;}
  const file=path.resolve(game,relative.split(/[?#]/,1)[0]);
  if(!file.startsWith(game+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()||fs.statSync(file).size===0)failures.push(`Missing or empty ${label}: ${relative}`);
}
const scripts=files(game).filter(file=>file.endsWith(".js"));
for(const file of scripts){
  const result=spawnSync(process.execPath,["--check",file],{cwd:root,encoding:"utf8"});
  if(result.status!==0)failures.push(`${path.relative(root,file)}\n${result.stderr||result.error||"Syntax check failed"}`);
}
const html=fs.readFileSync(path.join(game,"index.html"),"utf8");
const entryResources=[...html.matchAll(/<(?:script|link)\b[^>]*(?:src|href)=["']([^"']+)["']/g)].map(match=>match[1]).filter(url=>!/^https?:\/\//.test(url));
for(const entry of entryResources)resource(entry,"entry resource");
const soundManifest=JSON.parse(fs.readFileSync(path.join(game,"audio/sfx/manifest.json"),"utf8"));
const sounds=Object.values(soundManifest.samples||soundManifest).flat();
for(const sample of sounds)resource(sample.startsWith("audio/")?sample:"audio/sfx/"+sample,"sound effect");
const musicCredits=JSON.parse(fs.readFileSync(path.join(game,"audio/music/credits.json"),"utf8"));
for(const track of musicCredits.music||[])resource(track.localFile,"music track");

if(failures.length){console.error(failures.join("\n\n"));process.exit(1);}
console.log(`Syntax: ${scripts.length} JavaScript files. Resources: ${entryResources.length} entry files, ${sounds.length} sound effects, ${(musicCredits.music||[]).length} music tracks.`);
const transactions=spawnSync(process.execPath,["tests/service-verdict.cjs"],{cwd:root,encoding:"utf8"});
if(transactions.status!==0){console.error(transactions.stdout+transactions.stderr);process.exit(transactions.status||1);}
const report=JSON.parse(fs.readFileSync(path.join(root,"tests/.results/service-verdict.json"),"utf8"));
console.log(`Service settlement: ${report.results.length} economy, rating, migration and duplicate-reward checks passed.`);
