import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const source=await readFile(new URL('../assets/nacs-matchrooms-v3.js',import.meta.url),'utf8');
const block=source.slice(source.indexOf('let eloLeagueIndex='),source.indexOf('function eloLeagueCells('));
assert.ok(block.includes('function eloTeamMarkup'));
const stub="const vrsData={teams:[]},proAccounts={},esc=x=>String(x).replaceAll('<','&lt;');";
const exports="\nexport {eloTeamMarkup,eloTeamCache,eloStandingIndex,eloLeagueIndex};export function configure(teams,excluded,historical=[]){eloVerifiedRosters=teams;eloExcludedTeamIds=new Set(excluded);eloHistoricalTeamIds=new Set(historical)}";
const m=await import('data:text/javascript;base64,'+Buffer.from(stub+block+exports).toString('base64'));
const id='11111111-1111-4111-8111-111111111111';
const player={id,nickname:'TestPlayer'};
const team=(id,name)=>({id,name,game:'cs2',url:'https://www.faceit.com/en/teams/'+id});
const set=(teams,history=[],historyChecked=true)=>m.eloTeamCache.set(id,{checkedAt:new Date().toISOString(),complete:true,historyChecked,teams,history});
test('official roster uses its exact league ID, excluding account duplicates and non-roster players',()=>{
 m.configure([{id:'real',name:'Example',division:'Advanced',season:60,source:'https://www.faceit.com/en/teams/real/leagues',checked:'2026-12-24',roster:['TestPlayer']}],['fake']);
 set([team('fake','Example'),team('real','Example')]);
 let a=m.eloTeamMarkup(player);
 assert.match(a[0],/\/real\/leagues/);assert.match(a[1],/Advanced/);assert.doesNotMatch(a[0],/fake/);
 a=m.eloTeamMarkup({...player,nickname:'OtherPlayer'});assert.match(a[0],/Teamless/);
});
test('old account teams and ambiguous name matches cannot become verified affiliations',()=>{
 m.configure([],[]);set([team('a','Wildcard')]);assert.match(m.eloTeamMarkup(player)[0],/Teamless/);
 m.eloStandingIndex.set('example',['Advanced']);m.eloLeagueIndex.set('testplayer',['Advanced']);
 set([team('a','Example'),team('b','Example')]);assert.match(m.eloTeamMarkup(player)[0],/Teamless/);
 set([team('a','Example')]);assert.match(m.eloTeamMarkup(player)[0],/recorded/);
});
test('a failed history lookup is not evidence that a player is teamless',()=>{
 m.configure([],[]);set([team('a','Unknown')],[],false);assert.match(m.eloTeamMarkup(player)[0],/Check delayed/);
});
test('recent exact league match wins over weak historical name evidence',()=>{
 set([team('a','Example'),team('b','Other')],[{teamId:'b',division:'Main',season:59,at:1,event:'ESEA Main S59'}]);assert.match(m.eloTeamMarkup(player)[0],/Other/);
});
test('verified roster dataset contains unique team IDs and valid source links',async()=>{
 const data=JSON.parse(await readFile(new URL('../data/faceit-league-roster-verifications.json',import.meta.url),'utf8'));
 const ids=[...data.teams,...data.nonLeagueIds,...data.historical].map(t=>t.id);
 assert.equal(new Set(ids).size,ids.length);
 for(const t of data.teams){assert.equal(t.source,'https://www.faceit.com/en/teams/'+t.id+'/leagues');assert.equal(t.region,'NA');assert.ok(t.season>=59);assert.ok(t.division);assert.equal(new Set(t.roster.map(n=>n.toLowerCase())).size,t.roster.length)}
});
