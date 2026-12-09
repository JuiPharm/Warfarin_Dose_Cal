"use strict";
const el=id=>document.getElementById(id);
const keys=["setting","workflow","indication","weekly","inr","previous","interval","low","high","stability","bleeding","risk","adherence","transient","medReview","meds"];
let current=null;
function invalidate(){current=null;el("result").hidden=true;el("confirmReview").checked=false;el("copyReview").disabled=true;el("reviewNote").value="";el("route").textContent="";el("findings").replaceChildren();el("medResults").replaceChildren();}
function addItem(parent,value){const li=document.createElement("li");li.textContent=value;parent.append(li);}
el("reviewForm").addEventListener("input",invalidate);
el("reviewForm").addEventListener("change",invalidate);
el("reviewForm").addEventListener("reset",invalidate);
el("reviewForm").addEventListener("submit",event=>{event.preventDefault();invalidate();const x=Object.fromEntries(keys.map(k=>[k,el(k).value]));x.targetConfirmed=el("targetConfirmed").checked;current=assessCase(x);el("route").textContent=current.route.toUpperCase();[...current.issues,...current.notes].forEach(v=>addItem(el("findings"),v));current.meds.forEach(m=>addItem(el("medResults"),m.status+" | "+m.line+" | "+(m.hits.length?m.hits.map(h=>h.drug+": "+h.effect).join("; "):"No dictionary match — verify independently")));if(!current.meds.length)addItem(el("medResults"),"No list entered — not evidence of no interaction.");el("result").hidden=false;});
el("sample").addEventListener("click",()=>{el("reviewForm").reset();const sample={setting:"OPD",workflow:"maintenance",indication:"AF",weekly:"21",inr:"1.7",previous:"2.4",interval:"14",low:"2",high:"3",stability:"stable",bleeding:"none",risk:"low",adherence:"yes",transient:"no",medReview:"none",meds:""};Object.entries(sample).forEach(([k,v])=>el(k).value=v);el("targetConfirmed").checked=true;invalidate();});
el("confirmReview").addEventListener("change",()=>{el("copyReview").disabled=!current||!el("confirmReview").checked;if(!el("confirmReview").checked)el("reviewNote").value="";});
el("copyReview").addEventListener("click",()=>{if(!current||!el("confirmReview").checked)return;el("reviewNote").value=["QA SYNTHETIC CASE ONLY — NO CLINICAL ORDER","Version: "+current.version,"Review route: "+current.route,...current.issues,...current.notes,...current.meds.flatMap(m=>m.hits.map(h=>m.status+": "+h.drug+" — "+h.effect)),"No automated dose, reversal or bridging plan."].join("\n");});
