'use strict';
const TYPES=['Frost','Snowfall','Temperature','Flowering','Bud development','Tree damage','Pest','Harvest','Follow-up'];
const HUE=['#4f9fc4','#9bb8cc','#d97a32','#d9789a','#78a832','#8a5a34','#a8433a','#c59a18','#1f5c43'];
const PAGES={home:['Home','M3 11l9-8 9 8v10h-6v-6H9v6H3z'],orchards:['Orchards','M12 3l6 9h-4l5 6H5l5-6H6zM12 18v4'],memory:['Memory','M12 7v5l3 3M3 12a9 9 0 1 0 3-7L3 8V3'],journal:['Journal','M5 3h14v18H5zM9 8h6M9 12h6M9 16h3'],compare:['Compare','M4 21V10M10 21V3M16 21v-7M22 21H2'],learn:['Learn','M12 6C9 3 4 4 3 5v14c3-2 7-1 9 1 2-2 6-3 9-1V5c-1-1-6-2-9 1v14'],report:['Report','M6 2h9l5 5v15H6zM14 2v6h6M9 14h8M9 18h8']};
const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const uid=()=>Math.random().toString(36).slice(2,9);
const today=()=>new Date().toLocaleDateString('en-CA');
const yr=r=>r.date.slice(0,4);
const season=r=>['Winter','Winter','Spring','Spring','Spring','Summer','Summer','Summer','Autumn','Autumn','Autumn','Winter'][+r.date.slice(5,7)-1];
const sum=(a,k)=>a.reduce((s,r)=>s+(+r[k]||0),0);
const count=(a,t)=>a.filter(r=>r.type===t).length;
const get=(k,d)=>{try{return localStorage.getItem(k)??d}catch{return d}};
const put=(k,v)=>{try{localStorage.setItem(k,v);return true}catch{return false}};

function seed(){
  const orchards=[{id:'o1',name:'Chinar Ridge Orchard',location:'Shopian',area:'12 kanal',crop:'Apple',variety:'Red Delicious',trees:240,age:18,irrigation:'Canal fed',notes:'Sloping ground; lower edge holds cold air.',blocks:['Block A','Block B','Block C']},
    {id:'o2',name:'Lidder Valley Orchard',location:'Anantnag',area:'8 kanal',crop:'Apple',variety:'Gala',trees:420,age:6,irrigation:'Drip',notes:'High density planting.',blocks:['Block A','Block B']}];
  const records=[];
  const add=(oid,block,date,type,note,x={})=>records.push({id:uid(),oid,block,date,type,note,demo:true,...x});
  [2023,2024,2025,2026].forEach((y,i)=>{
    add('o1','Block A',y+'-01-14','Snowfall','Snow settled on lower limbs.',{snow:[22,35,9,18][i],temp:[-4,-6,-2,-3][i],hum:86});
    add('o1','Block C',y+'-03-22','Frost','Ground frost along lower edge.',{temp:[-1,-3,-2,-2][i],hum:78,affected:[14,31,20,26][i]});
    add('o1','Block B',y+'-04-08','Flowering','Bloom opening across the block.',{temp:14});
    add('o1','Block C',y+'-04-12','Tree damage','Browned blossoms seen.',{affected:[6,19,9,12][i]});
    add('o1','Block A',y+'-09-26','Harvest','Main picking completed.',{kg:[8200,6100,9000,7600][i]});
    add('o2','Block A',y+'-03-18',i%2?'Frost':'Bud development',i%2?'Light frost at dawn.':'Green tip stage seen.',{temp:i%2?-1:9});
  });
  add('o1','Block B','2025-06-10','Pest','Possible mite activity; asked for expert check.',{affected:5});
  return {orchards,records};
}
let db;try{db=JSON.parse(get('orchardiq'))}catch{}
if(!db||!db.orchards?.length)db=seed();
const ui={page:'home',oid:db.orchards[0].id,block:'All blocks',type:'All types',by:'Years',ya:'2025',yb:'2026',adding:false,photo:''};
const save=()=>put('orchardiq',JSON.stringify(db))||toast('Storage is full or blocked. Changes may not be kept.');
const orchard=()=>db.orchards.find(o=>o.id===ui.oid)||db.orchards[0];
const records=()=>db.records.filter(r=>r.oid===orchard().id).sort((a,b)=>b.date.localeCompare(a.date));

