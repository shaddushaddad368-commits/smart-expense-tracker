"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const html=fs.readFileSync(path.join(__dirname,"..","index.html"),"utf8");
const script=html.match(/<script id="tracker-core">([\s\S]*?)<\/script>/);
assert.ok(script,"Core script is present");
vm.runInThisContext(script[1],{filename:"tracker-core.js"});
const C=globalThis.TrackerCore;
const M="2026-12";
const LEGACY_TX=[{id:"old-1",description:"Groceries",amount:80,type:"expense",category:"Food",date:M+"-20"},{description:"Salary",amount:"200.00",type:"income",category:"Salary",date:M+"-01"},{id:"old-other",description:"Bus",amount:20,type:"expense",category:"Transport",date:"2026-11-30"}];
const LEGACY_BUDGETS={[M+"|Food"]:100,"2026-11|Transport":"50.00"};
function store(seed={}){
  const data=new Map(Object.entries(seed));
  return {data,writes:[],getItem(k){
    return data.has(k)?data.get(k):null;
  },setItem(k,v){
    this.writes.push(k);
    data.set(k,v);
  }};
}
function legacyStore(){
  return store({[C.LEGACY_TX]:JSON.stringify(LEGACY_TX),[C.LEGACY_BUDGET]:JSON.stringify(LEGACY_BUDGETS)});
}
function migrated(){
  return C.load(legacyStore()).state;
}
test("fresh storage is SAR and startup makes no writes",()=>{
  const st=store(),l=C.load(st);
  assert.equal(l.mode,"new");
  assert.equal(l.state.currency,"SAR");
  assert.deepEqual(l.state.transactions,[]);
  assert.deepEqual(st.writes,[]);
});
test("exact version 1 migration preserves both original keys and all months",()=>{
  const st=legacyStore(),old=[...st.data],l=C.load(st);
  assert.equal(l.mode,"legacy");
  assert.equal(l.state.transactions.length,3);
  assert.equal(l.state.budgets.length,2);
  assert.equal(l.state.transactions[0].amountMinor,8000);
  assert.ok(l.state.transactions[1].id);
  assert.deepEqual([...st.data],old);
  assert.deepEqual(st.writes,[]);
  const saved=C.commit(st,l.raw,l.state);
  assert.equal(saved.mode,"current");
  assert.deepEqual(st.writes,[C.KEY]);
  for(const [key,value] of old)assert.equal(st.getItem(key),value);
  assert.deepEqual(C.load(st).state,saved.state);
});
test("malformed storage is blocked, not reset",()=>{
  for(const raw of ["{broken",JSON.stringify([{...LEGACY_TX[0],date:"2026-02-30"}]),JSON.stringify([{...LEGACY_TX[0],amount:0}])]){
    const st=store({[C.LEGACY_TX]:raw});
    assert.equal(C.load(st).mode,"blocked");
    assert.equal(st.getItem(C.LEGACY_TX),raw);
    assert.deepEqual(st.writes,[]);
  }
});
test("malformed legacy budget blocks all migration without losing good transactions",()=>{
  const st=legacyStore();
  st.data.set(C.LEGACY_BUDGET,'{"2026-13|Food":100}');
  assert.equal(C.load(st).mode,"blocked");
  assert.deepEqual(st.writes,[]);
});
test("unreadable current snapshot is not replaced with legacy data automatically",()=>{
  const st=legacyStore();
  st.data.set(C.KEY,"{bad");
  assert.equal(C.load(st).mode,"blocked");
  assert.equal(st.getItem(C.KEY),"{bad");
});
test("legacy id collisions repaired without dropping rows",()=>{
  const s=C.legacy([LEGACY_TX[0],LEGACY_TX[0],{...LEGACY_TX[0],id:null}],{});
  assert.equal(new Set(s.transactions.map(t=>t.id)).size,3);
});
test("calendar dates and month navigation",()=>{
  assert.equal(C.date("2024-02-29"),"2024-02-29");
  for(const d of ["2023-02-29","2026-13-01","2026-00-12","2026-04-31","0000-01-01","2026-01-00","2026-1-1"])assert.throws(()=>C.date(d));
  assert.equal(C.nextMonth("2026-12",1),"2027-01");
  assert.equal(C.nextMonth("2026-01",-1),"2025-12");
});
test("precise positive decimal amounts",()=>{
  assert.equal(C.minor("80.01"),8001);
  assert.equal(C.minor(0.29),29);
  for(const n of [null,0,-1,NaN,Infinity,"1e3","1.001",0.001,1e10,""])assert.throws(()=>C.minor(n));
});
test("monthly totals, breakdown and filtering month",()=>{
  const s=C.summary(migrated(),M);
  assert.equal(s.income,20000);
  assert.equal(s.expense,8000);
  assert.equal(s.balance,12000);
  assert.deepEqual(s.categories,[{category:"Food",amountMinor:8000}]);
  assert.equal(C.matching(migrated(),"2026-11").length,1);
});
test("budget warning thresholds and income excluded",()=>{
  for(const [amount,status] of [[79.99,"good"],[80,"warn"],[99.99,"warn"],[100,"over"],[120,"over"]]){
    const s=C.legacy([{...LEGACY_TX[0],amount},{...LEGACY_TX[1],category:"Food"}],LEGACY_BUDGETS);
    const b=C.budgetInfo(s,M)[0];
    assert.equal(b.status,status);
    assert.equal(b.spent,C.minor(amount));
  }
});
test("v1 and v2 backups restore both collections and currency",()=>{
  const s=C.decodeBackup({version:1,exportedAt:"2026-12-20T00:00:00Z",transactions:LEGACY_TX,budgets:LEGACY_BUDGETS});
  assert.deepEqual(s,migrated());
  const input={...s,currency:"USD"};
  assert.deepEqual(C.decodeBackup(JSON.parse(JSON.stringify(C.backup(input)))),input);
});
test("recovery file only restores a valid v2 snapshot, never silently stale legacy",()=>{
  const s=migrated();
  assert.deepEqual(C.decodeBackup(C.recovery({rawCurrent:JSON.stringify(s),rawTx:null,rawBudget:null})),s);
  assert.throws(()=>C.decodeBackup(C.recovery({rawCurrent:null,rawTx:"[]",rawBudget:"{}"})));
});
test("invalid backup is rejected without mutating existing data",()=>{
  const original=migrated();
  const copy=JSON.stringify(original);
  for(const input of [null,[],{}, {version:9,transactions:[],budgets:{}},{version:1,transactions:[]},{version:1,transactions:[{...LEGACY_TX[0],amount:-1}],budgets:{}},{version:1,transactions:[],budgets:{[M+"|Food"]:-20}},{...original,schemaVersion:99},{...original,transactions:[original.transactions[0],original.transactions[0]]},{...original,budgets:[original.budgets[0],original.budgets[0]]}])assert.throws(()=>C.decodeBackup(input));
  assert.equal(JSON.stringify(original),copy);
});
test("CSV includes entire selected month and escapes quotes/newline/formulas",()=>{
  const s=C.legacy([{...LEGACY_TX[0],description:'=SUM(1,2)',category:'Food, "fresh"',notes:"line 1\nline 2"},...LEGACY_TX.slice(1)],LEGACY_BUDGETS);
  const csv=C.csvText(s,M);
  assert.ok(csv.startsWith("\ufeff"));
  assert.ok(csv.includes('"Food, ""fresh"""'));
  assert.ok(csv.includes('"\'=SUM(1,2)"'));
  assert.ok(csv.includes('"line 1\nline 2"'));
  assert.ok(csv.includes('"80.00","SAR"'));
  assert.ok(!csv.includes("2026-11-30"));
});
test("failed unified storage write leaves last saved data untouched",()=>{
  const st=legacyStore(),l=C.load(st),saved=C.commit(st,l.raw,l.state);
  const before=st.getItem(C.KEY);
  st.setItem=()=>{
    throw Error("Quota exceeded");
  };
  assert.throws(()=>C.commit(st,saved.raw,{...saved.state,transactions:[]}));
  assert.equal(st.getItem(C.KEY),before);
});
test("concurrent changes reject stale write",()=>{
  const st=legacyStore(),first=C.load(st),other=C.commit(st,first.raw,first.state);
  assert.throws(()=>C.commit(st,first.raw,C.empty()),/another tab/);
  assert.equal(st.getItem(C.KEY),other.raw.rawCurrent);
});
test("blocked current data is preserved before an explicit restore",()=>{
  const st=store({[C.KEY]:"broken"}),l=C.load(st);
  C.commit(st,l.raw,migrated(),{preserveCurrent:true});
  const recovered=[...st.data].filter(([k])=>k.startsWith(C.KEY+".recovery."));
  assert.equal(recovered.length,1);
  assert.equal(recovered[0][1],"broken");
  assert.equal(C.load(st).mode,"current");
});
test("storage denial yields blocked mode without throwing to UI",()=>{
  const st={getItem(){
    throw Error("Denied");
  }};
  assert.equal(C.load(st).mode,"blocked");
});
test("restoring keeps one independent, downloadable undo point across regular edits",()=>{
  const st=legacyStore(), old=C.load(st), next=C.empty();
  const result=C.commit(st,old.raw,next,{restore:true,previous:old.state});
  assert.deepEqual(C.previous(result.raw),old.state);
  const edit=C.commit(st,result.raw,{...next,currency:"USD"});
  assert.deepEqual(C.previous(edit.raw),old.state);
  assert.equal("beforeRestore" in C.backup(edit.state),false);
  assert.deepEqual(C.decodeBackup(C.backup(C.previous(edit.raw))),old.state);
});
test("an invalid import cannot masquerade as a complete backup",()=>{
  const good={version:1,transactions:LEGACY_TX,budgets:LEGACY_BUDGETS};
  for(const budgets of [[],null,{"2026-01:Food":5},{"2026-01|Food":true}])
    assert.throws(()=>C.decodeBackup({...good,budgets}));
  assert.throws(()=>C.decodeBackup({...migrated(),currency:undefined}));
  assert.throws(()=>C.minor(1.0000001));
});
test("failed restore with undo point leaves the earlier snapshot intact",()=>{
  const st=legacyStore(), old=C.load(st), original=C.commit(st,old.raw,old.state);
  st.setItem=()=>{
    throw Error("quota");
  };
  assert.throws(()=>C.commit(st,original.raw,C.empty(),{restore:true,previous:old.state}));
  assert.deepEqual(C.load(st).state,old.state);
});
