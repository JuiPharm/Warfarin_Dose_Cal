/* BHH CDS review candidate. Independent implementation, no prescribing or automatic dose output. */
function screenMedications(raw) {
  const dictionary = [
    ["Amiodarone",/\bamiodarone\b|\bcordarone\b/i,"INR may rise"],
    ["Trimethoprim/sulfamethoxazole",/\b(?:trimethoprim|sulfamethoxazole|co[- ]?trimoxazole|bactrim|tmp[- /]?smx)\b/i,"INR may rise"],
    ["Metronidazole",/\bmetronidazole\b|\bflagyl\b/i,"INR may rise"],
    ["Fluconazole",/\bfluconazole\b|\bdiflucan\b/i,"INR may rise"],
    ["Rifampicin",/\brifampi(?:cin|n)\b/i,"INR may fall during use; stopping requires review"],
    ["Carbamazepine",/\bcarbamazepine\b|\btegretol\b/i,"INR may fall during use; stopping requires review"],
    ["Phenytoin",/\bphenytoin\b|\bdilantin\b/i,"Complex interaction; verify independently"],
    ["Antiplatelet",/\b(?:aspirin|clopidogrel|ticagrelor|prasugrel)\b/i,"Bleeding risk may rise independently of INR"],
    ["NSAID",/\b(?:ibuprofen|naproxen|diclofenac|celecoxib|meloxicam|ketorolac)\b/i,"Bleeding risk may rise independently of INR"]
  ];
  return String(raw || "").split(/\r?\n/).map(s=>s.trim()).filter(Boolean).map(line=>{
    const statusMatch=line.match(/^\s*(start|stop|chronic|changed|unknown)\s*:\s*/i);
    const nameText=statusMatch?line.slice(statusMatch[0].length):line;
    const hits=dictionary.filter(d=>d[1].test(nameText)).map(d=>({drug:d[0],effect:d[2]}));
    return {line,status:statusMatch?statusMatch[1].toLowerCase():"unknown",hits};
  });
}
function assessCase(x) {
  const num=v=>v===null||v===undefined||String(v).trim()===""?NaN:Number(v);
  const inr=num(x.inr), lo=num(x.low), hi=num(x.high), prev=num(x.previous), dose=num(x.weekly), days=num(x.interval);
  const positive=v=>Number.isFinite(v)&&v>0;
  const issues=[], notes=[];
  const meds=screenMedications(x.meds);
  const result=(route)=>({route,issues,notes,meds,automaticDoseEnabled:false,order:null,version:"CDS-review-0.1"});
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
  if(meds.some(m=>m.status==="unknown"))issues.push("Confirm start/stop/chronic/changed status for every medication line.");
  if(meds.some(m=>m.hits.length===0))notes.push("Unmatched medicine names require an independent interaction check; no match does not mean safe.");
  if(issues.length)return result("incomplete");
  if(x.risk==="high"||x.adherence==="no"||x.transient==="yes"||meds.some(m=>m.status!=="chronic"||m.hits.length===0)){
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
if(typeof module !== 'undefined' && module.exports) module.exports={screenMedications,assessCase};