let audio,soundOn=get('oq-sound','on')!=='off',volume=+get('oq-vol',0.6);
function chime(notes=[523,659,784]){
  if(!soundOn||!volume)return;
  try{audio=audio||new AudioContext();audio.resume();
    notes.forEach((f,i)=>{const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime+i*.07;o.frequency.value=f;
      g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.12*volume,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+.5);
      o.connect(g).connect(audio.destination);o.start(t);o.stop(t+.55)});
  }catch{}
}
let timer;
function toast(m){const t=$('#toast');t.textContent='✓ '+m;t.hidden=false;clearTimeout(timer);timer=setTimeout(()=>t.hidden=true,3500)}

const card=(title,body,cls='')=>`<section class="card ${cls}">${title?`<h2>${title}</h2>`:''}${body}</section>`;
const options=(list,v)=>list.map(x=>`<option${x===v?' selected':''}>${esc(x)}</option>`).join('');
const select=(key,list,label)=>`<select data-ui="${key}" aria-label="${label}">${options(list,ui[key])}</select>`;
const entry=r=>`<article class="entry" style="border-color:${HUE[TYPES.indexOf(r.type)]}"><b>${esc(r.type)} in ${esc(r.block)}</b>
<small>${esc(r.date)}${[['temp',' °C'],['hum','% humidity'],['snow',' cm snow'],['affected',' trees'],['kg',' kg']].map(([k,u])=>r[k]!==undefined&&r[k]!==''?`, ${esc(r[k])}${u}`:'').join('')}${r.demo?' (demo data)':''}</small>
<div>${esc(r.note)}</div>${String(r.photo).startsWith('data:image/')?`<img src="${esc(r.photo)}" alt="${esc(r.type)} photograph">`:''}<button class="link" data-del="${esc(r.id)}">Delete</button></article>`;
const list=a=>a.length?a.map(entry).join(''):'<p>No matching records. Add one in Journal.</p>';

function insights(rs){
  const out=[],y=today().slice(0,4);
  orchard().blocks.forEach(b=>{const a=rs.filter(r=>r.block===b),f=count(a,'Frost'),d=count(a,'Tree damage');
    if(f>1)out.push([`${b} has ${f} frost reports.`,'Inspect this block early after cold nights and discuss protection with a horticulture officer.']);
    if(d>1)out.push([`${b} has ${d} damage records.`,'Record a follow-up inspection with photographs.']);
    if(!a.length)out.push([`${b} has no records.`,'Add a first observation.'])});
  ['Flowering','Harvest','Snowfall'].forEach(t=>{if(!rs.some(r=>r.type===t&&yr(r)===y))out.push([`No ${t.toLowerCase()} record for ${y}.`,'Add it if you observed it.'])});
  const last=rs.find(r=>r.type==='Frost'||r.type==='Tree damage');
  if(last&&!rs.some(r=>r.type==='Follow-up'&&r.block===last.block&&r.date>=last.date))out.push([`${last.type} in ${last.block} on ${last.date} has no follow-up.`,'Inspect and record a follow-up.']);
  return out;
}

function chart(labels,series,bars){
  const all=series.flatMap(s=>s[2]).filter(v=>v!==null);
  if(!all.length)return '<p>No data to chart yet.</p>';
  const max=Math.max(1,...all),min=Math.min(0,...all),W=360,w=(W-34)/labels.length;
  const y=v=>10+(max-v)/(max-min)*160,x=i=>34+i*w+w/2,step=Math.ceil(labels.length/6);
  let s=[max,min,0].map(v=>`<line x1="34" x2="${W}" y1="${y(v)}" y2="${y(v)}" stroke="#ddd"/><text x="0" y="${y(v)+4}">${v}</text>`).join('');
  series.forEach(([name,color,data],j)=>{
    if(bars){const bw=w*.8/series.length;s+=data.map((v,i)=>`<rect x="${34+i*w+w*.1+j*bw}" y="${y(v)}" width="${bw-2}" height="${y(0)-y(v)}" rx="3" fill="${color}"><title>${esc(labels[i])}: ${v} ${name}</title></rect>`).join('')}
    else{const pts=data.map((v,i)=>v===null?null:[x(i),y(v),v,i]).filter(Boolean);
      s+=`<polyline fill="none" stroke="${color}" stroke-width="2" points="${pts.map(p=>p[0]+','+p[1])}"/>`+pts.map(p=>`<circle cx="${p[0]}" cy="${p[1]}" r="3" fill="${color}"><title>${esc(labels[p[3]])}: ${p[2]} ${name}</title></circle>`).join('')}
  });
  s+=labels.map((l,i)=>i%step?'':`<text x="${x(i)}" y="188" text-anchor="middle">${esc(l)}</text>`).join('');
  return `<svg class="chart" viewBox="0 0 ${W} 195" role="img" aria-label="${series.map(q=>q[0]+': '+q[2].map((v,i)=>v===null?'':esc(labels[i])+' '+v).filter(Boolean).join(', ')).join('; ')}">${s}</svg>${series.map(q=>`<span class="key"><b style="color:${q[1]}">●</b> ${q[0]}</span>`).join('')}`;
}

