"use strict";
// A deliberately small DOM mock exercises real event handlers in Node.
// This is not a substitute for real browser, CSS, accessibility or Safari testing.
const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const html=fs.readFileSync(path.join(__dirname,"..","index.html"),"utf8");
function environment(seed={}){
  class E{
    constructor(tag="div"){
    this.tagName=tag.toUpperCase();
    this.value="";
    this.children=[];
    this.listeners={};
    this.style={};
    this.hidden=false;
    this.disabled=false;
    this._text="";
    this.classList={toggle:()=>{}};
  }
    set textContent(v){
    this._text=String(v);
    this.children=[];
  }
    get textContent(){
    return this._text+this.children.map(e=>e.textContent||"").join("");
  }
    get options(){
    return this.children;
  }
    append(...e){
    this.children.push(...e);
  }
    replaceChildren(...e){
    this.children=e;
    this._text="";
  }
    setAttribute(){}
    addEventListener(k,f){
    this.listeners[k]=f;
  }
    scrollIntoView(){}
    focus(){}
    reset(){}
    showModal(){
    this.open=true;
  }
    close(){
    this.open=false;
    if(this.listeners.close)this.listeners.close();
  }
    click(){
    if(this.onclick)this.onclick();
  }
    remove(){}
   }
  const elements=new Map();
  for(const match of html.matchAll(/<([a-z][\w-]*)\b[^>]*\bid="([^"]+)"[^>]*>/gi)){
    const e=new E(match[1]);
    e.hidden=/\bhidden\b/.test(match[0]);
    elements.set(match[2],e);
  }
  const $=k=>{
    assert.ok(elements.has(k),"Missing element: "+k);
    return elements.get(k);
  };
  $("tx-type").value="expense";
  $("sort").value="newest";
  const data=new Map(Object.entries(seed));
  const shared={document:{getElementById:$,createElement:t=>new E(t),body:new E("body")},localStorage:{getItem:k=>data.has(k)?data.get(k):null,setItem:(k,v)=>data.set(k,v)},confirm:()=>true,addEventListener:()=>{},location:{reload(){}},setTimeout(){},crypto:require("node:crypto"),console,Intl,Date,Map,Set,Blob,URL};
  shared.window=shared;
  vm.createContext(shared);
  for(const m of html.matchAll(/<script(?:[^>]*)>([\s\S]*?)<\/script>/g))vm.runInContext(m[1],shared);
  return {$,data,shared};
}
const submit=e=>e.listeners.submit({preventDefault(){}});
test("UI initialization, CRUD, budget and filters with mock DOM",()=>{
  const {$,data,shared}=environment();
  const K=shared.TrackerCore.KEY;
  $("month").value="2026-12";
  $("month").listeners.change();
  assert.equal($("income-total").textContent,"SAR 0.00");
  $("show-transaction").click();
  $("tx-amount").value="80";
  $("tx-category").value="Food";
  $("tx-date").value="2026-12-20";
  $("tx-description").value="Lunch";
  submit($("transaction-form"));
  assert.equal($("expense-total").textContent,"SAR 80.00");
  $("show-budget").click();
  $("budget-category").value="Food";
  $("budget-amount").value="100";
  submit($("budget-form"));
  assert.match($("budget-list").textContent,/Approaching limit/);
  $("search").value="no match";
  $("search").listeners.input();
  assert.equal($("transaction-rows").children.length,0);
  $("clear-filters").click();
  const row=$("transaction-rows").children[0];
  row.children[4].children[0].children[0].click();
  $("tx-amount").value="100";
  submit($("transaction-form"));
  assert.match($("budget-list").textContent,/Limit reached/);
  $("transaction-rows").children[0].children[4].children[0].children[1].click();
  $("dialog-confirm").click();
  assert.equal($("expense-total").textContent,"SAR 0.00");
  const final=JSON.parse(data.get(K));
  assert.equal(final.transactions.length,0);
  assert.equal(final.budgets.length,1);
  assert.equal(data.has("expenseTrackerData"),false);
});
test("UI renders migration and blocks malformed storage without rewriting",()=>{
  const t=JSON.stringify([{id:"a",description:"Food",amount:10,type:"expense",category:"Food",date:"2026-12-01"}]),b=JSON.stringify({"2026-12|Food":20});
  const { $,data }=environment({expenseTrackerData:t,expenseTrackerBudgets:b});
  $("month").value="2026-12";
  $("month").listeners.change();
  assert.equal($("expense-total").textContent,"SAR 10.00");
  assert.equal(data.get("expenseTrackerData"),t);
  assert.equal(data.get("expenseTrackerBudgets"),b);
  assert.equal(data.has("smartExpenseTracker.v2"),false);
  const bad=environment({expenseTrackerData:"malformed"});
  assert.ok(bad.$("show-transaction").disabled);
  assert.equal(bad.$("expense-total").textContent,"Unavailable");
  assert.equal(bad.data.get("expenseTrackerData"),"malformed");
});
test("file selection, preview, cancellation, confirmation and undo availability",async()=>{
  const {$,data,shared}=environment();
  shared.FileReader=class{readAsText(file){
    this.result=file.contents;
    this.onload();
  }};
  const choose=contents=>$("restore-file").listeners.change({target:{files:[{size:contents.length,contents}]}});
  const backup=JSON.stringify({version:1,transactions:[{type:"expense",amount:10,category:"Food",description:"Test",date:"2024-05-15"}],budgets:{"2024-05|Food":20}});
  await choose(backup);
  assert.match($("restore-preview").textContent,/2024-05/);
  $("dialog-cancel").click();
  assert.equal(data.size,0);
  await choose(backup);
  $("dialog-confirm").click();
  assert.equal($("month").value,"2024-05");
  assert.equal($("expense-total").textContent,"SAR 10.00");
  assert.match($("budget-list").textContent,/SAR 20.00/);
  const before=data.get(shared.TrackerCore.KEY);
  await choose("broken");
  assert.equal(data.get(shared.TrackerCore.KEY),before);
  await choose(JSON.stringify({version:1,transactions:[],budgets:{}}));
  assert.match($("restore-preview").textContent,/EMPTY BACKUP/);
  $("dialog-confirm").click();
  assert.equal($("previous").hidden,false);
  assert.deepEqual(JSON.parse(data.get(shared.TrackerCore.KEY)).beforeRestore,JSON.parse(before));
});
