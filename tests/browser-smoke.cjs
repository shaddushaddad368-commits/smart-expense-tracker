"use strict";
// Optional browser test: install Playwright locally, then run node tests/browser-smoke.cjs.
const {chromium}=require("playwright");
const assert=require("node:assert/strict");
const http=require("node:http");
const fs=require("node:fs");
const path=require("node:path");
const html=fs.readFileSync(path.join(__dirname,"..","index.html"));
const server=http.createServer((req,res)=>{
  if(req.url==="/"){
    res.writeHead(200,{"content-type":"text/html; charset=utf-8"});
    res.end(html);
  }else{
    res.writeHead(404);
    res.end();
  }
});
const legacyTx=[{id:"v1",description:"Groceries",amount:80,type:"expense",category:"Food",date:"2026-12-20"},{id:"v2",description:"Salary",amount:200,type:"income",category:"Salary",date:"2026-12-01"}];
const legacyBudgets={"2026-12|Food":100};
const K="smartExpenseTracker.v2";
(async()=>{
  await new Promise(r=>server.listen(0,"127.0.0.1",r));
  const url="http://127.0.0.1:"+server.address().port+"/";
  let browser;
  try{
    browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:["--no-sandbox"]});
    const ctx=await browser.newContext({viewport:{width:1440,height:960},acceptDownloads:true});
    const page=await ctx.newPage(),errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    await page.goto(url);
    await page.locator("#month").fill("2026-12");
    await page.locator("#month").dispatchEvent("change");
    assert.equal(await page.locator("#income-total").innerText(),"SAR 0.00");
    await page.evaluate(({legacyTx,legacyBudgets})=>{
      localStorage.setItem("expenseTrackerData",JSON.stringify(legacyTx));
      localStorage.setItem("expenseTrackerBudgets",JSON.stringify(legacyBudgets));
    },{legacyTx,legacyBudgets});
    await page.reload();
    await page.locator("#month").fill("2026-12");
    await page.locator("#month").dispatchEvent("change");
    assert.equal(await page.locator("#income-total").innerText(),"SAR 200.00");
    assert.equal(await page.locator("#expense-total").innerText(),"SAR 80.00");
    assert.match(await page.locator("#budget-list").innerText(),/Approaching limit/);
    assert.equal(await page.evaluate(k=>localStorage.getItem(k),K),null);
    await page.getByRole("button",{name:"Add transaction"}).click();
    await page.locator("#tx-amount").fill("20");
    await page.locator("#tx-category").fill("Food");
    await page.locator("#tx-description").fill("Lunch");
    await page.locator("#tx-date").fill("2026-12-21");
    await page.getByRole("button",{name:"Save transaction"}).click();
    assert.equal(await page.locator("#expense-total").innerText(),"SAR 100.00");
    assert.match(await page.locator("#budget-list").innerText(),/Limit reached/);
    assert.equal(await page.evaluate(()=>localStorage.getItem("expenseTrackerData")),JSON.stringify(legacyTx));
    await page.locator("#search").fill("Lunch");
    assert.equal(await page.locator("#transaction-rows tr").count(),1);
    await page.getByRole("button",{name:"Edit",exact:true}).first().click();
    await page.locator("#tx-amount").fill("10");
    await page.getByRole("button",{name:"Save changes"}).click();
    assert.equal(await page.locator("#expense-total").innerText(),"SAR 90.00");
    await page.locator("#filter-type").selectOption("income");
    assert.equal(await page.locator("#transaction-rows tr").count(),1);
    let downloadPromise=page.waitForEvent("download");
    await page.locator("#csv-export").click();
    let dl=await downloadPromise;
    assert.equal(dl.suggestedFilename(),"expenses-2026-12.csv");
    let csv=fs.readFileSync(await dl.path(),"utf8");
    assert.match(csv,/Lunch/);
    assert.match(csv,/Salary/);
    downloadPromise=page.waitForEvent("download");
    await page.locator("#json-export").click();
    dl=await downloadPromise;
    const backup=fs.readFileSync(await dl.path());
    assert.equal(JSON.parse(backup).transactions.length,3);
    assert.equal(JSON.parse(backup).budgets.length,1);
    await page.locator("#clear-filters").click();
    await page.locator("#transaction-rows tr").filter({hasText:"Lunch"}).getByRole("button",{name:"Delete"}).click();
    await page.locator("#dialog-confirm").click();
    assert.equal(await page.locator("#expense-total").innerText(),"SAR 80.00");
    await page.locator("#budget-list").getByRole("button",{name:"Edit"}).click();
    await page.locator("#budget-amount").fill("200");
    await page.locator("#save-budget").click();
    assert.match(await page.locator("#budget-list").innerText(),/On track/);
    await page.locator("#restore-file").setInputFiles({name:"bad.json",mimeType:"application/json",buffer:Buffer.from('{"transactions":[]}')});
    await page.waitForFunction(()=>document.querySelector("#data-feedback").textContent.includes("Restore failed"));
    assert.equal(await page.locator("#expense-total").innerText(),"SAR 80.00");
    await page.locator("#restore-file").setInputFiles({name:"backup.json",mimeType:"application/json",buffer:backup});
    await page.locator("#dialog-cancel").click();
    assert.equal(await page.locator("#expense-total").innerText(),"SAR 80.00");
    await page.locator("#restore-file").setInputFiles({name:"backup.json",mimeType:"application/json",buffer:backup});
    await page.locator("#dialog-confirm").click();
    assert.equal(await page.locator("#expense-total").innerText(),"SAR 90.00");
    assert.match(await page.locator("#budget-list").innerText(),/Approaching limit/);
    await page.reload();
    await page.locator("#month").fill("2026-12");
    await page.locator("#month").dispatchEvent("change");
    assert.equal(await page.locator("#expense-total").innerText(),"SAR 90.00");
    await page.locator("#show-transaction").click();
    await page.locator("#tx-amount").fill("5");
    await page.locator("#tx-category").fill("<img src=x onerror=alert(1)>");
    await page.locator("#tx-date").fill("2026-12-22");
    await page.locator("#save-transaction").click();
    assert.equal(await page.locator("#transaction-rows img").count(),0);
    if(process.env.CAPTURE_DIR)await page.screenshot({path:path.join(process.env.CAPTURE_DIR,"tracker-desktop.png"),fullPage:true});
    for(const width of [390,320,768,1024]){
      await page.setViewportSize({width,height:844});
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1),"Horizontal overflow at "+width);
    }
    await page.setViewportSize({width:390,height:844});
    await page.evaluate(()=>scrollTo(0,0));
    if(process.env.CAPTURE_DIR)await page.screenshot({path:path.join(process.env.CAPTURE_DIR,"tracker-mobile.png"),fullPage:true});
    const other=await ctx.newPage();
    await other.goto(url);
    await other.locator("#currency").selectOption("USD");
    await page.waitForFunction(()=>document.querySelector("#storage-text").textContent.includes("another tab"));
    assert.ok(await page.locator("#show-transaction").isDisabled());
    await ctx.close();
    const blocked=await browser.newContext();
    const b=await blocked.newPage();
    await b.goto(url);
    await b.evaluate(()=>localStorage.setItem("expenseTrackerData","bad"));
    await b.reload();
    assert.match(await b.locator("#storage-text").innerText(),/could not be loaded safely/);
    assert.ok(await b.locator("#show-transaction").isDisabled());
    assert.equal(await b.evaluate(()=>localStorage.getItem("expenseTrackerData")),"bad");
    await b.locator("#restore-file").setInputFiles({name:"v1.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify({version:1,transactions:legacyTx,budgets:legacyBudgets}))});
    await b.locator("#dialog-confirm").click();
    assert.equal(await b.evaluate(()=>localStorage.getItem("expenseTrackerData")),"bad");
    assert.equal(await b.evaluate(k=>JSON.parse(localStorage.getItem(k)).budgets.length,K),1);
    assert.deepEqual(errors,[]);
    console.log("Browser smoke checks passed: migration, CRUD, filters, budgets, downloads, import/cancel/reject, persistence, XSS text rendering, overflow at 320/390/768/1024px, cross-tab protection, raw legacy retention and v1 restore.");
  }finally{
    if(browser)await browser.close();
    server.close();
  }
})().catch(e=>{
  console.error(e);
  process.exitCode=1;
});