const scene=()=>`<svg viewBox="0 0 400 220" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><path fill="#12382a" d="M0 0h400v220H0z"/><circle cx="320" cy="48" r="22" fill="#f8efd9"/>
<path fill="#4f7f91" d="M0 150 70 62l48 56 62-84 66 90 46-52 108 98v50H0z"/><path fill="#fff" d="m180 34-22 30 13-6 10 10 9-10 14 8zM70 62 54 82l12-4 8 7 8-6 8 5z"/>
<path fill="#2c6b45" d="M0 158q90-40 200-4t200-8v74H0z"/><path fill="#8fbf3f" d="M0 188q120-30 240-2t160-6v40H0z"/>
${[30,92,160,232,300,366].map((x,i)=>`<g transform="translate(${x} ${178+i%2*14})"><path d="M-3 24V6l-9-9m9 13 11-12" stroke="#6b4428" stroke-width="5" fill="none"/><g fill="#1d5236"><circle r="17" cy="-8"/><circle r="12" cx="-12"/><circle r="12" cx="13" cy="-2"/></g><g fill="#d94a3d"><circle cx="-12" cy="-2" r="3"/><circle cx="3" cy="-15" r="3"/><circle cx="12" cy="1" r="3"/></g></g>`).join('')}
${Array.from({length:30},(_,i)=>`<circle class="snow" cx="${i*67%400}" cy="-5" r="${1+i%3*.6}" fill="#fff" style="animation-delay:-${i*.7}s"/>`).join('')}</svg>`;

const KNOW=[['Winter orchard care','Walk the orchard after heavy snowfall. Note broken limbs and snow piled at trunks. Remove snow from branches only when it is safe for you and the tree. Keep drainage channels clear before the thaw.'],
['Frost protection','Know which spots collect cold air. Check forecasts during bud and bloom stages. Choose any protection method with local experts, since suitability depends on the site. Never leave fires unattended.'],
['Tree maintenance','Prune in the season advised for your variety. Use clean, sharp tools. Remove and dispose of diseased wood. Ask an expert before treating wounds.'],
['Seasonal monitoring','Record on a regular day each week, more often around bloom. Use the same thermometer in the same shaded place so entries can be compared.'],
['Safe practices','Follow the official spray advisory and product label. Wear protective equipment. Keep chemicals away from children and animals. Do not climb icy ladders.']];

