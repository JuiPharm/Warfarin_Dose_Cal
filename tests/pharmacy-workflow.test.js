const fs=require('node:fs'),path=require('node:path');const run=new Function(fs.readFileSync(path.join(__dirname,'../js/clinical-engine.js'),'utf8')+'\nreturn {qaDate,dispenseFromSchedule,calculateTTRRosendaal,buildFullMedicationSchedule,generateMonthlyCalendars};')();
function workflowTests(run){
 const result=[];const check=(name,ok)=>{if(!ok)throw Error(name);result.push(name);};
 const days=Array.from({length:7},()=>({dose:1.5,tablets:[{strength:3,tablets:.5}]}));const sch=run.buildFullMedicationSchedule(days,3,"2026-12-31");
 check("3 days",sch.length===3&&sch[0].dateObj.toISOString().startsWith("2026-12-31")&&sch[2].dateObj.toISOString().startsWith("2027-01-02"));
 const months=run.generateMonthlyCalendars("2026-12-31",3,days);check("calendar boundary",months.length===2&&months[0].activeDaysCount===1&&months[1].activeDaysCount===2&&months[0].cells.some(c=>c.dateStr==="2026-12-31"&&c.type==="active"&&c.day===31));
 check("leap",run.qaDate("2028-02-29")!==null&&run.qaDate("2026-02-29")===null);
 check("bulk",run.dispenseFromSchedule(sch,"bulk").rows[0].dispenseTablets===2);check("split",run.dispenseFromSchedule(sch,"split").rows[0].dispenseTablets===3);
 check("mismatch",run.dispenseFromSchedule([{dose:2,tablets:[{strength:3,tablets:.5}]}],"bulk")===null);
 const rec=[{date:"2026-01-01",inr:1},{date:"2026-01-11",inr:4}];
 check("fractional interpolation",run.calculateTTRRosendaal(rec,2,3).ttrPct===33.33);check("reverse",run.calculateTTRRosendaal(rec.slice().reverse(),2,3).ttrPct===33.33);check("duplicate",!run.calculateTTRRosendaal([rec[0],rec[0]],2,3).ok);
 check("invalid INR",!run.calculateTTRRosendaal([{date:"2026-01-01",inr:""},rec[1]],2,3).ok);check("invalid target",!run.calculateTTRRosendaal(rec,3,2).ok);
 check("long gap",!run.calculateTTRRosendaal([{date:"2026-01-01",inr:2.5},{date:"2026-05-01",inr:2.5}],2,3).ok);
 check("constant in range",run.calculateTTRRosendaal([{date:"2026-01-01",inr:2.5},{date:"2026-01-11",inr:2.5}],2,3).ttrPct===100);check("constant out",run.calculateTTRRosendaal([{date:"2026-01-01",inr:4},{date:"2026-01-11",inr:4}],2,3).ttrPct===0);return result;
}
console.log(workflowTests(run).length+' workflow/TTR scenarios passed');