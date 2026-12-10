const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');const root=path.resolve(__dirname,'..');const read=p=>fs.readFileSync(path.join(root,p),'utf8');for(const p of ['tests/cds-review.test.js','tests/maintenance-gate.test.js','tests/advanced-review.test.js','tests/pharmacy-workflow.test.js','tests/integration.test.js'])cp.execFileSync(process.execPath,[path.join(root,p)],{stdio:'inherit'});const files=["js/cds-review.js","js/maintenance-gate.js","js/clinical-engine.js","js/app.js","js/cds-review-ui.js","standalone.html","standalone-review.html"];const map=Object.fromEntries(files.map(p=>[p,read(p)]));for(const p of files.filter(p=>p.endsWith('.js')))new Function(map[p]);
function checkOffline(map){
 const report=[];
 for(const [p,expected] of [["standalone.html",["js/cds-review.js","js/maintenance-gate.js","js/clinical-engine.js","js/app.js"]],["standalone-review.html",["js/cds-review.js","js/cds-review-ui.js"]]]){
 const h=map[p],scripts=[...h.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);if(scripts.length!==expected.length)throw Error("script count "+p);
 for(let i=0;i<scripts.length;i++){const src=map[expected[i]].replace(/<\/script/gi,"<\\/script").replace(/link\.href='cds-review\.html'/g,"link.href='standalone-review.html'").replace(/href="cds-review\.html"/g,'href="standalone-review.html"').replace(/href="index\.html"/g,'href="standalone.html"');if(scripts[i]!==("\n"+src+"\n"))throw Error("source mismatch "+p+" "+expected[i]);new Function(scripts[i]);}
 if(/<script[^>]+src=|<link[^>]+href="(?:css\/|https?:)|<img[^>]+src="assets\//i.test(h)||!h.includes("connect-src 'none'"))throw Error("offline dependency");
 report.push({p,scriptParity:scripts.length,networkPolicy:true});
 }
 return report;
}
console.log(checkOffline(map));console.log('QA regression and offline source parity passed');