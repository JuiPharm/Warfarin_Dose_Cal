/* Build paired offline QA pages from the modular source. No dependencies. */
const fs=require('node:fs'),path=require('node:path');const root=path.resolve(__dirname,'..');const read=p=>fs.readFileSync(path.join(root,p),'utf8');const map=Object.fromEntries(["index.html","cds-review.html","css/styles.css","css/cds-review.css","js/cds-review.js","js/maintenance-gate.js","js/clinical-engine.js","js/app.js","js/cds-review-ui.js"].map(p=>[p,read(p)]));const logo=fs.readFileSync(path.join(root,'assets/logo.jpg')).toString('base64'),ico=fs.readFileSync(path.join(root,'assets/favicon.ico')).toString('base64');
function buildOffline(html,map,logo,ico,review){
  const escScript=s=>s.replace(/<\/script/gi,"<\\/script");
  let out=html.replace(/<link[^>]*href="(css\/[^"]+)"[^>]*>/g,(_,p)=>{if(!map[p])throw Error(p);return "<style>\n"+map[p]+"\n</style>";}).replace(/<script src="(js\/[^"]+)"><\/script>/g,(_,p)=>{if(!map[p])throw Error(p);return "<script>\n"+escScript(map[p])+"\n</script>";});
  out=out.replace(/src="assets\/logo\.jpg"/g,'src="data:image/jpeg;base64,'+logo+'"').replace(/href="assets\/favicon\.ico"/g,'href="data:image/x-icon;base64,'+ico+'"');
  out=out.replace(/<link[^>]*https?:\/\/[^>]*>/g,"");
  out=out.replace(/href="cds-review\.html"/g,'href="standalone-review.html"').replace(/href="index\.html"/g,'href="standalone.html"').replace(/link\.href='cds-review\.html'/g,"link.href='standalone-review.html'");
  out=out.replace("</head>",'<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; img-src data:; style-src \'unsafe-inline\'; script-src \'unsafe-inline\'; font-src \'none\'; connect-src \'none\'; base-uri \'none\'; form-action \'none\';"><style>@media print {body{visibility:hidden!important}body::before{visibility:visible!important;content:"QA ONLY — NOT A PATIENT DOCUMENT";display:block}}</style></head>');
  out=out.replace(/<body>/,'<body><div style="padding:10px;background:#fff3df;color:#702f0a;font-weight:bold">OFFLINE QA ONLY — Candidate 0.6 · Synthetic cases only. Companion '+(review?'standalone.html':'standalone-review.html')+' must be in the same folder.</div>');
  if(/<script[^>]+src=|<link[^>]+href="(?:css\/|https?:)|<img[^>]+src="assets\//i.test(out))throw Error("external dependency");
  return out;
}
for(const [p,s] of [['standalone.html',buildOffline(map['index.html'],map,logo,ico,false)],['standalone-review.html',buildOffline(map['cds-review.html'],map,logo,ico,true)]])fs.writeFileSync(path.join(root,p),s);
