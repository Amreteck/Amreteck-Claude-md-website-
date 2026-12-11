// Moves every date to December 2021, keeping the day of the month.
const fs=require('fs');const f=process.argv[2];const s=JSON.parse(fs.readFileSync(f,'utf8'));
const m=v=>v?'2021-12-'+v.slice(8,10):v;let n=0;const x=v=>{if(v){n++}return m(v)};
s.asOf=x(s.asOf);for(const d of s.docs){d.date=x(d.date);d.due=x(d.due)}for(const e of s.equipment)e.lastReview=x(e.lastReview);
fs.writeFileSync(f,JSON.stringify(s));console.log(f,n,'dates changed;',JSON.stringify([...new Set(s.docs.flatMap(d=>[d.date,d.due]).filter(Boolean))].sort()));
