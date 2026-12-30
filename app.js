const $=id=>document.getElementById(id),esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;'),icon=n=>'<i data-lucide="'+n+'"></i>',icons=()=>lucide.createIcons();
const months=['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'],views=['Arsip saya','Terbaru','Berbintang','Rekap rapat'],colors={'KPKP2':'#edaa10','Perekonomian':'#f87528','LHK & ESDM':'#2984e5','Tata Usaha':'#eb4896','Pertanian dan Peternakan':'#37b652','Ketahanan Pangan':'#109be8','Kelautan dan Perikanan':'#8754d7'};
const read=k=>{try{return JSON.parse(localStorage.getItem('arma.'+k))}catch{}},save=(k,v)=>{try{localStorage.setItem('arma.'+k,JSON.stringify(v))}catch{}};
let all=[],shown=[],stars=new Set(read('stars')||[]),compact=!!read('list'),view=0,path=[],current=null,cache=new Map(),revision=0,serial=0,timer,loading=false,failed=false;
const unique=a=>[...new Set(a)],parts=o=>[o.group,o.unit,o.date.slice(0,4),months[+o.date.slice(5,7)-1]],date=o=>+o.date.slice(-2)+' '+parts(o)[3]+' '+parts(o)[2],color=n=>colors[n]||'#7667dc';
function msg(t){clearTimeout(timer);$('toast').textContent=t;timer=setTimeout(()=>$('toast').textContent='',3800)}
function folder(n){return '<svg class="folder" viewBox="0 0 70 58" style="color:'+color(n)+'"><path fill="currentColor" d="M5 45V12Q5 6 11 6H28L34 12H56Q62 12 62 19V45Z"/><path fill="#ffdc83" d="M12 14L53 9V41H12Z"/><path fill="white" stroke="#ddd" d="M14 18L56 14V43H14Z"/><path fill="currentColor" d="M6 48L10 26Q11 22 15 22H32L38 18H62Q68 18 67 24L62 49Q61 53 56 53H11Q6 53 6 48Z"/><path fill="#fff" opacity=".22" d="M10 27L62 23L13 45Z"/></svg>'}
function safeUrl(s){try{let u=new URL(s);if(u.origin==='https://drive.google.com')return esc(u.href)}catch{}return '#'}
async function api(mode,params={}){
 const res=await fetch(Q_CONFIG.api,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({action:'arma',mode,...params}),signal:AbortSignal.timeout(90000)});
 const r=await res.json();if(r.error)throw Error(/Muat ulang halaman Q|operator|tidak dikenal/.test(r.error)?'Backend Q belum diperbarui untuk ARMA.':r.error);
 return r
}
async function sync(){
 if(loading)return;loading=true;failed=false;$('refresh').disabled=true;$('notice').textContent='Membaca indeks Q…';$('status').textContent='Menyinkronkan…';
 try{
 let start=0,data=new Map(),skipped=0;
 do{const r=await api('list',{start});if(!Array.isArray(r.items))throw Error('Backend Q belum mendukung ARMA.');
 r.items.forEach(o=>data.set(o.id,o));skipped+=r.skipped||0;start=r.next;$('notice').textContent=data.size+' rapat ditemukan…'}while(start!=null);
 all=[...data.values()].sort((a,b)=>b.date.localeCompare(a.date));cache.clear();current=all.find(o=>o.id===current?.id);
 while(path.length&&!all.some(o=>path.every((v,i)=>parts(o)[i]===v)))path.pop();
 const y=$('year').value;$('year').innerHTML='<option value="">Tahun</option>'+unique(all.map(o=>parts(o)[2])).map(v=>'<option>'+esc(v)+'</option>').join('');$('year').value=y;if(!$('year').value)$('year').selectedIndex=0;
 $('notice').textContent=skipped?skipped+' folder tidak dapat diperiksa. Coba segarkan lagi.':'';
 $('status').innerHTML=icon('cloud-check')+(skipped?'Sebagian tersinkron':'Tersinkron · '+all.length+' rapat');
 }catch(e){failed=true;all=[];current=null;path=[];cache.clear();$('notice').textContent=(e.message.includes('Backend')?e.message:'Arsip belum dapat diakses. Periksa koneksi dan deployment Q.')+' Klik Segarkan untuk mencoba lagi.';$('status').textContent='Belum tersambung'}
 finally{loading=false;$('refresh').disabled=false;render()}
}
function reset(){for(const k of ['year','month','type'])$(k).selectedIndex=0;$('search').value=''}
function go(v=0,p=[],o=null){view=v;path=p;current=o;document.querySelector('aside').classList.remove('open');$('dialog').close();document.querySelector('main').scrollTop=0;render()}
function render(){
 const rev=++revision,groups=unique(all.map(o=>o.group)),units=unique(all.filter(o=>o.group===path[0]).map(o=>o.unit));
 $('nav').innerHTML=views.map((v,i)=>'<button data-view="'+i+'" class="'+(view===i?'on':'')+'">'+icon(['folder','clock','star','chart-column'][i])+v+'</button>').join('');
 const branch=n=>'<span style="color:'+color(n)+'">'+icon('folder')+'</span>'+esc(n);
 $('tree').innerHTML=groups.map((g,i)=>'<button data-group="'+i+'">'+icon(g===path[0]?'chevron-down':'chevron-right')+branch(g)+'</button>'+(g===path[0]?'<div class="sub">'+units.map((u,j)=>'<button class="'+(path[1]===u?'on':'')+'" data-unit="'+j+'">'+branch(u)+'</button>').join('')+'</div>':'')).join('');
 $('tree').onclick=e=>{const d=e.target.closest('button')?.dataset;if(!d)return;reset();go(0,d.group!=null?(groups[d.group]===path[0]?[]:[groups[d.group]]):[path[0],units[d.unit]])};
 $('crumb').innerHTML=[views[view],...path,...(current?[current.name]:[])].map((s,i)=>'<button data-level="'+i+'">'+esc(s)+'</button>').join(icon('chevron-right'));
 $('grid').className=compact?'':'on';$('list').className=compact?'on':'';
 const term=$('search').value.trim().toLowerCase(),y=$('year').value,m=$('month').value;
 const scope=all.filter(o=>{let p=parts(o);return (!current||o.id===current.id)&&path.every((v,i)=>v===p[i])&&(!y||p[2]===y)&&(!m||m===p[3])&&(view!==2||stars.has(o.id))});
 shown=scope.filter(o=>[o.name,...parts(o)].join(' ').toLowerCase().includes(term));
 $('excel').disabled=!shown.length||loading;
 let html='',names=[],depth=path.length;
 if(current){html='<div class="line"><button data-back="1">'+icon('arrow-left')+'Kembali</button><small>'+esc(date(current))+'</small></div>'+actions(current)}
 else if(view===3){
 html='<h2>'+shown.length+' rapat · '+shown.reduce((a,o)=>a+Number(o.count),0)+' materi</h2>'+unique(shown.map(o=>o.unit)).map(u=>{let n=shown.filter(o=>o.unit===u).length;return '<div class="stats">'+esc(u)+' · '+n+' rapat<div style="width:'+100*n/shown.length+'%"></div></div>'}).join('');
 }else if(!view&&!term&&depth<4){
 names=unique(shown.map(o=>parts(o)[depth]));
 if(names.length)html='<h2>'+['Bagian','Subbagian','Tahun','Bulan'][depth]+'</h2><section class="tiles '+(compact?'compact':'')+'">'+names.map((n,i)=>'<div class="tile"><button data-folder="'+i+'">'+folder(n)+'<span>'+esc(n)+'<small>'+shown.filter(o=>parts(o)[depth]===n).length+' rapat</small></span></button></div>').join('')+'</section>';
 }
 const rows=shown.map(o=>'<div class="row" data-id="'+esc(o.id)+'"><button data-open="1">'+folder(o.unit)+'<span>'+esc(o.name)+'<small>'+esc(date(o)+' · '+o.unit+' · '+o.count+' file')+'</small></span></button><button data-star="1" title="Berbintang" class="'+(stars.has(o.id)?'starred':'')+'">'+icon('star')+'</button><button data-more="1" title="Opsi">'+icon('ellipsis-vertical')+'</button></div>').join('');
 const meetings=rows?'<h2>Daftar rapat <span>'+shown.length+'</span></h2>'+rows:'';
 const showFiles=view!==3&&scope.length&&!failed;
 const fileBlock=showFiles?'<h2>'+(current?'Materi rapat':term||$('type').value?'Hasil pencarian materi':'Materi terbaru')+'</h2><section id="files" class="cards '+(compact?'compact':'')+'">Memuat materi…</section>':'';
 if(!current&&!shown.length&&!failed&&!loading)html+='<div class="empty">'+(!all.length?'Belum ada rapat publik dari Q.':view===2?'Belum ada rapat berbintang untuk pilihan ini.':'Tidak ada rapat yang cocok.')+'</div>';
 $('body').innerHTML=html+(current?fileBlock:depth===4||term||view?meetings+fileBlock:fileBlock+meetings);
 $('body').onclick=e=>{const b=e.target.closest('button');if(!b)return;let d=b.dataset,o=all.find(a=>a.id===b.closest('[data-id]')?.dataset.id);
 if(d.folder!=null)go(0,[...path,names[d.folder]]);
 if(d.open){reset();go(view,path,o)}
 if(d.back)go(view,path);
 if(d.star){stars.has(o.id)?stars.delete(o.id):stars.add(o.id);save('stars',[...stars]);render()}
 if(d.more)details(o);
 if(d.zip)zip(o,b);if(d.copy)copy(o)};
 $('body').oncontextmenu=e=>{const row=e.target.closest('.row');if(row){e.preventDefault();details(all.find(o=>o.id===row.dataset.id))}};
 icons();if(showFiles)loadFiles(scope,rev,term)
}
function actions(o){return '<div data-id="'+esc(o.id)+'"><a target="_blank" rel="noopener" href="'+safeUrl(o.url)+'">'+icon('external-link')+'Drive</a><button data-copy="1">'+icon('link')+'Salin tautan</button><button data-zip="1" class="primary">'+icon('download')+'Unduh ZIP</button></div>'}
function modal(t,h,wide=false){$('dialog').className=wide?'wide':'';$('title').textContent=t;$('panel').innerHTML=h;$('dialog').showModal();icons()}
function details(o){modal(o.name,'<p>'+esc(date(o)+' · '+o.unit+' · '+o.count+' file')+'</p>'+actions(o));$('panel').querySelector('[data-copy]').onclick=()=>copy(o);$('panel').querySelector('[data-zip]').onclick=e=>zip(o,e.currentTarget)}
async function copy(o){try{await navigator.clipboard.writeText(o.url);$('dialog').close();msg('Tautan folder disalin')}catch{modal('Tautan Drive','<p>'+esc(o.url)+'</p>')}}
function download(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)}
async function zip(o,b){b.disabled=true;b.textContent='Menyiapkan…';try{const r=await api('zip',{id:o.id});download(new Blob([Uint8Array.from(atob(r.zip),c=>c.charCodeAt(0))],{type:'application/zip'}),o.name+'.zip')}catch(e){modal('ZIP belum tersedia','<p>'+esc(e.message)+'</p><a href="'+safeUrl(o.url)+'" target="_blank" rel="noopener">Buka folder Drive ↗</a>')}finally{b.disabled=false;b.textContent='Unduh ZIP'}}
function kind(name){return ['PDF','Excel','Word','Presentasi','Gambar','Lainnya'][[/\.pdf$/i,/\.(xlsx?|ods|csv)$/i,/\.(docx?|odt)$/i,/\.(pptx?|odp)$/i,/\.(png|jpe?g|webp)$/i,/.*/].findIndex(r=>r.test(name))]}
function key(f){return f.key?'&resourcekey='+encodeURIComponent(f.key):''}
function preview(f){let id=encodeURIComponent(f.id),k=key(f);modal(f.name,'<a href="https://drive.google.com/uc?export=download&id='+id+k+'" target="_blank" rel="noopener">Unduh file ↗</a><a target="_blank" rel="noopener" href="https://drive.google.com/file/d/'+id+'/view?usp=sharing'+k+'">Buka di Drive ↗</a><iframe title="Pratinjau file" src="https://drive.google.com/file/d/'+id+'/preview?usp=sharing'+k+'"></iframe>',true)}
async function loadFiles(scope,rev,term){
 const type=$('type').value,files=[],box=$('files');let i=0,errors=0;
 async function batch(){
 let limit=Math.min(scope.length,i+((term||type)?10:4));
 while(i<limit&&rev===revision){
 const pair=scope.slice(i,Math.min(i+2,limit));i+=pair.length;
 const chunks=await Promise.all(pair.map(async o=>{
 try{if(!cache.has(o.id))cache.set(o.id,api('files',{id:o.id}).then(r=>r.files));return (await cache.get(o.id)).filter(f=>(!type||kind(f.name)===type)&&(!term||shown.includes(o)||f.name.toLowerCase().includes(term))).map(f=>({...f,o}))}
 catch{errors++;cache.delete(o.id);return []}}));
 if(rev!==revision)return;files.push(...chunks.flat())
 }
 if(rev!==revision)return;
 box.innerHTML=files.map((f,j)=>{let ext=f.name.split('.').pop().slice(0,5).toUpperCase(),c=({PDF:'#df3441',Excel:'#008965',Word:'#245acf',Presentasi:'#e36b23',Gambar:'#944dd5'})[kind(f.name)]||'#52617d';return '<article class="card" style="--c:'+c+'"><button class="file" data-file="'+j+'" title="'+esc(f.name)+'"><div class="filename"><b class="badge">'+esc(ext)+'</b><span>'+esc(f.name)+'</span></div><div class="thumb">'+icon('file-text')+'<img loading="lazy" alt="" src="https://drive.google.com/thumbnail?sz=w500&id='+encodeURIComponent(f.id)+key(f)+'"></div><small>'+esc(f.o.name)+'</small></button></article>'}).join('')+(files.length?'':'<p class="muted">Belum ada materi yang cocok di '+i+' rapat yang diperiksa.</p>')+(errors?'<p>'+errors+' rapat gagal dimuat. Segarkan untuk mencoba lagi.</p>':'');
 if(i<scope.length){let b=document.createElement('button');b.textContent='Muat materi berikutnya ('+i+'/'+scope.length+' rapat)';b.onclick=()=>{b.disabled=true;b.textContent='Memuat…';batch()};box.append(b)}
 box.onclick=e=>{let b=e.target.closest('[data-file]');if(b)preview(files[b.dataset.file])};icons()
 }
 await batch()
}
$('body').addEventListener('error',e=>{if(e.target.tagName==='IMG')e.target.remove()},true);
$('q').href=Q_CONFIG.base;
$('month').innerHTML='<option value="">Bulan</option>'+months.map(m=>'<option>'+m+'</option>').join('');
$('year').innerHTML='<option value="">Tahun</option>';
$('brand').onclick=()=>{reset();go()};$('clear').onclick=e=>{e.preventDefault();reset();go(view)};
$('menu').onclick=()=>document.querySelector('aside').classList.toggle('open');
document.querySelector('main').addEventListener('click',()=>document.querySelector('aside').classList.remove('open'));
$('refresh').onclick=sync;
$('nav').onclick=e=>{let b=e.target.closest('button');if(b){reset();go(+b.dataset.view)}};
$('crumb').onclick=e=>{let b=e.target.closest('button');if(b){reset();go(view,path.slice(0,+b.dataset.level),+b.dataset.level>path.length?current:null)}};
$('grid').onclick=$('list').onclick=e=>{compact=e.currentTarget.id==='list';save('list',compact);render()};
$('close').onclick=()=>$('dialog').close();$('dialog').onclose=()=>{$('panel').innerHTML=''};
$('help').onclick=()=>modal('ARMA · Arsip Rapat dan Materi','<p>Arsip publik dari Q. Buka bagian, subbagian, tahun, bulan, lalu rapat. Klik nama rapat untuk melihat semua materi. Klik kanan untuk opsi rapat.</p><p>Pencarian judul mencakup seluruh pilihan. Materi dimuat bertahap. Rekap Excel mengikuti filter rapat, bukan jenis file. Bintang disimpan di browser ini.</p>');
let delay;$('search').oninput=()=>{clearTimeout(delay);delay=setTimeout(render,350)};
$('year').onchange=$('month').onchange=()=>go(view,path.slice(0,2));$('type').onchange=render;
$('excel').onclick=()=>makeExcel(shown);
render();sync();
