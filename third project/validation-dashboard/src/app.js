{
const $=s=>document.querySelector(s);
const HEAD=__HEAD__;
const STATUSES=['Not started','In progress','In review','Complete','On hold'];
const SK={'Not started':'ns','In progress':'ip','In review':'ir','Complete':'ok','On hold':'oh'};
const KN={ok:'complete',ir:'in review',ip:'in progress',ns:'not started',oh:'on hold',late:'overdue'};
const STAGES=['Plan & risk','URS','IQ','OQ','PQ','Report'];
const STAGE_OF={QPRA:['Plan & risk'],URS:['URS'],IQ:['IQ'],COM:['IQ'],OQ:['OQ'],IOQ:['IQ','OQ'],'IQ/OQ':['IQ','OQ'],'IQ/OQ/PQ':['IQ','OQ','PQ'],PQ:['PQ'],QSR:['Report'],'IOQ and Report':['IQ','OQ','Report']};
const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const iso=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const TODAY=iso(new Date());
const pd=s=>{const[y,m,d]=String(s).split('-').map(Number);return new Date(y,m-1,d||1)};
const fd=s=>{if(!s)return '';const d=pd(s);return d.getDate()+' '+MON[d.getMonth()]+' '+d.getFullYear()};
const addM=(s,n)=>{const d=pd(s);const day=d.getDate();d.setDate(1);d.setMonth(d.getMonth()+Number(n));const last=new Date(d.getFullYear(),d.getMonth()+1,0).getDate();d.setDate(Math.min(day,last));return iso(d)};
const days=(a,b)=>Math.round((pd(b)-pd(a))/864e5);
const stamp=()=>{const d=new Date();return iso(d)+' '+pad(d.getHours())+':'+pad(d.getMinutes())};
const fstamp=s=>s?fd(s.slice(0,10))+(s.length>10?', '+s.slice(11):''):'';
const uid=p=>p+Date.now().toString(36)+Math.random().toString(36).slice(2,6);

let S=JSON.parse($('#data').textContent);
let localOnly=false;
try{const L=JSON.parse(localStorage.getItem('vt-state')||'null');if(L&&L.docs&&(L.updated||'')>(S.updated||'')){S=L;localOnly=true}}catch(e){}
let U={tab:'eq',q:'',st:'',ty:'',par:'',ow:''};
try{Object.assign(U,JSON.parse(sessionStorage.getItem('vt-ui')||'{}'))}catch(e){}
const h0=location.hash.slice(1);if(['eq','pv','review','log'].includes(h0))U.tab=h0;
const keepUI=()=>{try{sessionStorage.setItem('vt-ui',JSON.stringify(U))}catch(e){}};

const art=window.claude&&window.claude.use?Promise.resolve(window.claude.use('artifact')).catch(()=>null):Promise.resolve(null);
const dls=window.claude&&window.claude.use?Promise.resolve(window.claude.use('downloads')).catch(()=>null):Promise.resolve(null);

const SITE=!(window.claude&&window.claude.use);
const META=Object.assign({"kick":"Qualification and validation life cycle","sop":"SOP","sopName":"Qualification and Validation Procedure","plan":"VMP","planName":"Site Validation Master Plan","asOfLabel":"Status as of","pvNote":"Approval dates for each work package.","source":"Documents are tracked here; approved records stay in the document management system."},S.meta||{});
const eqById=id=>S.equipment.find(e=>e.id===id);
const gById=id=>S.groups.find(g=>g.id===id);
const parentOf=d=>d.area==='EQ'?eqById(d.parent):gById(d.parent);
const pname=d=>(parentOf(d)||{}).name||'(none)';
const late=d=>!!d.due&&d.status!=='Complete'&&d.due<TODAY;
const kind=d=>late(d)?'late':SK[d.status]||'ns';
const agg=ds=>{if(ds.some(late))return 'late';if(ds.every(d=>d.status==='Complete'))return 'ok';for(const k of['In review','In progress','On hold'])if(ds.some(d=>d.status===k))return SK[k];return 'ns'};
const docsOf=id=>S.docs.filter(d=>d.parent===id);
const rev=e=>{const ds=docsOf(e.id).map(d=>d.date).filter(Boolean).sort();const base=e.lastReview||ds[ds.length-1]||'';const next=base&&e.interval?addM(base,e.interval):'';let f='unset';if(next){const k=days(TODAY,next);f=k<0?'late':k<=90?'soon':'ok'}return{base,next,f,fromDocs:!e.lastReview&&!!base}};

/* ---------- header band ---------- */
function top(){
  const n=S.docs.length,done=S.docs.filter(d=>d.status==='Complete').length,pct=n?Math.round(done/n*100):0;
  const act=S.docs.filter(d=>d.status==='In progress'||d.status==='In review').length;
  const lt=S.docs.filter(late).length;
  const R=S.equipment.map(rev),due=R.filter(r=>r.f==='late'||r.f==='soon').length,unset=R.filter(r=>r.f==='unset').length;
  const title=n&&done===n?`All ${n} validation documents are complete`:`${done} of ${n} validation documents complete`;
  return `<header class="band top"><div class="wrap">
  <p class="kick">${esc(META.kick)}</p>
  <h1>${esc(title)}</h1>
  <p class="sub">Covers ${S.equipment.length} equipment items and ${S.groups.length} process validation work packages, under <b>${esc(META.sop)}</b> ${esc(META.sopName)} and <b>${esc(META.plan)}</b> ${esc(META.planName)}. ${esc(META.asOfLabel)} ${esc(fd(S.asOf))}.</p>
  <div class="kpis">
   <div class="kpi"><span class="n">${pct}%</span><span class="l">complete (${done} of ${n} documents)</span></div>
   <div class="kpi"><span class="n">${act}</span><span class="l">in progress or in review</span></div>
   <div class="kpi${lt?' hot':''}"><span class="n">${lt}</span><span class="l">overdue against due date</span></div>
   <div class="kpi${R.some(r=>r.f==='late')?' hot':''}"><span class="n">${due}</span><span class="l">periodic reviews due in 90 days or overdue · ${unset} not scheduled</span></div>
  </div>
  <div class="save" id="save" role="status">${esc(S.updated?(localOnly?'Saved in this browser only, ':'Last saved ')+fstamp(S.updated):(SITE?'No edits yet. Changes you make are saved in this browser.':'No edits yet. Changes you make here are saved to this page.'))}${SITE&&localOnly?' <button class="sm" data-act="reset" style="color:#fff;border-color:#b9c6e8">Reset to original data</button>':''}</div>
  </div></header>`;
}

/* ---------- lifecycle matrix ---------- */
function matrix(){
  const rows=S.equipment.map(e=>{
    const ds=docsOf(e.id),dn=ds.filter(d=>d.status==='Complete').length,p=ds.length?Math.round(dn/ds.length*100):0;
    const cells=STAGES.map(st=>{const m=ds.filter(d=>(STAGE_OF[d.type]||[]).includes(st));if(!m.length)return '<td class="na" aria-label="not applicable">–</td>';
      const k=agg(m);return `<td><span class="dot s-${k}" title="${esc(st+': '+m.map(d=>d.docNo+' ('+d.status+')').join(', '))}"></span></td>`}).join('');
    return `<tr><td><button class="lnk" data-act="focus" data-id="${esc(e.id)}">${esc(e.name)}</button></td>${cells}<td><div class="pbar"><i><b style="width:${p}%"></b></i><span>${p}%</span></div></td></tr>`}).join('');
  return `<div class="panel"><h2>Qualification life cycle by equipment</h2>
  <p class="note">One dot per stage, coloured by its documents' status. Select an equipment name to see its documents.</p>
  <div class="scroll"><table class="mx"><thead><tr><th>Equipment</th>${STAGES.map(s=>`<th>${esc(s)}</th>`).join('')}<th>Done</th></tr></thead><tbody>${rows||'<tr><td colspan="8" class="empty">No equipment yet.</td></tr>'}</tbody></table></div>
  <div class="key">${[['ok','Complete'],['ir','In review'],['ip','In progress'],['ns','Not started'],['oh','On hold'],['late','Overdue']].map(([k,l])=>`<span><i class="dot s-${k}"></i>${l}</span>`).join('')}</div></div>`;
}

/* ---------- side charts ---------- */
function stack(label,ds){
  const n=ds.length,segs=['ok','ir','ip','oh','ns','late'].map(k=>[k,ds.filter(d=>kind(d)===k).length]).filter(x=>x[1]);
  const done=ds.filter(d=>d.status==='Complete').length;
  return `<div class="stk"><div class="lab"><b>${esc(label)}</b><span>${done} of ${n} complete</span></div><div class="bar" role="img" aria-label="${esc(label)}: ${segs.map(([k,c])=>c+' '+KN[k]).join(', ')}">${segs.map(([k,c])=>`<i class="s-${k}" style="width:${c/n*100}%" title="${c}"></i>`).join('')}</div></div>`;
}
function timeline(){
  const pv=S.docs.filter(d=>d.area==='PV'&&d.date);
  if(!pv.length)return '<p class="note">No dated process validation documents yet.</p>';
  const ds=pv.map(d=>d.date).sort();let a=pd(ds[0]);a=new Date(a.getFullYear(),a.getMonth(),1);let b=pd(ds[ds.length-1]);b=new Date(b.getFullYear(),b.getMonth()+1,1);
  const span=b-a,x=s=>(pd(s)-a)/span*100;
  const rows=S.groups.map(g=>{const m=pv.filter(d=>d.parent===g.id).sort((p,q)=>p.date<q.date?-1:1);if(!m.length)return '';
    const l=x(m[0].date),r=x(m[m.length-1].date);
    return `<div class="row"><span>${esc(g.name)}</span><div class="trk"><i class="span" style="left:${l}%;width:${Math.max(r-l,.5)}%"></i>${m.map(d=>`<i class="pt s-${kind(d)}" style="left:${x(d.date)}%" title="${esc(d.docNo+' · '+fd(d.date))}"></i>`).join('')}</div></div>`}).join('');
  const ticks=[];for(let t=new Date(a);t<=b;t.setMonth(t.getMonth()+1))ticks.push(new Date(t));
  const step=Math.ceil(ticks.length/6);
  return `<div class="tl">${rows}<div class="row"><span></span><div class="ax">${ticks.filter((t,i)=>i%step===0).map((t,i)=>`<span style="left:${(t-a)/span*100}%">${MON[t.getMonth()]}${i===0||t.getMonth()===0?" "+t.getFullYear():""}</span>`).join('')}</div></div></div>`;
}
function side(){
  const eq=S.docs.filter(d=>d.area==='EQ'),pv=S.docs.filter(d=>d.area==='PV');
  return `<div class="side"><div class="panel"><h2>Status by area</h2>${stack('Equipment qualification',eq)}${stack('Process validation',pv)}</div>
  <div class="panel"><h2>Process validation timeline</h2><p class="note">${esc(META.pvNote)}</p>${timeline()}</div></div>`;
}

/* ---------- work area ---------- */
const TABS=[['eq','Equipment qualification'],['pv','Process validation'],['review','Periodic review'],['log','Change log']];
function work(){
  return `<section class="band work" id="work"><div class="wrap"><h2>Tracker</h2>
  <div class="tabs" role="tablist">${TABS.map(([k,l])=>`<button role="tab" id="tab-${k}" aria-selected="${U.tab===k}" data-act="tab" data-id="${k}">${l}</button>`).join('')}</div>
  <div id="pane"></div></div></section>`;
}
function filtersBar(area){
  const ds=S.docs.filter(d=>d.area===area);
  const types=[...new Set(ds.map(d=>d.type))].filter(Boolean).sort();
  const owners=[...new Set(ds.map(d=>(d.owner||'').trim()))].filter(Boolean).sort((a,b)=>a.localeCompare(b));
  if(U.ow&&U.ow!=='__none__'&&!owners.includes(U.ow))U.ow='';
  const pars=area==='EQ'?S.equipment:S.groups;
  const opt=(v,l,sel)=>`<option value="${esc(v)}"${sel===v?' selected':''}>${esc(l)}</option>`;
  return `<div class="bar2">
   <input id="q" type="search" placeholder="Search document number, title or SOP" value="${esc(U.q)}" aria-label="Search">
   <select id="f-st" aria-label="Status">${opt('','All statuses',U.st)}${STATUSES.map(s=>opt(s,s,U.st)).join('')}${opt('late','Overdue',U.st)}</select>
   <select id="f-ty" aria-label="Document type">${opt('','All types',U.ty)}${types.map(t=>opt(t,t,U.ty)).join('')}</select>
   <select id="f-par" aria-label="${area==='EQ'?'Equipment':'Work package'}">${opt('',area==='EQ'?'All equipment':'All work packages',U.par)}${pars.map(p=>opt(p.id,p.name,U.par)).join('')}</select>
   <select id="f-ow" aria-label="Owner">${opt('','All owners',U.ow)}${owners.map(o=>opt(o,o,U.ow)).join('')}${ds.some(d=>!d.owner)?opt('__none__','No owner',U.ow):''}</select>
  </div><div class="bar2">
   <button class="b p" data-act="newdoc" data-id="">Add document</button>
   <button class="b" data-act="newpar" data-id="${area}">${area==='EQ'?'Add equipment':'Add work package'}</button>
   <span class="sp"></span>
   <button class="b" data-act="undo"${hasUndo()?'':' disabled'}>Undo last change</button>
   <button class="b" data-act="export">Export CSV</button>
  </div><div id="tbl"></div>`;
}
function match(d){
  if(U.st){if(U.st==='late'){if(!late(d))return false}else if(d.status!==U.st)return false}
  if(U.ty&&d.type!==U.ty)return false;
  if(U.par&&d.parent!==U.par)return false;
  if(U.ow){if(U.ow==='__none__'){if((d.owner||'').trim())return false}else if((d.owner||'').trim()!==U.ow)return false}
  if(U.q){const q=U.q.toLowerCase();if(![d.docNo,d.title,d.sops,d.type,d.owner,d.notes,d.desc,pname(d)].join(' ').toLowerCase().includes(q))return false}
  return true;
}
function docTable(area){
  const pars=area==='EQ'?S.equipment:S.groups;let shown=0;
  const body=pars.map(p=>{
    const all=docsOf(p.id),m=all.filter(match);
    if(!m.length&&(U.q||U.st||U.ty||U.ow||(U.par&&U.par!==p.id)))return '';
    shown+=m.length;
    const dn=all.filter(d=>d.status==='Complete').length;
    return `<tr class="gh"><td colspan="8" data-l=""><div class="gl"><strong>${esc(p.name)}</strong><em>${dn} of ${all.length} complete</em><span class="sp"></span><button class="sm" data-act="newdoc" data-id="${esc(p.id)}">Add document</button><button class="sm" data-act="editpar" data-id="${esc(p.id)}">Rename or delete</button></div></td></tr>`+
    m.map(d=>`<tr><td class="dn">${esc(d.docNo)}</td><td>${esc(d.type)}</td><td>${esc(d.title)}${d.desc&&d.desc!==d.title?`<span class="sub2">${esc(d.desc)}</span>`:''}${d.sops?`<span class="sub2">Related: ${esc(d.sops)}</span>`:''}</td>
      <td><select class="st k-${SK[d.status]||'ns'}" id="st-${esc(d.id)}" data-doc="${esc(d.id)}" aria-label="Status of ${esc(d.docNo)}">${STATUSES.map(s=>`<option${s===d.status?' selected':''}>${s}</option>`).join('')}</select></td>
      <td>${esc(fd(d.date))||'—'}</td><td>${d.due?`<span class="${late(d)?'late':''}">${esc(fd(d.due))}${late(d)?' · overdue':''}</span>`:'—'}</td><td>${esc(d.owner)||'—'}</td>
      <td><button class="sm" data-act="editdoc" data-id="${esc(d.id)}">Edit</button></td></tr>`).join('');
  }).join('');
  if(!shown&&(U.q||U.st||U.ty||U.ow||U.par))return `<div class="empty">No documents match these filters. <button class="b" data-act="clear">Clear filters</button></div>`;
  return `<div class="scroll"><table class="stack"><thead><tr><th>Document</th><th>Type</th><th>Title</th><th>Status</th><th>Completed</th><th>Due</th><th>Owner</th><th>Edit</th></tr></thead><tbody>${body}</tbody></table></div>`;
}
function reviewPane(){
  const opt=(v,l,sel)=>`<option value="${esc(v)}"${String(sel)===String(v)?' selected':''}>${esc(l)}</option>`;
  const lab={late:'Overdue',soon:'Due within 90 days',ok:'Scheduled',unset:'Not scheduled'};
  const rows=S.equipment.map(e=>{const r=rev(e);return `<tr><td><b>${esc(e.name)}</b></td>
   <td><select id="rk-${esc(e.id)}" data-eq="${esc(e.id)}" data-f="risk" aria-label="Risk category">${opt('','Not set',e.risk)}${['High','Medium','Low'].map(x=>opt(x,x,e.risk)).join('')}</select></td>
   <td><select id="iv-${esc(e.id)}" data-eq="${esc(e.id)}" data-f="interval" aria-label="Review interval">${opt('','Not set',e.interval)}${[6,12,24,36].map(x=>opt(x,x+' months',e.interval)).join('')}</select></td>
   <td><input type="date" id="lr-${esc(e.id)}" data-eq="${esc(e.id)}" data-f="lastReview" value="${esc(e.lastReview)}" aria-label="Last qualification or review date">${r.fromDocs?`<span class="sub2">Using latest document date, ${esc(fd(r.base))}</span>`:''}</td>
   <td>${r.next?esc(fd(r.next)):'—'}</td><td><span class="chip ${r.f}">${lab[r.f]}</span></td></tr>`}).join('');
  return `<p class="note">The workbook's risk category column and review dates were blank. Set each item's risk, review interval and last qualification or review date, and the next due date is worked out here. Suggested intervals: high risk 12 months, medium 24, low 36.</p>
  <div class="bar2"><span class="sp"></span><button class="b"${hasUndo()?'':' disabled'} data-act="undo">Undo last change</button><button class="b" data-act="export">Export CSV</button></div>
  <div class="scroll"><table class="stack"><thead><tr><th>Equipment</th><th>Risk</th><th>Interval</th><th>Last review</th><th>Next due</th><th>Status</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}
function logPane(){
  const L=[...S.log].reverse();
  return L.length?`<ul class="log">${L.map(x=>`<li><time>${esc(fstamp(x.t))}</time><span>${esc(x.m)}</span></li>`).join('')}</ul>`:'<p class="empty">No changes yet. Each edit made here is listed with its time.</p>';
}
function renderPane(){
  const p=$('#pane');if(!p)return;
  document.querySelectorAll('.tabs button').forEach(b=>b.setAttribute('aria-selected',b.dataset.id===U.tab));
  if(U.tab==='eq'||U.tab==='pv'){p.innerHTML=filtersBar(U.tab==='eq'?'EQ':'PV');renderTable()}
  else p.innerHTML=U.tab==='review'?reviewPane():logPane();
}
function renderTable(){const t=$('#tbl');if(t)t.innerHTML=docTable(U.tab==='eq'?'EQ':'PV')}
function render(){
  $('#app').innerHTML=top()+`<main class="band"><div class="wrap grid2">${matrix()}${side()}</div></main>`+work()+
  `<footer class="band"><div class="wrap">${esc(META.source)}</div></footer><dialog id="dlg"></dialog>`;
  renderPane();
}

/* ---------- saving ---------- */
let timer=null,RO=false;
const setSave=(t,w)=>{const s=$('#save');if(s){s.textContent=t;s.classList.toggle('warn',!!w)}};
function hasUndo(){try{return !!sessionStorage.getItem('vt-undo')}catch(e){return false}}
function change(msg,fn){
  if(RO){setSave('View only: you cannot save changes to this page',1);return}
  const prev=JSON.stringify(S);fn();
  try{sessionStorage.setItem('vt-undo',JSON.stringify({s:prev,m:msg}))}catch(e){}
  S.updated=stamp();S.log.push({t:S.updated,m:msg});if(S.log.length>400)S.log.splice(0,S.log.length-400);
  render();queue();
}
function queue(){clearTimeout(timer);setSave('Saving…');timer=setTimeout(save,900)}
function build(){
  return '<!DOCTYPE html>\n<html lang="en"><head>'+HEAD+'<style id="css">'+$('#css').textContent+'</style></head><body><div id="app"></div><script id="data" type="application/json">'+JSON.stringify(S).replace(/</g,'\\u003c')+'<\/script><script id="code">'+$('#code').textContent+'<\/script></body></html>';
}
async function save(){
  try{sessionStorage.setItem('vt-scroll',String(scrollY))}catch(e){}
  const a=await art;
  if(!a){try{localStorage.setItem('vt-state',JSON.stringify(S));localOnly=true;setSave('Saved in this browser only')}catch(e){setSave('Could not save changes',1)}return}
  try{await a.publish(build());setSave('Saved '+fstamp(S.updated))}
  catch(e){const c=String((e&&(e.code||e.message))||e);
    if(/conflict/i.test(c))setSave('Someone else saved at the same moment; loading their version',1);
    else if(/not_granted|not_writer/i.test(c)){RO=true;setSave('View only: you cannot save changes to this page',1)}
    else setSave('Save failed: '+c,1)}
}
function undo(){
  let u;try{u=JSON.parse(sessionStorage.getItem('vt-undo')||'null')}catch(e){}
  if(!u)return;const log=S.log;S=JSON.parse(u.s);S.log=log;
  try{sessionStorage.removeItem('vt-undo')}catch(e){}
  S.updated=stamp();S.log.push({t:S.updated,m:'Undid: '+u.m});render();queue();
}

/* ---------- dialogs ---------- */
const dlg=()=>$('#dlg');
function openDoc(id,parent){
  const d=id?S.docs.find(x=>x.id===id):{id:'',area:U.tab==='pv'?'PV':'EQ',parent:parent||U.par||'',docNo:'',type:'',title:'',desc:'',sops:'',status:'Not started',date:'',due:'',owner:'',notes:''};
  if(!d)return;
  const types=[...new Set(S.docs.map(x=>x.type))].filter(Boolean).sort();
  const opt=(p,a)=>`<option value="${a}:${esc(p.id)}"${d.parent===p.id?' selected':''}>${esc(p.name)}</option>`;
  const f=(k,l,t='text',w)=>`<label${w?' class="w"':''}>${l}<input id="fd-${k}" type="${t}" value="${esc(d[k])}"${t==='text'&&k==='type'?' list="types"':''}></label>`;
  dlg().innerHTML=`<form method="dialog" id="docform"><h2>${id?'Edit document':'Add document'}</h2><div class="fg">
   <label class="w">Equipment or work package<select id="fd-parent" required><optgroup label="Equipment qualification">${S.equipment.map(p=>opt(p,'EQ')).join('')}</optgroup><optgroup label="Process validation">${S.groups.map(p=>opt(p,'PV')).join('')}</optgroup></select></label>
   ${f('docNo','Document number')}${f('type','Document type')}<datalist id="types">${types.map(t=>`<option value="${esc(t)}">`).join('')}</datalist>
   ${f('title','Title','text',1)}${f('desc','Description (optional)','text',1)}${f('sops','Related SOPs / WIs','text',1)}
   <label>Status<select id="fd-status">${STATUSES.map(s=>`<option${s===d.status?' selected':''}>${s}</option>`).join('')}</select></label>
   ${f('owner','Owner')}${f('date','Approved / completed','date')}${f('due','Due date','date')}
   <label class="w">Notes<textarea id="fd-notes">${esc(d.notes)}</textarea></label></div>
   <div class="acts">${id?'<button type="button" class="b d" id="del">Delete</button>':''}<span class="sp"></span><button type="button" class="b" data-act="close">Cancel</button><button class="b p" type="submit">Save</button></div></form>`;
  if(!id&&!d.parent){const s=$('#fd-parent');const first=s.querySelector(`option[value^="${d.area}:"]`);if(first)first.selected=true}
  dlg().showModal();
  $('#docform').addEventListener('submit',ev=>{ev.preventDefault();
    const [area,parent]=$('#fd-parent').value.split(/:(.*)/s);
    const v={area,parent};for(const k of['docNo','type','title','desc','sops','status','owner','date','due','notes'])v[k]=$('#fd-'+k).value.trim();
    if(!v.docNo&&!v.title){$('#fd-docNo').focus();return}
    if(v.status==='Complete'&&!v.date)v.date=TODAY;
    dlg().close();
    if(id)change(`${v.docNo||v.title}: edited`,()=>Object.assign(d,v));
    else change(`${v.docNo||v.title}: added to ${area==='EQ'?eqById(parent).name:gById(parent).name}`,()=>S.docs.push(Object.assign({id:uid('d')},v)));
  });
  const del=$('#del');if(del)del.addEventListener('click',()=>{if(del.dataset.arm){dlg().close();change(`${d.docNo||d.title}: deleted`,()=>{S.docs=S.docs.filter(x=>x.id!==id)})}else{del.dataset.arm=1;del.textContent='Click again to delete'}});
}
function openPar(id,area){
  const isEQ=id?!!eqById(id):area==='EQ';const p=id?(isEQ?eqById(id):gById(id)):{name:''};
  const n=id?docsOf(id).length:0;
  dlg().innerHTML=`<form method="dialog" id="parform"><h2>${id?'Rename or delete':'Add'} ${isEQ?'equipment':'work package'}</h2><div class="fg">
   <label class="w">Name<input id="fp-name" type="text" required value="${esc(p.name)}"></label></div>
   <div class="acts">${id?`<button type="button" class="b d" id="del">Delete${n?` with its ${n} documents`:''}</button>`:''}<span class="sp"></span><button type="button" class="b" data-act="close">Cancel</button><button class="b p" type="submit">Save</button></div></form>`;
  dlg().showModal();
  $('#parform').addEventListener('submit',ev=>{ev.preventDefault();const nm=$('#fp-name').value.trim();if(!nm)return;dlg().close();
    if(id)change(`${p.name}: renamed to ${nm}`,()=>{p.name=nm});
    else change(`${nm}: ${isEQ?'equipment':'work package'} added`,()=>{(isEQ?S.equipment:S.groups).push(isEQ?{id:uid('e'),name:nm,risk:'',interval:'',lastReview:''}:{id:uid('g'),name:nm})});
  });
  const del=$('#del');if(del)del.addEventListener('click',()=>{if(del.dataset.arm){dlg().close();change(`${p.name}: deleted${n?` with ${n} documents`:''}`,()=>{if(isEQ)S.equipment=S.equipment.filter(x=>x.id!==id);else S.groups=S.groups.filter(x=>x.id!==id);S.docs=S.docs.filter(x=>x.parent!==id);if(U.par===id)U.par=''})}else{del.dataset.arm=1;del.textContent='Click again to delete'}});
}
const csv=rows=>'\ufeff'+rows.map(r=>r.map(v=>{v=String(v??'');return /[",\n\r]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v}).join(',')).join('\r\n');
const docsCsv=()=>csv([['Area','Equipment / work package','Document #','Type','Title','Description','Related SOPs/WIs','Status','Approved / completed','Due','Overdue','Owner','Notes'],...S.docs.map(d=>[d.area==='EQ'?'Equipment qualification':'Process validation',pname(d),d.docNo,d.type,d.title,d.desc||'',d.sops,d.status,d.date,d.due,late(d)?'Yes':'',d.owner,d.notes])]);
const revCsv=()=>csv([['Equipment','Risk category','Review interval (months)','Last review / qualification','Next review due','Status'],...S.equipment.map(e=>{const r=rev(e);return[e.name,e.risk,e.interval,r.base,r.next,{late:'Overdue',soon:'Due within 90 days',ok:'Scheduled',unset:'Not scheduled'}[r.f]]})]);
function openExport(){
  dlg().innerHTML=`<form method="dialog"><h2>Export to Excel</h2><p class="note">CSV files open directly in Excel.</p><div class="acts" style="justify-content:flex-start;margin:16px 0">
   <button type="button" class="b p" data-act="dl" data-id="docs">Documents CSV</button><button type="button" class="b" data-act="dl" data-id="rev">Periodic review CSV</button><button type="button" class="b" data-act="copy">Copy documents CSV</button></div>
   <h3>Backup</h3><p class="note">Save all tracker data to a file, or load a backup${SITE?' (for example, to move your edits to another computer)':''}.</p>
   <div class="acts" style="justify-content:flex-start;margin:12px 0"><button type="button" class="b" data-act="dl" data-id="json">Download backup (JSON)</button><label class="b" style="display:inline-flex;align-items:center;cursor:pointer">Import backup<input type="file" id="imp" accept=".json,application/json" hidden></label></div>
   <p class="note" id="exmsg" role="status"></p><div class="acts"><button type="button" class="b" data-act="close">Close</button></div></form>`;
  dlg().showModal();
}

/* ---------- events ---------- */
document.addEventListener('click',async ev=>{
  const b=ev.target.closest('[data-act]');if(!b)return;const a=b.dataset.act,id=b.dataset.id;
  if(a==='tab'){U.tab=id;keepUI();history.replaceState(null,'','#'+id);renderPane()}
  else if(a==='focus'){U.tab='eq';U.par=id;U.q='';U.st='';U.ty='';U.ow='';keepUI();history.replaceState(null,'','#eq');renderPane();$('#work').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})}
  else if(a==='clear'){U.q=U.st=U.ty=U.par=U.ow='';keepUI();renderPane()}
  else if(a==='newdoc')openDoc('',id);
  else if(a==='editdoc')openDoc(id);
  else if(a==='newpar')openPar('',id);
  else if(a==='editpar')openPar(id);
  else if(a==='close')dlg().close();
  else if(a==='undo')undo();
  else if(a==='export')openExport();
  else if(a==='reset'){try{localStorage.removeItem('vt-state');sessionStorage.removeItem('vt-undo')}catch(e){}location.reload()}
  else if(a==='dl'){const m=$('#exmsg');const name=(id==='docs'?'validation-documents-':id==='rev'?'periodic-review-':'validation-tracker-backup-')+TODAY+(id==='json'?'.json':'.csv');
    const data=id==='docs'?docsCsv():id==='rev'?revCsv():JSON.stringify(S,null,1);
    if(SITE){const u=URL.createObjectURL(new Blob([data],{type:id==='json'?'application/json':'text/csv'}));const l=document.createElement('a');l.href=u;l.download=name;document.body.appendChild(l);l.click();l.remove();setTimeout(()=>URL.revokeObjectURL(u),5000);m.textContent='Downloaded '+name;return}
    const d=await dls;
    if(!d){m.textContent='Download is not available in this view. Use Copy documents CSV instead.';return}
    try{await d.save({filename:name,data});m.textContent='Saved '+name}catch(e){m.textContent=e&&e.code==='declined'?'Download cancelled.':'Could not download: '+((e&&e.message)||e)}}
  else if(a==='copy'){const m=$('#exmsg');try{await navigator.clipboard.writeText(docsCsv().slice(1));m.textContent='Copied. Paste into a blank Excel sheet.'}catch(e){m.textContent='Copy was blocked by the browser.'}}
});
document.addEventListener('change',ev=>{
  const t=ev.target;
  if(t.dataset.doc){const d=S.docs.find(x=>x.id===t.dataset.doc);if(!d)return;const old=d.status,v=t.value;
    change(`${d.docNo||d.title}: status ${old} → ${v}`,()=>{d.status=v;if(v==='Complete'&&!d.date)d.date=TODAY});return}
  if(t.dataset.eq){const e=eqById(t.dataset.eq);if(!e)return;const f=t.dataset.f,v=t.value;const L={risk:'risk category',interval:'review interval',lastReview:'last review date'};
    change(`${e.name}: ${L[f]} set to ${v?(f==='lastReview'?fd(v):f==='interval'?v+' months':v):'not set'}`,()=>{e[f]=v});return}
  if(t.id==='imp'&&t.files[0]){const m=$('#exmsg');t.files[0].text().then(txt=>{let n;try{n=JSON.parse(txt)}catch(e){}
      if(!n||!Array.isArray(n.docs)||!Array.isArray(n.equipment)||!Array.isArray(n.groups)){m.textContent='That file is not a tracker backup.';return}
      dlg().close();change(`Imported backup ${t.files[0].name} (${n.docs.length} documents)`,()=>{const log=S.log;S=n;S.log=Array.isArray(n.log)?n.log:log})});return}
  if(t.id==='f-st'||t.id==='f-ty'||t.id==='f-par'||t.id==='f-ow'){U[t.id.slice(2)]=t.value;keepUI();renderTable()}
});
document.addEventListener('input',ev=>{if(ev.target.id==='q'){U.q=ev.target.value;keepUI();renderTable()}});
addEventListener('hashchange',()=>{const k=location.hash.slice(1);if(TABS.some(t=>t[0]===k)){U.tab=k;keepUI();renderPane()}});
const stackLabels=new MutationObserver(()=>{for(const c of document.querySelectorAll('.stack td:not([data-l])')){let i=0,p=c;while(p=p.previousElementSibling)i+=p.colSpan;const tb=c.closest('table');c.dataset.l=(tb&&tb.rows[0].cells[i]&&tb.rows[0].cells[i].textContent)||''}});
stackLabels.observe(document.body,{childList:true,subtree:true});

render();
try{const y=sessionStorage.getItem('vt-scroll');if(y){sessionStorage.removeItem('vt-scroll');requestAnimationFrame(()=>scrollTo(0,+y))}}catch(e){}
}
