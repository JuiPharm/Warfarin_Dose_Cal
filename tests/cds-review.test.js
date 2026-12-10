const {screenMedications,assessCase}=require('../js/cds-review.js');
function runTests(){
  const base={workflow:"maintenance",setting:"OPD",indication:"AF",inr:"2.5",low:"2",high:"3",weekly:"21",targetConfirmed:true,bleeding:"none",risk:"low",adherence:"yes",transient:"no",stability:"stable",medReview:"none",meds:"",previous:"2.4",interval:"14"};
  const cases=[
    ["emergency without INR",{bleeding:"major",inr:"",weekly:""},"emergency"],
    ["minor bleeding",{bleeding:"minor"},"bleeding-review"],
    ["high INR boundary",{inr:"4.5"},"high-inr-review"],
    ["reversal",{workflow:"reversal"},"reversal-review"],
    ["procedure",{workflow:"procedure"},"procedure-review"],
    ["initiation",{workflow:"initiation",weekly:""},"initiation-review"],
    ["missing bleeding",{bleeding:"unknown"},"incomplete"],
    ["invalid target",{low:"3",high:"2"},"incomplete"],
    ["target unconfirmed",{targetConfirmed:false},"incomplete"],
    ["blank INR",{inr:""},"incomplete"],
    ["nonfinite INR",{inr:"Infinity"},"incomplete"],
    ["adherence concern",{adherence:"no",inr:"1.6"},"context-review"],
    ["new interaction",{medReview:"reviewed",meds:"start: amiodarone"},"context-review"],
    ["stopped interaction",{medReview:"reviewed",meds:"stop: rifampicin"},"context-review"],
    ["unmatched medicine",{medReview:"reviewed",meds:"chronic: unknownbrand"},"context-review"],
    ["unknown status",{medReview:"reviewed",meds:"amiodarone"},"incomplete"],
    ["contradictory med status",{medReview:"none",meds:"chronic: aspirin"},"incomplete"],
    ["stable within range",{},"in-range-review"],
    ["isolated low boundary",{inr:"1.5"},"isolated-deviation-review"],
    ["isolated high boundary",{inr:"3.5"},"isolated-deviation-review"],
    ["persistent low",{inr:"1.7",previous:"1.8"},"repeated-deviation-review"],
    ["prior INR missing",{inr:"1.7",previous:""},"incomplete"],
    ["noninteger interval",{inr:"1.7",interval:"1.5"},"incomplete"],
    ["other deviation",{inr:"1.4"},"out-of-range-review"]
  ];
  for(const [name,change,expected] of cases){const result=assessCase({...base,...change});if(result.route!==expected||result.automaticDoseEnabled!==false||result.order!==null)throw Error(name+": "+JSON.stringify(result));}
  if(screenMedications("start: Bactrim\nstop: rifampin\nchronic: aspirin")[0].hits[0].drug!=="Trimethoprim/sulfamethoxazole")throw Error("alias");
  if(screenMedications("notamiodarone")[0].hits.length!==0)throw Error("word boundary");
  return cases.length+2;
}
console.log('Passed '+runTests()+' cases');
