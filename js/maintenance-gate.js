/* QA only: no automated treatment order. */
function maintenanceGate(review,x){
  const reasons=[];
  const num=v=>v==null||String(v).trim()===""?NaN:Number(v);
  const current=num(x.current),target=num(x.target),days=num(x.days);
  const validDate=s=>typeof s==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s+"T00:00:00Z"))&&new Date(s+"T00:00:00Z").toISOString().slice(0,10)===s;
  if(!review||!["in-range-review","isolated-deviation-review"].includes(review.route))reasons.push("Clinical review route blocks routine QA planning.");
  if(!["af","vte"].includes(x.indication)||x.setting!=="OPD")reasons.push("Candidate arithmetic limited to OPD AF/VTE.");
  if(x.confirmed!==true)reasons.push("Confirm synthetic case and existing maintenance plan.");
  if(!Number.isFinite(current)||current<=0||!Number.isFinite(target)||target<=0||Math.abs(target-current)>1e-8)reasons.push("Only positive, explicitly entered unchanged weekly dose is allowed in QA.");
  if(!validDate(x.start)||!validDate(x.follow))reasons.push("Invalid start/follow-up dates.");
  else {
    const span=(Date.parse(x.follow+"T00:00:00Z")-Date.parse(x.start+"T00:00:00Z"))/86400000;
    if(!Number.isInteger(days)||days<1||days>180||span!==days)reasons.push("Days supply must equal actual interval (1–180; follow-up day excluded).");
    if(num(x.startDay)!==(new Date(x.start+"T00:00:00Z").getUTCDay()+6)%7)reasons.push("Start weekday must match start date.");
  }
  if(!Array.isArray(x.strengths)||x.strengths.length<1||x.strengths.length>2||new Set(x.strengths).size!==x.strengths.length||x.strengths.some(s=>![2,3,5].includes(s)))reasons.push("Select one or two approved QA strengths (2, 3, 5 mg).");
  if(x.interaction!=="none")reasons.push("Drug interaction category requires review.");
  return {allowed:reasons.length===0,reasons,automaticDoseEnabled:false,version:"BHH-CDS-QA-0.2"};
}
function exactCandidates(candidates,target,strengths,half){
 return (Array.isArray(candidates)?candidates:[]).filter(c=>Array.isArray(c.dailyDetails)&&c.dailyDetails.length===7&&Math.abs(c.twd-target)<1e-8&&Math.abs(c.dailyDetails.reduce((s,d)=>s+d.dose,0)-target)<1e-8&&c.dailyDetails.every(d=>Number.isFinite(d.dose)&&d.dose>0&&Array.isArray(d.tablets)&&d.tablets.length&&d.tablets.every(t=>strengths.includes(t.strength)&&Number.isFinite(t.tablets)&&t.tablets>0&&Number.isInteger(t.tablets*(half?2:1)))&&Math.abs(d.tablets.reduce((s,t)=>s+t.strength*t.tablets,0)-d.dose)<1e-8)&&new Set(c.dailyDetails.flatMap(d=>d.tablets.map(t=>t.strength))).size<=2);
}
if(typeof module!=='undefined'&&module.exports)module.exports={maintenanceGate,exactCandidates};
