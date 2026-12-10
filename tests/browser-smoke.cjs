/* Optional real browser smoke. Requires locally installed playwright + Chromium. NOT yet executed. */
const {chromium}=require('playwright');
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{const browser=await chromium.launch({headless:true});try{
const page=await browser.newPage({offline:true,viewport:{width:430,height:932}});const errors=[];page.on('pageerror',e=>errors.push(String(e)));
const url=p=>pathToFileURL(path.resolve(__dirname,'..',p)).href;
await page.goto(url('standalone.html'));
const select=async(id,v)=>page.locator('#'+id).selectOption(v),fill=async(id,v)=>page.locator('#'+id).fill(v);
for(const [id,v] of Object.entries({qaSetting:'OPD',qaWorkflow:'maintenance',qaStability:'stable',qaMedReview:'none',indicationSelect:'af',bleedingStatus:'none',highBleedingRisk:'false',missedDoses:'0',drugInteraction:'none',dietChange:'none',allowHalfTabs:'true',dispenseMode:'bulk'}))await select(id,v);
for(const [id,v] of Object.entries({currentINR:'2.5',currentWeeklyDose:'21',targetWeeklyDose:'21',customMinINR:'2',customMaxINR:'3',qaPrevious:'2.4',qaInterval:'14',startDate:'2026-12-14',followUpDate:'2027-01-11'}))await fill(id,v);
for(const chk of await page.locator('.strength-chk').all()){if(await chk.getAttribute('value')==='3')await chk.check();else await chk.uncheck();}
await page.locator('#qaConfirmed').check();await page.locator('#calculateBtn').click();assert.ok(await page.locator('#selectedRegimenDetails').isVisible());
await fill('currentINR','4.5');assert.ok(!(await page.locator('#qaConfirmed').isChecked()));assert.ok(!(await page.locator('#selectedRegimenDetails').isVisible()));
await page.locator('#calculateBtn').click();assert.ok(!(await page.locator('#selectedRegimenDetails').isVisible()));assert.ok(await page.locator('#printHeaderBtn').isDisabled());assert.ok(await page.locator('#copyEMRBtn').isDisabled());
await page.locator('[data-tab="tab-ttr"]').click();await page.locator('#loadSampleTTRBtn').click();assert.match(await page.locator('#ttrScoreDisplay').innerText(),/%/);
await page.goto(url('standalone-review.html'));await page.locator('#sample').click();await page.locator('#reviewForm button[type="submit"]').click();assert.match(await page.locator('#route').innerText(),/ISOLATED/);
await page.locator('#workflow').selectOption('procedure');assert.ok(await page.locator('#advancedPanel').isVisible());assert.equal(await page.locator('#advancedFields input').count(),6);
await page.locator('#bleeding').selectOption('major');await page.locator('#reviewForm button[type="submit"]').click();assert.match(await page.locator('#route').innerText(),/EMERGENCY/);assert.deepEqual(errors,[]);
console.log('Browser smoke passed');}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