const VIEWS={
home(o,rs){return `<div class="hero wide">${scene()}<div><b>Chillai Kalan Idea Challenge 2026<br>Agriculture &amp; Horticulture</b><h1>ORCHARDIQ</h1><h3>Every Orchard Has a Memory.</h3><p>Giving every orchard a digital memory for a smarter agricultural future.</p><button class="btn lime" data-go="journal">Record an observation</button><button class="btn alt" data-go="memory">Explore the timeline</button></div></div>
<div class="grid wide">${[['Orchards',db.orchards.length],['Records here',rs.length],['Frost reports',count(rs,'Frost')],['Trees registered',o.trees]].map(([l,n])=>card('',`<div class="num">${esc(n)}</div>${l}`)).join('')}</div>`
+[['The problem','Kashmir’s orchards face frost, sudden temperature swings and snow damage. Past seasons often live only in memory.'],['The digital orchard','Each orchard is divided into sections, and every observation is stored by date and place.'],['How history helps','Comparing years and blocks shows where trouble has repeated, so inspections can start there.'],['Potential benefits','Better-timed checks, clearer talks with experts and records a family can pass on. These are aims, not proven results.']].map(([t,d])=>card(t,d)).join('')
+card('How it works',`<div class="grid">${[['orchards','1. Register your orchard and blocks'],['journal','2. Record what you observe'],['compare','3. Compare blocks and years'],['report','4. Download a report']].map(([p,t])=>`<button class="tile" data-go="${p}">${t}</button>`).join('')}</div>`,'wide')
+card('Recent activity',list(rs.slice(0,3)))+card('Next checks',insights(rs).slice(0,3).map(([a,b])=>`<p><b>${esc(a)}</b><br>${b}</p>`).join('')||'<p>Nothing flagged.</p>')
+card('About the project','A working prototype. Records stay on this device, sample entries are labelled as demo data, and no sensors or weather services are connected.','wide')},
orchards(o,rs){return card(esc(o.name),`<div class="grid">${['location','area','crop','variety','trees','age','irrigation'].map(k=>`<div><small>${k==='age'?'age (years)':k}</small><b>${esc(o[k])}</b></div>`).join('')}</div><p>${esc(o.notes)}</p><button class="btn" data-ui="adding">${ui.adding?'Close form':'Register new orchard'}</button>`)
+card('Orchard map',`<div class="grid">${o.blocks.map(b=>{const a=rs.filter(r=>r.block===b),f=count(a,'Frost');return `<button class="tile" data-block="${esc(b)}"><div class="dots">${Array.from({length:12},(_,i)=>`<i class="${i<f?'f':''}"></i>`).join('')}</div><b>${esc(b)}</b><small>${f} frost, ${count(a,'Tree damage')} damage</small></button>`}).join('')}</div><small>Blue dots count frost reports. Tap a block to see its records. Diagram, not to scale.</small>`)
+(ui.adding?card('New orchard',`<form id="orchardForm" class="grid">${[['name','Orchard name'],['location','Location'],['area','Area'],['crop','Crop type'],['variety','Variety'],['trees','Tree count'],['age','Orchard age (years)'],['irrigation','Irrigation'],['blocks','Blocks, comma separated'],['notes','General characteristics']].map(([k,l])=>`<label>${l}<input name="${k}" ${k==='trees'||k==='age'?'type="number" min="0"':''} ${k==='name'||k==='blocks'?'required':''}></label>`).join('')}<button class="btn full">Save orchard</button></form>`,'wide'):'')},
memory(o,rs){const years=[...new Set([...rs.map(yr),today().slice(0,4)])].sort().reverse(),shown=rs.filter(r=>(ui.block==='All blocks'||r.block===ui.block)&&(ui.type==='All types'||r.type===ui.type));
return card('Orchard memory',`<div class="grid">${select('block',['All blocks',...o.blocks],'Block')}${select('type',['All types',...TYPES],'Observation type')}</div><p><b>Compare two years</b></p><div class="grid">${['ya','yb'].map(k=>`<div>${select(k,years,'Year')}<p></p>${list(shown.filter(r=>yr(r)===ui[k]))}</div>`).join('')}</div>`,'wide')
+card('Full timeline',years.map((y,i)=>`<details${i?'':' open'}><summary>${y}</summary>${list(shown.filter(r=>yr(r)===y))}</details>`).join(''),'wide')},
journal(o,rs){return card('Record an observation',`<form id="recordForm" class="grid"><label>Type<select name="type">${options(TYPES)}</select></label><label>Orchard section<select name="block">${options(o.blocks)}</select></label>
<label>Date<input type="date" name="date" value="${today()}" required></label>${[['temp','Temperature °C',-50,60],['hum','Humidity %',0,100],['snow','Snow depth cm',0,1000],['affected','Affected trees',0,100000],['kg','Harvest kg',0,1e7]].map(([k,l,a,b])=>`<label>${l}<input type="number" step="any" name="${k}" min="${a}" max="${b}"></label>`).join('')}
<label class="full">Observed conditions, visible damage or follow-up<textarea name="note" rows="3" required></textarea></label><label class="full">Photograph<input type="file" id="photo" accept="image/*"></label><div class="full" id="preview"></div><button class="btn full">Save observation</button></form>`)
+card('Frost incident journal',list(rs.filter(r=>r.type==='Frost'||r.type==='Follow-up')))},
compare(o,rs){const groups=ui.by==='Years'?[...new Set(rs.map(yr))].sort():ui.by==='Blocks'?o.blocks:['Winter','Spring','Summer','Autumn'];
const sets=groups.map(g=>rs.filter(r=>(ui.by==='Years'?yr(r):ui.by==='Blocks'?r.block:season(r))===g));
const env=rs.filter(r=>[r.temp,r.hum,r.snow].some(v=>v!==undefined&&v!=='')).reverse();
return card('Comparison engine',select('by',['Years','Blocks','Seasons'],'Compare by')+chart(groups,[['Frost','#4f9fc4',sets.map(a=>count(a,'Frost'))],['Damage','#8a5a34',sets.map(a=>count(a,'Tree damage'))]],true)+'<h3>Trees affected</h3>'+chart(groups,[['Trees affected','#78a832',sets.map(a=>sum(a,'affected'))]],true)+'<small>Counts reflect what was recorded. A gap may mean nothing was written down.</small>')
+card('Microclimate observatory',[['temp','Temperature °C','#d97a32'],['hum','Humidity %','#1f5c43'],['snow','Snow cm','#4f9fc4']].map(([k,n,c])=>{const a=env.filter(r=>r[k]!==undefined&&r[k]!=='');return `<h3>${n}</h3>`+chart(a.map(r=>r.date.slice(2,7)),[[n,c,a.map(r=>+r[k])]])}).join('')+'<small>Manual and demonstration entries only. No sensors are connected.</small>')
+card('Observation insights',`<small>Simple counting rules, not scientific predictions.</small>${insights(rs).map(([a,b])=>`<p class="note"><b>Observed:</b> ${esc(a)}<br><b>Suggested:</b> ${b}</p>`).join('')}`,'wide')},
learn(){return card('Agricultural knowledge centre','<p class="note">General guidance, awaiting expert review. Confirm with SKUAST-Kashmir or the Horticulture Department before acting.</p>'+KNOW.map(([t,d])=>`<details><summary>${t}</summary><p>${d}</p></details>`).join(''),'wide')},
report(o,rs){return card('Orchard report',`<p>${esc(o.name)}: ${rs.length} records. Includes the profile, history, frost incidents, damage, year-wise and section-wise summaries. Open the file and print to save a PDF.</p><button class="btn" id="download">Download report</button> <button class="link" id="wipe">Remove demo records</button>`,'wide')}
};

