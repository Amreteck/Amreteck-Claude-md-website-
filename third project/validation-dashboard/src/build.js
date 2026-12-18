const fs=require('fs'),p=require('path');const r=f=>fs.readFileSync(p.join(__dirname,f),'utf8');
const head=r('head.html').trim()+(process.argv[4]||''),css=r('app.css'),seed=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
const js=r('app.js').replace('__HEAD__',()=>JSON.stringify(head).replace(/<\//g,'<\\/'));
const html='<!DOCTYPE html>\n<html lang="en"><head>'+head+'<style id="css">'+css+'</style></head><body><div id="app"></div><script id="data" type="application/json">'+JSON.stringify(seed).replace(/</g,'\\u003c')+'</script><script id="code">'+js+'</script></body></html>';
const out=process.argv[3]||p.join(__dirname,'..','index.html');fs.writeFileSync(out,html);console.log(out,html.length,'bytes');
