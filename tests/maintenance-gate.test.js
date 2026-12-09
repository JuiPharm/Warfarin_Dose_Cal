const {maintenanceGate,exactCandidates}=require('../js/maintenance-gate.js');
function gateTests(){
 const base={current:21,target:21,days:28,indication:"af",setting:"OPD",confirmed:true,start:"2026-12-14",follow:"2027-01-11",startDay:0,strengths:[3],interaction:"none"};
 const rev={route:"in-range-review"};
 const cases=[["valid",{},rev,true],["isolated",{}, {route:"isolated-deviation-review"},true],...["emergency","bleeding-review","high-inr-review","incomplete","repeated-deviation-review","context-review"].map(route=>[route,{}, {route},false]),... [{target:22},{target:""},{confirmed:false},{indication:"mech_mvr"},{indication:"aps"},{setting:"IPD"},{days:-1},{days:27},{start:"2026-02-30"},{startDay:1},{strengths:[2,3,5]},{strengths:[]},{strengths:[1]},{current:"Infinity"},{follow:"2026-12-13"},{interaction:"cyp_inhibitor"}].map((x,i)=>["invalid"+i,x,rev,false])];
 for(const [name,change,r,expected] of cases){const g=maintenanceGate(r,{...base,...change});if(g.allowed!==expected||g.automaticDoseEnabled)throw Error(name);}
 const good={twd:21,dailyDetails:Array.from({length:7},()=>({dose:3,tablets:[{strength:3,tablets:1}]}))};
 const half={twd:10.5,dailyDetails:Array.from({length:7},()=>({dose:1.5,tablets:[{strength:3,tablets:.5}]}))};
 if(exactCandidates([good,{...good,twd:21.5}],21,[3],false).length!==1)throw Error("exact");
 if(exactCandidates([half],10.5,[3],false).length)throw Error("half prohibited");
 if(exactCandidates([half],10.5,[3],true).length!==1)throw Error("half permitted");
 return cases.length+3;
}
console.log('Passed '+gateTests()+' gate assertions');