function render(){
  const o=orchard(),rs=records();
  $('nav').innerHTML=Object.entries(PAGES).map(([id,[label,d]])=>`<button data-go="${id}"${id===ui.page?' aria-current="page"':''}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>${label}</button>`).join('');
  $('#orchard').innerHTML=db.orchards.map(x=>`<option value="${esc(x.id)}"${x.id===o.id?' selected':''}>${esc(x.name)}</option>`).join('');
  $('#soundBtn').textContent=soundOn?'🔊':'🔇';
  $('#main').innerHTML=VIEWS[ui.page](o,rs);
}
function go(p){ui.page=PAGES[p]?p:'home';ui.photo='';try{location.hash=ui.page}catch{}render();scrollTo(0,0)}

async function download(btn){
  const o=orchard(),rs=records();btn.disabled=true;btn.textContent='Preparing report…';
  const table=(h,rows)=>`<table><tr>${h.map(x=>`<th>${x}</th>`).join('')}</tr>${rows.map(r=>`<tr>${r.map(x=>`<td>${esc(x)}</td>`).join('')}</tr>`).join('')}</table>`;
  const log=a=>table(['Date','Block','Type','Trees','Note','Source'],a.map(r=>[r.date,r.block,r.type,r.affected,r.note,r.demo?'Demo':'User']));
  const totals=(label,keys,pick)=>table([label,'Records','Frost','Damage','Trees affected','Harvest kg'],keys.map(k=>{const a=rs.filter(r=>pick(r)===k);return [k,a.length,count(a,'Frost'),count(a,'Tree damage'),sum(a,'affected'),sum(a,'kg')]}));
  const html=`<!doctype html><meta charset="utf-8"><title>OrchardIQ report</title><style>body{font:14px sans-serif;margin:24px}table{border-collapse:collapse;width:100%}td,th{border:1px solid #ccc;padding:5px;text-align:left}</style><h1>OrchardIQ report: ${esc(o.name)}</h1><p>${today()}. Entries marked Demo are illustrative, not measurements.</p><h2>Profile</h2>${table(['Field','Value'],Object.entries(o).filter(([k])=>k!=='id').map(([k,v])=>[k,Array.isArray(v)?v.join(', '):v]))}<h2>Year-wise comparison</h2>${totals('Year',[...new Set(rs.map(yr))].sort(),yr)}<h2>Section summary</h2>${totals('Block',o.blocks,r=>r.block)}<h2>Frost incidents</h2>${log(rs.filter(r=>r.type==='Frost'))}<h2>Damage records</h2>${log(rs.filter(r=>r.type==='Tree damage'))}<h2>All observations</h2>${log(rs)}<p><b>Chillai Kalan Idea Challenge 2026</b></p><p>Dr. Mateen Yousuf<br>Teacher<br>School Education Department Kashmir<br>GGHSS Khanyar</p>`;
  try{
    if(window.claude?.use){const d=await window.claude.use('downloads');await d.save({filename:'orchardiq-report.html',data:html})}
    else{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([html],{type:'text/html'}));a.download='orchardiq-report.html';a.click()}
    toast('Report ready');chime();
  }catch{toast('The report was not saved. Try again.')}
  btn.disabled=false;btn.textContent='Download report';
}

