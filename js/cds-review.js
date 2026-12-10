/* Independent QA screening dictionary; not comprehensive or PTC-approved. */
const INTERACTION_SOURCE="https://prod.health.ucsd.edu/for-health-care-professionals/anticoagulation-guidelines/warfarin/drug-interactions/";
const INTERACTION_ENTRIES=[
 [
  "Amiodarone",
  [
   "amiodarone",
   "cordarone"
  ],
  "rise",
  "Delayed and prolonged effect"
 ],
 [
  "Trimethoprim/sulfamethoxazole",
  [
   "trimethoprim",
   "sulfamethoxazole",
   "cotrimoxazole",
   "co-trimoxazole",
   "co trimoxazole",
   "bactrim",
   "septra",
   "tmp-smx",
   "tmp/smx"
  ],
  "rise",
  "Verify combination and course"
 ],
 [
  "Metronidazole",
  [
   "metronidazole",
   "flagyl"
  ],
  "rise"
 ],
 [
  "Fluconazole",
  [
   "fluconazole",
   "diflucan"
  ],
  "rise"
 ],
 [
  "Rifampicin",
  [
   "rifampicin",
   "rifampin"
  ],
  "fall"
 ],
 [
  "Carbamazepine",
  [
   "carbamazepine",
   "tegretol"
  ],
  "fall"
 ],
 [
  "Phenytoin",
  [
   "phenytoin",
   "dilantin"
  ],
  "variable"
 ],
 [
  "Capecitabine",
  [
   "capecitabine",
   "xeloda"
  ],
  "rise"
 ],
 [
  "Bosentan",
  [
   "bosentan",
   "tracleer"
  ],
  "fall"
 ],
 [
  "Dicloxacillin",
  [
   "dicloxacillin"
  ],
  "fall"
 ],
 [
  "Doxycycline",
  [
   "doxycycline"
  ],
  "rise"
 ],
 [
  "Mercaptopurine",
  [
   "mercaptopurine",
   "6-mp"
  ],
  "fall"
 ],
 [
  "Ciprofloxacin",
  [
   "ciprofloxacin",
   "cipro"
  ],
  "rise"
 ],
 [
  "Levofloxacin",
  [
   "levofloxacin",
   "levaquin"
  ],
  "rise"
 ],
 [
  "Acetaminophen",
  [
   "acetaminophen",
   "paracetamol",
   "apap"
  ],
  "rise",
  "Depends on exposure; confirm dose and duration"
 ],
 [
  "Fenofibrate",
  [
   "fenofibrate"
  ],
  "rise"
 ],
 [
  "Gemfibrozil",
  [
   "gemfibrozil"
  ],
  "rise"
 ],
 [
  "Levothyroxine",
  [
   "levothyroxine",
   "eltroxin",
   "euthyrox"
  ],
  "rise",
  "Review thyroid status and changes"
 ],
 [
  "Testosterone",
  [
   "testosterone"
  ],
  "rise"
 ],
 [
  "Aspirin",
  [
   "aspirin",
   "asa"
  ],
  "bleeding"
 ],
 [
  "Clopidogrel",
  [
   "clopidogrel",
   "plavix"
  ],
  "bleeding"
 ],
 [
  "Ticagrelor",
  [
   "ticagrelor",
   "brilinta"
  ],
  "bleeding"
 ],
 [
  "Prasugrel",
  [
   "prasugrel"
  ],
  "bleeding"
 ],
 [
  "Ibuprofen",
  [
   "ibuprofen"
  ],
  "bleeding"
 ],
 [
  "Naproxen",
  [
   "naproxen"
  ],
  "bleeding"
 ],
 [
  "Diclofenac",
  [
   "diclofenac"
  ],
  "bleeding"
 ],
 [
  "Celecoxib",
  [
   "celecoxib"
  ],
  "bleeding"
 ],
 [
  "Meloxicam",
  [
   "meloxicam"
  ],
  "bleeding"
 ],
 [
  "Ketorolac",
  [
   "ketorolac"
  ],
  "bleeding"
 ],
 [
  "Heparin",
  [
   "heparin",
   "unfractionated heparin"
  ],
  "bleeding"
 ],
 [
  "Enoxaparin",
  [
   "enoxaparin",
   "clexane"
  ],
  "bleeding"
 ],
 [
  "Apixaban",
  [
   "apixaban",
   "eliquis"
  ],
  "bleeding"
 ],
 [
  "Rivaroxaban",
  [
   "rivaroxaban",
   "xarelto"
  ],
  "bleeding"
 ],
 [
  "Dabigatran",
  [
   "dabigatran",
   "pradaxa"
  ],
  "bleeding"
 ],
 [
  "Edoxaban",
  [
   "edoxaban"
  ],
  "bleeding"
 ],
 [
  "Prednisolone",
  [
   "prednisolone",
   "prednisone"
  ],
  "bleeding",
  "Review concomitant therapy"
 ],
 [
  "Fish oil",
  [
   "fish oil",
   "omega-3",
   "omega 3"
  ],
  "bleeding"
 ],
 [
  "Vitamin E",
  [
   "vitamin e"
  ],
  "bleeding"
 ]
];
const ADVANCED_REFS={"initiation":"https://sps.nhs.uk/monitorings/warfarin-monitoring/","reversal":"https://www.acc.org/latest-in-cardiology/ten-points-to-remember/2020/07/10/11/26/2020-acc-expert-consensus-decision-pathway-on-bleeding","procedure":"https://pubmed.ncbi.nlm.nih.gov/35964704/"};
const ADVANCED_CHECKLIST={"initiation":[["indication","Indication and prescribed target INR confirmed"],["baseline","Baseline INR, CBC, renal and hepatic tests reviewed"],["sensitivity","Age, weight, nutrition, pregnancy and sensitivity factors reviewed"],["medication","Medication reconciliation and contraindications reviewed"],["overlap","Need for parenteral overlap reviewed by responsible clinician"],["monitor","Monitoring responsibility and follow-up confirmed"]],"reversal":[["bleed","Bleeding site, severity, hemodynamic status assessed"],["labs","INR, CBC and other relevant labs reviewed without delaying emergency care"],["lastDose","Last warfarin dose and concurrent medication reviewed"],["local","Local emergency/reversal protocol and product availability checked"],["monitor","Reassessment, source control and monitoring responsibility confirmed"],["restart","Restart decision referred to responsible clinician"]],"procedure":[["urgency","Procedure type, urgency, date and bleeding risk reviewed"],["thrombosis","Indication, valve type and thromboembolic history reviewed"],["labs","INR, renal function and concurrent medication reviewed"],["interrupt","Interruption versus continuation reviewed with procedure team"],["bridge","Bridging need explicitly reviewed; not assumed from indication"],["restart","Post-procedure hemostasis, restart and monitoring responsibility reviewed"]]};
function screenMedications(raw){
 const dict=INTERACTION_ENTRIES;
 return String(raw||"").normalize("NFKC").split(/\r?\n/).map(s=>s.trim()).filter(Boolean).map(line=>{
 const m=line.match(/^(start|stop|chronic|changed|unknown)\s*:\s*/i), status=m?m[1].toLowerCase():"unknown",name=m?line.slice(m[0].length):line;
 const ambiguous=/\b(?:no|not|denies|allergy|allergic|history|hold|held|discontinued|or)\b|[?;]|\b(?:start|stop|chronic|changed|unknown)\s*:/i.test(name);
 const hits=dict.filter(d=>d[1].some(alias=>new RegExp("(^|[^a-z0-9])"+alias.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")+"(?=$|[^a-z0-9])","i").test(name))).map(d=>{
 const effect={rise:"INR may increase during exposure",fall:"INR may decrease during exposure",variable:"Variable INR effect",bleeding:"Additional bleeding risk, not necessarily reflected in INR"}[d[2]];
 const temporal=status==="stop"?"Review residual effect and possible change after stopping; timing varies.":status==="start"||status==="changed"?"Review change and monitoring needs.":status==="chronic"?"Verify continued exposure and prior monitoring.":"Confirm timing and actual exposure.";
 return {drug:d[0],effect,temporal,note:d[3]||"Verify product, route, dose and duration",source:INTERACTION_SOURCE,reviewStatus:"unvalidated screening"};
 });
 return {line,status:ambiguous?"unknown":status,hits,ambiguous:ambiguous||hits.length>1};
 });
}
function advancedReview(workflow,checks,bleeding){
 const list=ADVANCED_CHECKLIST[workflow]||[];
 const missing=list.filter(([key])=>checks?.[key]!==true).map(([,label])=>label);
 return {workflow,emergency:bleeding==="major",missing,complete:list.length>0&&!missing.length,source:ADVANCED_REFS[workflow]||null,order:null,automaticDoseEnabled:false,reviewOnly:true};
}
function assessCase(x) {
  const num=v=>v===null||v===undefined||String(v).trim()===""?NaN:Number(v);
  const inr=num(x.inr), lo=num(x.low), hi=num(x.high), prev=num(x.previous), dose=num(x.weekly), days=num(x.interval);
  const positive=v=>Number.isFinite(v)&&v>0;
  const issues=[], notes=[];
  const meds=screenMedications(x.meds);
  const result=(route)=>({route,issues,notes,meds,automaticDoseEnabled:false,order:null,version:"CDS-review-0.3"});
  if(x.bleeding==="major"){notes.push("Emergency assessment now; do not wait for INR or routine planning. Follow local emergency protocol.");return result("emergency");}
  if(x.bleeding==="minor"){notes.push("Clinical assessment of active bleeding is required; do not use routine maintenance calculator.");return result("bleeding-review");}
  if(positive(inr)&&inr>=4.5){notes.push("Prompt clinician review of elevated INR, bleeding and reversal needs. This is a review trigger, not a treatment threshold.");return result("high-inr-review");}
  if(x.workflow==="reversal"){notes.push("Review bleeding severity, INR, last dose and local emergency/reversal policy.");return result("reversal-review");}
  if(x.workflow==="procedure"){notes.push("Review procedure bleeding risk, thrombotic risk, indication and interruption/restart plan; no automatic bridging.");return result("procedure-review");}
  if(x.workflow==="initiation"){notes.push("Review indication, baseline labs, sensitivity factors and need for parenteral anticoagulation with clinician; no starting dose generated.");return result("initiation-review");}
  if(x.workflow!=="maintenance")issues.push("Confirm clinical workflow.");
  if(!["OPD","IPD"].includes(x.setting))issues.push("Confirm care setting.");
  if(!String(x.indication||"").trim())issues.push("Confirm indication.");
  if(!positive(inr))issues.push("Current INR must be a positive number.");
  if(!positive(lo)||!positive(hi)||lo>=hi)issues.push("Verify a valid patient-specific INR range.");
  if(!positive(dose))issues.push("Verify existing total weekly dose.");
  if(x.targetConfirmed!==true)issues.push("Confirm prescribed target INR and regimen.");
  if(x.bleeding!=="none")issues.push("Confirm bleeding status.");
  for(const [key,label] of [["risk","bleeding risk"],["adherence","adherence"],["transient","diet/illness changes"],["stability","previous INR stability"],["medReview","medication reconciliation"]]){
    const allowed={risk:["low","high"],adherence:["yes","no"],transient:["yes","no"],stability:["stable","unstable"],medReview:["none","reviewed"]}[key];
    if(!allowed.includes(x[key]))issues.push("Confirm "+label+".");
  }
  if(x.medReview==="none"&&meds.length)issues.push("Medication list conflicts with 'no medicines' selection.");
  if(x.medReview==="reviewed"&&!meds.length)issues.push("Enter reviewed medicines or explicitly select none.");
  if(meds.some(m=>m.status==="unknown"||m.ambiguous))issues.push("Confirm start/stop/chronic/changed status for every medication line.");
  if(meds.some(m=>m.hits.length===0))notes.push("Unmatched medicine names require an independent interaction check; no match does not mean safe.");
  if(issues.length)return result("incomplete");
  if(x.risk==="high"||x.adherence==="no"||x.transient==="yes"||meds.length>0){
    notes.push("Review risk factors, adherence, temporary causes or medication changes before any maintenance plan; confirm monitoring with clinician.");
    return result("context-review");
  }
  if(inr>=lo&&inr<=hi){notes.push("INR is within the confirmed range. Review trend and monitoring; no dose order is generated.");return result("in-range-review");}
  if(!positive(prev)||!positive(days)||!Number.isInteger(days)){issues.push("Out-of-range INR requires a prior INR and positive integer days since prior test.");return result("incomplete");}
  const deviation=inr<lo?lo-inr:inr-hi;
  if(x.stability==="stable"&&prev>=lo&&prev<=hi&&deviation<=0.5+1e-9){
    notes.push("Single small INR deviation after previously stable results: evaluate whether maintenance change is needed rather than automatically adjusting. Review follow-up per approved protocol.");
    return result("isolated-deviation-review");
  }
  if((inr<lo&&prev<lo)||(inr>hi&&prev>hi)){
    notes.push("Consecutive INR values outside range in the same direction: assess whether a maintenance change is warranted after excluding transient causes.");
    return result("repeated-deviation-review");
  }
  notes.push("Review the INR trajectory and patient-specific risks before choosing a plan.");
  return result("out-of-range-review");
}
if(typeof module !== 'undefined' && module.exports) module.exports={screenMedications,assessCase,advancedReview};
