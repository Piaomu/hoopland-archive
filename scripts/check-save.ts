// Non-publishing compatibility check. Never changes inbox, snapshots, extracts, or data/.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import assert from 'node:assert/strict';
import { parseSave } from '../ingest/parse-save.js';
import { mergeAll } from '../ingest/merge.js';
const input=process.argv[2];
if(!input) throw new Error('usage: npm run check-save -- <save> [baseline.json.gz]');
const cfg=JSON.parse(fs.readFileSync(new URL('../archive.config.json',import.meta.url),'utf8'));
const read=(f:string)=>{let b=fs.readFileSync(f);if(b[0]===31&&b[1]===139)b=zlib.gunzipSync(b);return JSON.parse(b.toString('utf8'));};
const raw=read(input), ex=parseSave(raw), L=raw.seasonLeagues?.[0]??raw;
assert(Number.isInteger(ex.snapshotYear));assert(ex.teams.length>0);assert(ex.players.length>0);
assert.equal(ex.teams.length,L.teams.length);
assert.equal(ex.detail.games.length,L.season.schedule.reduce((n:number,d:any)=>n+(d.results?.length??0),0));
assert.equal(ex.detail.transactions.length,L.season.news.filter((n:any)=>n.type!==0).length);
const ids=new Set(L.teams.flatMap((t:any)=>t.roster??[]).concat(L.freeAgents??[],L.hallOfFame??[],L.retirees??[]).map((p:any)=>p.id));
assert.equal(ex.players.length,ids.size);
function finite(v:any,p='extract'){if(typeof v==='number')assert(Number.isFinite(v),p);else if(v&&typeof v==='object')for(const [k,x]of Object.entries(v))finite(x,p+'.'+k);}
finite(ex);
for(const t of ex.teams){const r=L.teams.find((x:any)=>x.id===t.id);assert.equal(t.seasons.length,r.season.length);for(const s of t.seasons){const rs=r.season.find((x:any)=>x.yr===s.yr).seasonStats;assert.equal(s.PTS,rs.PTS);assert.equal(s.W,rs.W);assert.equal(s.L,rs.L);}}
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'hoopland-check-'));
const extracts=path.join(tmp,'extracts');fs.mkdirSync(extracts);
for(const name of fs.readdirSync(cfg.extracts).filter((n:string)=>n.endsWith('.json')))fs.copyFileSync(path.join(cfg.extracts,name),path.join(extracts,name));
fs.writeFileSync(path.join(extracts,`${ex.league.shortName}_${ex.snapshotYear}.json`),JSON.stringify(ex));
const merged=mergeAll(extracts,path.join(tmp,'data'));
const season=read(path.join(tmp,'data/seasons',`${ex.snapshotYear}.json`));
assert.equal(season.standings.length,ex.teams.filter(t=>t.seasons.some(s=>s.yr===ex.snapshotYear)).length);
assert.equal(season.detail.games.length,ex.detail.games.length);finite(season);
function shape(v:any,p='',m=new Map<string,Set<string>>()) {const t=v===null?'null':Array.isArray(v)?'array':typeof v;if(!m.has(p))m.set(p,new Set());m.get(p)!.add(t);if(Array.isArray(v))for(const x of v)shape(x,p+'[]',m);else if(v&&typeof v==='object')for(const[k,x]of Object.entries(v))if(k!=='currentGame'&&k!=='starTeams')shape(x,p?p+'.'+k:k,m);return m;}
const baseline=process.argv[3];const diffs:any[]=[];
if(baseline){const prev=read(baseline);const before=prev.seasonLeagues??[prev],after=raw.seasonLeagues??[raw];for(let i=0;i<after.length;i++){const a=shape(before[i]),b=shape(after[i]);diffs.push({league:i,from:before[i]?.meta?.buildVersion,to:after[i].meta?.buildVersion,added:[...b.keys()].filter(p=>!a.has(p)),absent:[...a.keys()].filter(p=>!b.has(p)),newTypes:[...b].filter(([p,t])=>a.has(p)&&[...t].some(x=>!a.get(p)!.has(x))).map(([p,t])=>({path:p,before:[...a.get(p)!],after:[...t]}))});}}
const report={compatible:true,input:path.resolve(input),snapshotYear:ex.snapshotYear,buildVersion:ex.buildVersion,phase:ex.snapshotPhase,complete:ex.detail.complete,teams:ex.teams.length,players:ex.players.length,coaches:ex.coaches.length,games:ex.detail.games.length,transactions:ex.detail.transactions.length,unknownEvents:[...new Set(ex.detail.transactions.filter(t=>t.kind==='unknown').map(t=>t.type))],mergedSeasons:merged.years.length,mergedSnapshots:merged.snapshots.length,champion:season.champion,sandbox:tmp,diffs};
fs.writeFileSync(path.join(tmp,'report.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