// Destructive buttons need a second tap
function confirmed(b){if(b.dataset.sure)return true;b.dataset.sure=1;b.textContent='Tap again to confirm';return false}

document.addEventListener('click',e=>{
  if(e.target.closest('.skip')){e.preventDefault();$('#main').focus();return}
  if(!e.target.closest('#panel,#soundBtn')){$('#panel').hidden=true;$('#soundBtn').setAttribute('aria-expanded','false')}
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.go){chime([440,587]);go(b.dataset.go)}
  else if(b.dataset.block){ui.block=b.dataset.block;go('memory')}
  else if(b.dataset.ui==='adding'){ui.adding=!ui.adding;render()}
  else if(b.dataset.del){if(confirmed(b)){db.records=db.records.filter(r=>r.id!==b.dataset.del);save();render()}}
  else if(b.id==='wipe'){if(confirmed(b)){db.records=db.records.filter(r=>!r.demo);save();render();toast('Demo records removed')}}
  else if(b.id==='download')download(b);
  else if(b.id==='soundBtn'){const p=$('#panel');p.hidden=!p.hidden;b.setAttribute('aria-expanded',!p.hidden)}
});
document.addEventListener('change',e=>{
  const t=e.target;
  if(t.id==='orchard'){ui.oid=t.value;ui.block='All blocks';ui.photo='';render()}
  else if(t.id==='soundOn'){soundOn=t.checked;put('oq-sound',soundOn?'on':'off');$('#soundBtn').textContent=soundOn?'🔊':'🔇';chime()}
  else if(t.id==='vol'){volume=+t.value;put('oq-vol',volume);chime()}
  else if(t.dataset.ui){ui[t.dataset.ui]=t.value;render()}
  else if(t.id==='photo'&&t.files[0]){
    const img=new Image(),url=URL.createObjectURL(t.files[0]);
    img.onload=()=>{const k=Math.min(1,640/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=img.width*k;c.height=img.height*k;c.getContext('2d').drawImage(img,0,0,c.width,c.height);
      ui.photo=c.toDataURL('image/jpeg',.7);$('#preview').innerHTML=`<img class="preview" src="${ui.photo}" alt="Selected photograph">`;URL.revokeObjectURL(url)};
    img.onerror=()=>toast('That file could not be read as a photo.');img.src=url;
  }
});
document.addEventListener('submit',e=>{
  e.preventDefault();const d=Object.fromEntries(new FormData(e.target));
  if(e.target.id==='recordForm'){db.records.push({...d,id:uid(),oid:orchard().id,photo:ui.photo});ui.photo='';save();render();toast('Observation saved')}
  else{const blocks=[...new Set(d.blocks.split(',').map(s=>s.trim()).filter(Boolean))];
    const o={...d,id:uid(),trees:+d.trees,age:+d.age,blocks:blocks.length?blocks:['Block A']};db.orchards.push(o);ui.oid=o.id;ui.adding=false;save();render();toast('Orchard registered')}
  chime();
});
document.addEventListener('keydown',e=>{if(e.key==='Escape')$('#panel').hidden=true});
addEventListener('hashchange',()=>{const p=location.hash.slice(1);if(PAGES[p]&&p!==ui.page)go(p)});
$('#soundOn').checked=soundOn;$('#vol').value=volume;
go(location.hash.slice(1));
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
