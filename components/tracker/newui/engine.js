// @ts-nocheck
/* eslint-disable */
// Generated from prototype 05 (05 - New UI Prototype.html) by the new-ui build script.
// The screens, copy and charts are the prototype's; data and saving go through data.ts.
import { listen } from "../../../lib/voice/listen";

export function mountTracker(CFG, API){
"use strict";
var __listeners=[],__styles=[];var __doc=window.document;var document={addEventListener:function(t,f,o){__doc.addEventListener(t,f,o);__listeners.push([t,f,o])},querySelector:function(s){return __doc.querySelector(s)},querySelectorAll:function(s){return __doc.querySelectorAll(s)},createElement:function(t){var el=__doc.createElement(t);if(t==='style')__styles.push(el);return el},get head(){return __doc.head},get body(){return __doc.body},get activeElement(){return __doc.activeElement}};
var $=function(s,r){return (r||document).querySelector(s)},$$=function(s,r){return [].slice.call((r||document).querySelectorAll(s))};
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function inr(n,p){var a=Math.round(Math.abs(n)*100)/100;var f=(p||Math.round(a*100)%100!==0)&&Math.round(a*100)%100!==0;return (n<-0.004?'−':'')+'₹'+a.toLocaleString('en-IN',{minimumFractionDigits:f?2:0,maximumFractionDigits:f?2:0})}
function num(n){var a=Math.round(Math.abs(n)*100)/100;return a.toLocaleString('en-IN',{minimumFractionDigits:a%1?2:0,maximumFractionDigits:2})}
var MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sept','Oct','Nov','Dec'],MONL=['January','February','March','April','May','June','July','August','September','October','November','December'];
var DOW=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
function pad(n){return (n<10?'0':'')+n}
var TODAY=CFG.today;var TP=TODAY.split('-'),TY=+TP[0],TM=+TP[1]-1,TD=+TP[2];
function L6(){var out=[],y=TY,m=TM;for(var i=0;i<6;i++){out.unshift({y:y,m:m});m--;if(m<0){m=11;y--}}return out}
function YESTERDAY(){var d=new Date(TY,TM,TD-1);return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())}
function dparts(s){var p=s.split('-');return {y:+p[0],m:+p[1]-1,d:+p[2]}}
function dlabel(s){var p=dparts(s);var dt=new Date(p.y,p.m,p.d);if(s===TODAY)return 'Today';if(s===YESTERDAY())return 'Yesterday';return DOW[dt.getDay()]+', '+p.d+' '+MON[p.m]}

/* ---------- data: mapped from the server by data.ts ---------- */
var GROUPS=[['everyday','Everyday'],['goals','Set aside'],['projects','Projects'],['owe','Loans you owe'],['lent','Money lent'],['biz','Business'],['other','Other pots']];
var WALLETS0=CFG.wallets;
var CATS=CFG.cats;
var CATMAP={};function buildCatMap(){for(var k in CATMAP)delete CATMAP[k];CATS.forEach(function(g){g[1].forEach(function(c){CATMAP[c[0]]={e:c[1],g:g[0]}})});if(!CATMAP['Uncategorised'])CATMAP['Uncategorised']={e:'•',g:'Other'}}buildCatMap();
var VIA=['Cash','UPI','Card','Bank'];
var CATCOL=['#2D52C4','#E25555','#17894C','#F5A524','#7C3AED','#DB2777','#0EA5E9','#B58B00'];
function rng(seed){return function(){seed|=0;seed=seed+0x6D2B79F5|0;var t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}}
function buildEntries(){return CFG.entries.map(function(e){return Object.assign({},e,{labels:(e.labels||[]).slice()})})}
var REC0=CFG.rec;
/* ---------- state ---------- */
var S;
function fresh(){S={entries:buildEntries(),wallets:JSON.parse(JSON.stringify(WALLETS0)),rec:JSON.parse(JSON.stringify(REC0)),
  view:CFG.view||'dashboard',wid:CFG.wid||null,month:TM,year:TY,mode:'month',walletFilter:'all',
  tx:{q:'',type:'all',wal:'all',cat:'all',via:'all',tab:'all',limit:30},
  ana:{excl:true},setSec:'profile',profile:{name:CFG.profile.name||'',user:CFG.profile.user||''}}}
fresh();
var PEND={},DELQ={};
/* a button that is waiting on the server: locked, with a spinner */
/* a choice inside a form only marks the button: redrawing the form made it jump */
/* something is missing: bring that field into view and put the cursor in it */
function need(err,msg,input){$(err).textContent=msg;var x=$(input);if(x)x.focus()}
function showMissing(L){var sb=L.querySelector('.sb'),bad=sb&&sb.querySelector('.bad,.err:not(:empty)');if(!bad)return;
  var field=bad.closest('.field')||bad,x=field.querySelector('input,select,textarea');
  sb.scrollTop+=field.getBoundingClientRect().top-sb.getBoundingClientRect().top-16;if(x)x.focus({preventScroll:true})}
/* and drop the red mark once that field has been filled in */
function fixed(el){var f=el&&el.closest&&el.closest('.field');if(!f)return;$$('.bad',f).forEach(function(x){x.classList.remove('bad')});$$('.err',f).forEach(function(x){x.textContent=''})}
['input','change'].forEach(function(n){document.addEventListener(n,function(ev){if(ev.target.closest&&ev.target.closest('#layer'))fixed(ev.target)})});
function pressOne(b,sel){$$('#layer '+sel).forEach(function(x){x.setAttribute('aria-pressed',String(x===b))})}
function busy(b,on){b.disabled=on;on?b.setAttribute('aria-busy','true'):b.removeAttribute('aria-busy')}
function errMsg(err){return (err&&err.message)||'Couldn’t save. Check your connection and try again.'}
function persist(e,old,failed){var p=Promise.resolve(API.persist(e,old||null,{W:W,PLMAP:PLMAP})).then(function(ref){API.reload();return ref},function(err){toast(errMsg(err));API.reload();if(failed)failed();return null});PEND[e.id]=p;return p}
/* the form stays open, with a spinner on its button, until the server has the entry */
function commit(e,old,done,failed){
  var btn=$('#fSave');if(btn.disabled)return;
  var sheet=btn.closest('.sheet'),body=sheet.querySelector('.sb'),cancel=sheet.querySelector('.sf [data-close]'),ok=true;
  tagPlaces(e); /* now, while the form's account choices are still at hand */
  busy(btn,true);body.inert=true;cancel.disabled=true;
  persist(e,old,function(){ok=false;busy(btn,false);body.inert=false;cancel.disabled=false;if(failed)failed()}).then(function(){
    if(!ok)return;if(btn.isConnected)closeSheet();done()});
}
/* put a saved entry on screen: in place of the one being edited, or as a new one */
function place(e,old){
  if(old){var i=S.entries.findIndex(function(x){return x.id===e.id});if(i<0)return;applyBal(S.entries[i],-1);S.entries[i]=e}
  else S.entries.push(e);
  applyBal(e,1);
}
function undoCreate(e){var i=S.entries.findIndex(function(x){return x.id===e.id});if(i>-1){applyBal(S.entries[i],-1);S.entries.splice(i,1);render(true)}
  Promise.resolve(PEND[e.id]).then(function(ref){if(ref)return API.remove(ref)}).then(function(){API.reload()},function(err){toast(errMsg(err));API.reload()})}
function serverRef(e){return {sid:e.sid,tid:e.tid,sids:e.sids}}
function W(id){for(var i=0;i<S.wallets.length;i++)if(S.wallets[i].id===id)return S.wallets[i];return {name:'?',e:'👛',c:'#999'}}
function inPeriod(e){var p=dparts(e.date);return p.y===S.year&&(S.mode==='year'||p.m===S.month)}
function periodLabel(){return S.mode==='year'?String(S.year):MONL[S.month]+' '+S.year}
function sumBy(list,fn){return list.reduce(function(a,e){return a+fn(e)},0)}
function periodEntries(wfilter){return S.entries.filter(function(e){if(!inPeriod(e))return false;if(wfilter&&wfilter!=='all')return e.wal===wfilter||e.to===wfilter;return true})}
function totals(list,wid){
  var inc=0,exp=0,tin=0,tout=0;
  list.forEach(function(e){
    if(e.type==='i')inc+=e.amt;else if(e.type==='e')exp+=e.amt;
    else if(wid){if(e.to===wid)tin+=e.amt;if(e.wal===wid)tout+=e.amt}
  });return {inc:inc,exp:exp,net:inc-exp,tin:tin,tout:tout};
}
function byCat(list){var m={};list.forEach(function(e){if(e.type==='e'){m[e.cat]=(m[e.cat]||0)+e.amt}});return Object.keys(m).map(function(k){return [k,m[k]]}).sort(function(a,b){return b[1]-a[1]})}
function monthSeries(excl){var out=[];L6().forEach(function(ym){var m=ym.m,y=ym.y;var ex=0,oo=0;S.entries.forEach(function(e){var p=dparts(e.date);if(p.y===y&&p.m===m&&e.type==='e'){if(e.kind==='oneoff')oo+=e.amt;else ex+=e.amt}});out.push({y:y,m:m,reg:ex,oo:oo})});return out}

/* ---------- render helpers ---------- */
function micSvg(){return '<svg viewBox="0 0 24 24" fill="none" stroke="#13224B" stroke-width="2.4" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3" fill="#13224B" stroke="none"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>'}
function periodBar(){
  var canNext=S.mode==='month'?(S.year<TY||(S.year===TY&&S.month<TM)):S.year<TY;
  return '<div class="period"><div class="nav"><button class="ib" data-per="-1" aria-label="Previous period">‹</button><b>'+periodLabel()+'</b><button class="ib" data-per="1" aria-label="Next period" '+(canNext?'':'disabled')+'>›</button></div><div class="seg" role="group" aria-label="Period"><button data-mode="month" aria-pressed="'+(S.mode==='month')+'">Month</button><button data-mode="year" aria-pressed="'+(S.mode==='year')+'">Year</button></div></div>';
}
/* marks an entry that came in through the WhatsApp bot */
var WA_TAG='<span class="wamark" role="img" aria-label="Logged on WhatsApp" title="Logged on WhatsApp"><svg class="mi" viewBox="0 0 24 24" aria-hidden="true"><g class="a"><path d="M12 3a9 9 0 0 0-7.8 13.5L3 21l4.6-1.2A9 9 0 1 0 12 3z"/></g><g class="l"><path d="M12 3a9 9 0 0 0-7.8 13.5L3 21l4.6-1.2A9 9 0 1 0 12 3zM9 8c-.6.5-.9 1.2-.7 2 .8 3 3 5.2 5.8 6 .9.2 1.7-.2 2.1-1l-2.2-1.2-1 1c-1.5-.6-2.6-1.7-3.2-3.2l1-1L9.7 8z"/></g></svg></span>';
function rowHtml(e,ctxWid){
  var c=CATMAP[e.cat]||{e:e.type==='t'?'↔':'•'},w=W(e.wal),amtCls='',sign='−',sub='';
  if(e.type==='i'){amtCls='in';sign='+'}
  if(e.type==='t'){
    amtCls='tr';var to=W(e.to);
    if(ctxWid){ if(ctxWid===e.to){sign='+';sub='From '+esc(w.e+' '+w.name)} else {sign='−';sub='To '+esc(to.e+' '+to.name)} }
    else {sign='';sub=esc(w.e+' '+w.name)+' → '+esc(to.e+' '+to.name)}
    return '<button class="row" data-entry="'+e.id+'"><span class="ic">⇄</span><span class="w"><b>'+esc(e.desc)+'</b><small>'+sub+'</small>'+(e.note?'<span class="nt">“'+esc(e.note)+'”</span>':'')+'</span><span class="am tr">'+sign+num(e.amt)+'<small>Transfer</small></span></button>';
  }
  var tags='';
  if(e.kind)tags+='<span class="tag '+e.kind+'">'+(e.kind==='oneoff'?'One-off':e.kind==='need'?'Need':'Want')+'</span>';
  if(e.rec)tags+='<span class="tag rec">Repeats</span>';
  if(e.voice)tags+='<span class="tag voice">🎤 Voice</span>';
  return '<button class="row" data-entry="'+e.id+'"><span class="ic">'+c.e+'</span><span class="w"><b>'+esc(e.desc)+'</b><small>'+esc(e.cat)+' · '+(ctxWid?esc(e.via||''):esc(w.name)+(e.via?' · '+esc(e.via):''))+' '+tags+'</small>'+(e.note?'<span class="nt">“'+esc(e.note)+'”</span>':'')+'</span><span class="am '+amtCls+'">'+sign+num(e.amt)+'</span></button>';
}
function entryOrd(x){return x.seq!=null?x.seq:Number(x.id.slice(1))||1e15}
function ledger(list,ctxWid,limit){
  if(!list.length)return '<div class="card empty"><b>Nothing here yet</b>Entries for this period will show up here. Tap the mic to add one.</div>';
  var sorted=list.slice().sort(function(a,b){return a.date<b.date?1:a.date>b.date?-1:(entryOrd(b)-entryOrd(a))});
  var shown=limit?sorted.slice(0,limit):sorted,html='<div class="led">',cur='';
  shown.forEach(function(e){
    if(e.date!==cur){cur=e.date;var day=sorted.filter(function(x){return x.date===cur&&x.type==='e'});html+='<div class="dh">'+dlabel(cur)+'<span>'+(day.length?'Spent '+inr(sumBy(day,function(x){return x.amt})):'')+'</span></div>'}
    html+=rowHtml(e,ctxWid);
  });
  html+='</div>';
  if(limit&&sorted.length>limit)html+='<div class="more">Showing '+limit+' of '+sorted.length+'<button class="btn plain" data-more>Load more</button></div>';
  return html;
}
function catBars(list,n,clickable){
  var c=byCat(list).slice(0,n||6);if(!c.length)return '<p class="sub">No spending in this period.</p>';var max=c[0][1];
  return c.map(function(x,i){var tagn=clickable?'button':'div';return '<'+tagn+' class="cat" '+(clickable?'data-catf="'+esc(x[0])+'"':'')+'><span class="nm">'+(CATMAP[x[0]]||{e:''}).e+' '+esc(x[0])+'</span><span class="tk"><i style="width:'+Math.max(3,x[1]/max*100)+'%;background:'+CATCOL[i%CATCOL.length]+'"></i></span><b>'+inr(x[1])+'</b></'+tagn+'>'}).join('');
}
function kindSplit(list,excl){
  var n=0,w=0,o=0;list.forEach(function(e){if(e.type!=='e')return;if(e.kind==='need')n+=e.amt;else if(e.kind==='want')w+=e.amt;else if(e.kind==='oneoff')o+=e.amt});
  if(excl)o=0;var t=n+w+o||1;
  return '<div class="split"><i style="width:'+n/t*100+'%;background:var(--blue)"></i><i style="width:'+w/t*100+'%;background:var(--margin)"></i><i style="width:'+o/t*100+'%;background:#F5D27A"></i></div><div class="legend"><span><i style="background:var(--blue)"></i>Need '+inr(n)+' · '+Math.round(n/t*100)+'%</span><span><i style="background:var(--margin)"></i>Want '+inr(w)+' · '+Math.round(w/t*100)+'%</span>'+(excl?'':'<span><i style="background:#F5D27A"></i>One-off '+inr(o)+'</span>')+'</div>';
}
function monthBars(excl,mini){
  var s=monthSeries();var max=Math.max.apply(null,s.map(function(x){return x.reg+(excl?0:x.oo)}))||1;
  return '<div class="bars" style="height:'+(mini?120:170)+'px">'+s.map(function(x){var tot=x.reg+(excl?0:x.oo);return '<div class="b'+(x.m===S.month&&x.y===S.year&&S.mode==='month'?' cur':'')+'"><span>'+(tot>=100000?(tot/100000).toFixed(1)+'L':Math.round(tot/1000)+'k')+'</span>'+(excl?'':'<i class="oneoff" style="height:'+x.oo/max*80+'%;border-radius:5px 5px 0 0"></i>')+'<i style="height:'+x.reg/max*80+'%;'+(excl?'':'border-radius:0')+'"></i></div>'}).join('')+'</div><div class="months">'+s.map(function(x){return '<span>'+MON[x.m]+'</span>'}).join('')+'</div>';
}
function insight(list){
  var c=byCat(list.filter(function(e){return e.kind!=='oneoff'}));
  var oo=sumBy(list.filter(function(e){return e.type==='e'&&(e.kind==='oneoff')}),function(e){return e.amt});
  var t=totals(list),reg=t.exp-oo;
  var eo=sumBy(list.filter(function(e){return e.cat==='Eating out'||e.cat==='Coffee'||e.cat==='Food delivery'}),function(e){return e.amt});
  if(!list.length)return 'Nothing logged yet for '+periodLabel()+'. Add a few entries and I’ll summarise the month here.';
  return 'Your everyday spending in '+periodLabel()+' was '+inr(reg)+', led by '+(c[0]?c[0][0]+' ('+inr(c[0][1])+')':'—')+(c[1]?' and '+c[1][0]+' ('+inr(c[1][1])+')':'')+'. '+(oo?'On top of that, '+inr(oo)+' went on one-offs, so the month looks heavier than it is. ':'')+(eo?'Coffee, eating out and delivery came to '+inr(eo)+'. ':'')+'You took in '+inr(t.inc)+'.';
}

function greet(){var h=CFG.hour;return h<12?'Good morning':h<17?'Good afternoon':'Good evening'}
function vmaxReal(v){return v.some(function(x){return x[1]>0})}
/* ---------- views ---------- */
var V={};
V.dashboard=function(){
  var list=periodEntries(S.walletFilter),t=totals(list),cash=S.wallets.filter(function(w){return w.g==='everyday'}).reduce(function(a,w){return a+w.bal},0);
  var opts='<option value="all">All wallets</option>'+S.wallets.map(function(w){return '<option value="'+w.id+'" '+(S.walletFilter===w.id?'selected':'')+'>'+w.e+' '+esc(w.name)+'</option>'}).join('');
  return '<div class="hrow"><div><h1 class="h">'+greet()+(S.profile.name?', '+esc(S.profile.name.split(' ')[0]):'')+'</h1><p class="sub">'+DOW[new Date(TY,TM,TD).getDay()]+', '+TD+' '+MONL[TM]+' '+TY+'</p></div><select class="sel" id="dashWal" aria-label="Wallet filter">'+opts+'</select></div>'+
  periodBar()+
  '<div class="g g4"><div class="card stat"><small>Spent</small><b class="out">'+inr(t.exp)+'</b><em>'+periodLabel()+'</em></div><div class="card stat"><small>Earned</small><b class="in">'+inr(t.inc)+'</b><em>'+periodLabel()+'</em></div><div class="card stat"><small>Net</small><b class="'+(t.net<0?'out':'')+'">'+(t.net>0?'+':'')+inr(t.net)+'</b><em>Includes one-offs</em></div><div class="card stat"><small>Everyday money</small><b>'+inr(cash)+'</b><em>'+(S.wallets.some(function(w){return w.g==='everyday'})?'Your Everyday pots':'Set pot groups in Wallets')+'</em></div></div>'+
  '<div class="g gside" style="margin-top:14px"><div><h2 style="font-size:17px;margin:0 0 8px;display:flex;justify-content:space-between">Recent entries <button class="link" data-go="transactions">See all</button></h2>'+ledger(list,null,8).replace(/<div class="more">[\s\S]*<\/div>$/,'')+'</div>'+
  '<div class="g" style="align-content:start"><div class="note"><small>✨ This month, in plain English</small>'+esc(insight(list))+'</div><div class="card"><h3>Where it went <small>excl. one-offs</small></h3>'+catBars(list.filter(function(e){return e.kind!=='oneoff'}),5,true)+'</div><div class="card"><h3>Need vs want</h3>'+kindSplit(list,true)+'</div><div class="card"><h3>Last 6 months <small>everyday spending</small></h3>'+monthBars(true,true)+'</div></div></div>';
};
V.transactions=function(){
  var tabs='<div class="seg" role="tablist" aria-label="Entries" style="margin-bottom:12px"><button role="tab" data-txtab="all" aria-pressed="'+(S.tx.tab==='all')+'">All entries</button><button role="tab" data-txtab="rec" aria-pressed="'+(S.tx.tab==='rec')+'">🔁 Recurring</button></div>';
  if(S.tx.tab==='rec')return '<div class="hrow"><div><h1 class="h pt">Recurring</h1><p class="sub">Added automatically at 6:00 am on the day they’re due.</p></div><button class="btn" data-addrec>＋ Add recurring</button></div>'+tabs+
    (S.rec.length?'':'<div class="card empty"><b>No recurring entries yet</b>Salary, EMIs, rent and SIPs can log themselves on the day they’re due. Tap Add recurring to set one up.</div>')+'<div class="card" style="padding:0'+(S.rec.length?'':';display:none')+'">'+S.rec.map(function(r){return '<div class="rec-row'+(r.on?'':' paused')+'"><span class="ic">'+r.e+'</span><span><b>'+esc(r.desc)+'</b><small>'+esc(r.when)+' · '+esc(W(r.wal).name)+' · '+(r.on?(r.next?'next on '+r.next:'ended'):'paused')+'</small></span><span class="amt'+(r.inc?' in':'')+'" style="'+(r.inc?'color:var(--green)':'')+'">'+(r.inc?'+':'−')+num(r.amt)+'</span><button class="switch" role="switch" aria-checked="'+r.on+'" data-recsw="'+r.id+'" aria-label="'+(r.on?'Pause ':'Resume ')+esc(r.desc)+'"><i></i></button></div>'}).join('')+'</div>';
  var list=periodEntries('all').filter(function(e){
    var q=S.tx.q.toLowerCase();
    if(q&&(e.desc+' '+e.cat+' '+(e.note||'')+' '+e.amt+' '+W(e.wal).name).toLowerCase().indexOf(q)<0)return false;
    if(S.tx.type!=='all'&&e.type!==S.tx.type)return false;
    if(S.tx.wal!=='all'&&e.wal!==S.tx.wal&&e.to!==S.tx.wal)return false;
    if(S.tx.cat!=='all'&&e.cat!==S.tx.cat)return false;
    if(S.tx.via!=='all'&&e.via!==S.tx.via)return false;
    return true});
  var t=totals(list);
  var wopt='<option value="all">All wallets</option>'+S.wallets.map(function(w){return '<option value="'+w.id+'" '+(S.tx.wal===w.id?'selected':'')+'>'+w.e+' '+esc(w.name)+'</option>'}).join('');
  var copt='<option value="all">All categories</option>'+CATS.map(function(g){return '<optgroup label="'+esc(g[0])+'">'+g[1].map(function(c){return '<option '+(S.tx.cat===c[0]?'selected':'')+'>'+esc(c[0])+'</option>'}).join('')+'</optgroup>'}).join('');
  var vopt='<option value="all">Paid via: any</option>'+VIA.map(function(v){return '<option '+(S.tx.via===v?'selected':'')+'>'+v+'</option>'}).join('');
  var active=S.tx.q||S.tx.type!=='all'||S.tx.wal!=='all'||S.tx.cat!=='all'||S.tx.via!=='all';
  return '<div class="hrow"><div><h1 class="h pt">Transactions</h1><p class="sub">'+list.length+' entries · spent '+inr(t.exp)+' · earned '+inr(t.inc)+'</p></div><button class="btn" data-add>＋ Add entry</button></div>'+tabs+periodBar()+
  '<div class="tools"><label class="search"><span aria-hidden="true">🔍</span><span class="sr">Search entries</span><input id="txq" placeholder="Search description, note, amount…" value="'+esc(S.tx.q)+'"></label></div>'+
  '<div class="filters" style="margin-bottom:14px">'+[['all','All'],['e','Spent'],['i','Earned'],['t','Transfers']].map(function(x){return '<button class="pill" data-txtype="'+x[0]+'" aria-pressed="'+(S.tx.type===x[0])+'">'+x[1]+'</button>'}).join('')+'<select class="sel" id="txw" aria-label="Wallet">'+wopt+'</select><select class="sel" id="txc" aria-label="Category">'+copt+'</select><select class="sel" id="txv" aria-label="Paid via">'+vopt+'</select>'+(active?'<button class="link" data-clearf>Clear filters</button>':'')+'</div>'+
  (list.length?ledger(list,null,S.tx.limit):'<div class="card empty"><b>No entries match</b>Try a different search, or <button class="link" data-clearf>clear the filters</button>.</div>');
};
V.wallets=function(){
  var own=S.wallets.filter(function(w){return w.bal>0}).reduce(function(a,w){return a+w.bal},0),owe=S.wallets.filter(function(w){return w.bal<0}).reduce(function(a,w){return a+w.bal},0);
  return '<div class="hrow"><div><h1 class="h pt">Wallets</h1><p class="sub">'+S.wallets.length+' wallets · balances as of today</p></div><button class="btn plain" data-newwal>＋ New wallet</button></div>'+
  '<div class="g g3" style="margin-bottom:22px"><div class="card stat"><small>You have</small><b class="in">'+inr(own)+'</b><em>Across wallets in credit, incl. money lent</em></div><div class="card stat"><small>You owe</small><b class="out">'+inr(owe)+'</b><em>Personal, gold and family loans</em></div><div class="card stat"><small>Difference</small><b>'+inr(own+owe)+'</b><em>Home loan and assets not included yet</em></div></div>'+
  GROUPS.map(function(g){var ws=S.wallets.filter(function(w){return w.g===g[0]});if(!ws.length)return '';var tot=ws.reduce(function(a,w){return a+w.bal},0);
    return '<section class="wgrp"><h2>'+g[1]+'<span>'+inr(tot)+'</span></h2><div class="wals">'+ws.map(function(w){var t=totals(S.entries.filter(function(e){var p=dparts(e.date);return p.y===TY&&p.m===TM&&(e.wal===w.id||e.to===w.id)}),w.id);var ch=t.inc-t.exp+t.tin-t.tout;
      return '<button class="wal" style="border-left-color:'+w.c+'" data-wal="'+w.id+'"><small><span>'+w.e+' '+esc(w.name)+'</span><span>'+esc(w.kind)+'</span></small><b class="'+(w.bal<0?'out':'')+'">'+inr(w.bal)+'</b><em>'+MONL[TM]+' '+(ch===0?'no change':(ch>0?'+':'−')+'₹'+num(ch))+'</em></button>'}).join('')+'</div></section>'}).join('');
};
V.wallet=function(){
  var w=W(S.wid),list=periodEntries(S.wid),t=totals(list,S.wid);
  var filtered=S.tx.cat!=='all'?list.filter(function(e){return e.cat===S.tx.cat}):list;
  var all=totals(S.entries.filter(function(e){return e.wal===w.id||e.to===w.id}),w.id);
  return '<button class="back" data-go="wallets">‹ All wallets</button><div class="hrow"><div class="whead"><span class="e" style="border-color:'+w.c+'">'+w.e+'</span><div><h1 class="h">'+esc(w.name)+'</h1><p class="sub">'+esc(w.kind)+' · '+S.entries.filter(function(e){return e.wal===w.id||e.to===w.id}).length+' entries</p></div></div><div style="display:flex;gap:8px"><button class="btn plain" data-editwal>Edit wallet</button><button class="btn" data-add data-addwal="'+w.id+'">＋ Add entry</button></div></div>'+
  '<div class="g gside"><div class="card"><small style="font-size:13px;font-weight:600;color:var(--grey)">Balance today</small><div style="font-size:40px;font-weight:800;letter-spacing:-.04em;line-height:1.05" class="'+(w.bal<0?'out':'')+'">'+inr(w.bal,true)+'</div><details class="alltime"><summary>All-time totals</summary><div class="g g2" style="margin-top:10px"><div class="stat"><small>Money in</small><b class="in" style="font-size:18px">'+inr(all.inc)+'</b></div><div class="stat"><small>Money out</small><b class="out" style="font-size:18px">'+inr(all.exp)+'</b></div><div class="stat"><small>Transfers in</small><b class="tr" style="font-size:18px">'+inr(all.tin)+'</b></div><div class="stat"><small>Transfers out</small><b class="tr" style="font-size:18px">'+inr(all.tout)+'</b></div></div></details></div>'+
  '<div class="card"><h3>'+periodLabel()+'</h3><div class="g g2" style="gap:10px"><div class="stat"><small>In</small><b class="in" style="font-size:18px">'+inr(t.inc)+'</b></div><div class="stat"><small>Out</small><b class="out" style="font-size:18px">'+inr(t.exp)+'</b></div><div class="stat"><small>Transfers in</small><b class="tr" style="font-size:18px">'+inr(t.tin)+'</b></div><div class="stat"><small>Transfers out</small><b class="tr" style="font-size:18px">'+inr(t.tout)+'</b></div></div></div></div>'+
  periodBar()+
  '<div class="g gside"><div>'+(S.tx.cat!=='all'?'<div style="margin-bottom:10px;display:flex;gap:8px;align-items:center"><span class="pill" aria-pressed="true">'+esc(S.tx.cat)+'</span><button class="link" data-clearcat>Show all</button></div>':'')+ledger(filtered,S.wid)+'</div><div class="card" style="align-self:start"><h3>Where it went <small>tap to filter</small></h3>'+catBars(list,8,true)+'</div></div>';
};
V.analytics=function(){
  var list=periodEntries('all'),use=S.ana.excl?list.filter(function(e){return e.kind!=='oneoff'}):list,t=totals(use);
  var vias=VIA.map(function(v){return [v,sumBy(use.filter(function(e){return e.type==='e'&&e.via===v}),function(e){return e.amt})]});var vmax=Math.max.apply(null,vias.map(function(x){return x[1]}))||1;
  var n=0,w=0;use.forEach(function(e){if(e.kind==='need')n+=e.amt;if(e.kind==='want')w+=e.amt});var np=Math.round(n/((n+w)||1)*100);
  return '<div class="hrow"><div><h1 class="h pt">Analytics</h1><p class="sub">'+use.filter(function(e){return e.type==='e'}).length+' expenses · '+inr(t.exp)+' · '+periodLabel()+'</p></div><button class="switch" role="switch" aria-checked="'+S.ana.excl+'" data-excl><i></i>Exclude one-offs and transfers</button></div>'+periodBar()+
  '<div class="note" style="margin-bottom:14px"><small>✨ AI insight · '+periodLabel()+'</small>'+esc(insight(list))+'</div>'+
  '<div class="g g3" style="margin-bottom:14px"><div class="card" style="grid-column:span 2"><h3>Spending, last 6 months <small>'+(S.ana.excl?'everyday only':'striped = one-offs')+'</small></h3>'+monthBars(S.ana.excl)+'</div><div class="card" style="text-align:center"><h3>Need vs want</h3>'+((n+w)?'':'<p class="sub" style="margin:30px 0">None of these entries are marked need or want yet. Pick one when you log or edit an entry.</p>')+'<div class="donut"'+((n+w)?'':' hidden')+' style="background:conic-gradient(var(--blue) 0 '+np+'%,var(--margin) '+np+'% 100%)"><span>'+np+'%<small>needs</small></span></div><div class="legend" style="justify-content:center'+((n+w)?'':';display:none')+'"><span><i style="background:var(--blue)"></i>Need '+inr(n)+'</span><span><i style="background:var(--margin)"></i>Want '+inr(w)+'</span></div></div></div>'+
  '<div class="g g2"><div class="card"><h3>Top categories <small>tap to see entries</small></h3>'+catBars(use,8,true)+'</div><div class="g" style="align-content:start"><div class="card"><h3>How you paid</h3>'+(vmaxReal(vias)?'':'<p class="sub" style="margin-bottom:8px">How you paid isn’t recorded on these entries. New entries record it from the Paid via buttons.</p>')+vias.map(function(v,i){return '<div class="cat"><span class="nm">'+v[0]+'</span><span class="tk"><i style="width:'+Math.max(2,v[1]/vmax*100)+'%;background:'+CATCOL[i]+'"></i></span><b>'+inr(v[1])+'</b></div>'}).join('')+'</div><div class="card"><h3>By wallet</h3>'+S.wallets.map(function(x){return [x,sumBy(use.filter(function(e){return e.type==='e'&&e.wal===x.id}),function(e){return e.amt})]}).filter(function(x){return x[1]>0}).sort(function(a,b){return b[1]-a[1]}).slice(0,5).map(function(x){return '<div class="cat"><span class="nm">'+x[0].e+' '+esc(x[0].name)+'</span><span class="tk"><i style="width:'+Math.max(2,x[1]/(t.exp||1)*100)+'%;background:'+x[0].c+'"></i></span><b>'+inr(x[1])+'</b></div>'}).join('')+'</div></div></div>';
};
V.settings=function(){
  var secs=[['profile','Profile'],['export','Export'],['categories','Categories'],['paid','Labels'],['account','Account']];
  var body='',pr=CFG.profile,pl=CFG.plan||{};
  if(S.setSec==='profile')body='<div class="card"><h3>Profile</h3><p class="sub" style="margin:-4px 0 14px">Your name and @username inside MBL PFin.</p><label class="field"><span>Display name</span><input class="inp" id="pName" value="'+esc(S.profile.name)+'"></label><label class="field"><span>Username</span><input class="inp" id="pUser" value="'+esc(S.profile.user)+'"></label>'+(pr.phone?'<label class="field"><span>Phone</span><input class="inp" value="'+esc(pr.phone)+'" disabled></label>':'')+(pr.email?'<label class="field"><span>Email</span><input class="inp" value="'+esc(pr.email)+'" disabled></label>':'')+'<button class="btn" data-saveprof>Save changes</button></div>'+waCard();
  if(S.setSec==='export'){if(!S.ex)S.ex={r:'fy',wal:'all'};var R=exRange(S.ex.r),n=S.entries.filter(function(e){return e.date>=R[0]&&e.date<=R[1]&&(S.ex.wal==='all'||e.wal===S.ex.wal||e.to===S.ex.wal)}).length;
    body='<div class="card"><h3>Export your data</h3><p class="sub" style="margin:-4px 0 14px">Download entries as a spreadsheet, an Excel workbook with charts, or a PDF statement.</p><div class="opts" style="margin-bottom:12px">'+[['month','This month'],['last','Last month'],['fy','This financial year'],['lfy','Last financial year'],['custom','Custom']].map(function(x){return '<button class="pill" data-exr="'+x[0]+'" aria-pressed="'+(S.ex.r===x[0])+'">'+x[1]+'</button>'}).join('')+'</div>'+
    (S.ex.r==='custom'?'<div class="two"><label class="field"><span>From</span><input class="inp" type="date" id="exFrom" value="'+R[0]+'" max="'+TODAY+'"></label><label class="field"><span>To</span><input class="inp" type="date" id="exTo" value="'+R[1]+'" max="'+TODAY+'"></label></div>':'')+
    '<label class="field"><span>Wallet</span><select class="inp" id="exWal"><option value="all">All wallets</option>'+S.wallets.map(function(w){return '<option value="'+w.id+'" '+(S.ex.wal===w.id?'selected':'')+'>'+w.e+' '+esc(w.name)+'</option>'}).join('')+'</select></label><p class="sub" style="margin-bottom:12px">'+n+' entries in this range · financial year runs 1 April to 31 March</p><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" data-dl="csv">⬇ CSV</button><button class="btn plain" data-dl="xlsx">⬇ Excel</button><button class="btn plain" data-dl="pdf">⬇ PDF statement</button></div></div>'}
  if(S.setSec==='categories'){var tot=0;CATS.forEach(function(g){tot+=g[1].length});body='<div class="card"><h3>Categories <small>'+tot+'</small></h3><label class="search" style="margin-bottom:6px"><span aria-hidden="true">🔍</span><input id="catq" placeholder="Find a category"></label><div id="catlist">'+CATS.map(function(g){return '<div class="cgrp" data-cg="'+esc(g[0])+'"><h4>'+esc(g[0])+'<span>'+g[1].length+'</span></h4><div class="chips">'+g[1].map(function(c){return '<span class="pill" data-cn="'+esc(c[0].toLowerCase())+'">'+c[1]+' '+esc(c[0])+'</span>'}).join('')+'<button class="pill" data-addcat="'+esc(g[0])+'">＋ Add</button></div></div>'}).join('')+'</div></div>';}
  if(S.setSec==='paid')body='<div class="g"><div class="card"><h3>Paid via</h3><p class="sub" style="margin:-4px 0 12px">How money left your hands. Shown on every entry and in Analytics.</p><div class="chips">'+VIA.map(function(v){return '<span class="pill">'+v+'</span>'}).join('')+'</div></div><div class="card"><h3>Labels</h3><p class="sub" style="margin:-4px 0 12px">Free tags for things like a trip or a project. Need, want and one-off live in the spending type now.</p><div class="chips">'+(CFG.labels||[]).map(function(l){return '<span class="pill">'+esc(l.name)+'</span>'}).join('')+'<button class="pill" data-addlabel>＋ Add label</button></div></div></div>';
  if(S.setSec==='plan')body='<div class="card"><h3>Your plan</h3><p style="font-size:22px;font-weight:800">'+esc(pl.label||'Free')+'</p><p class="sub">'+esc(pl.line||'')+'</p><div style="margin-top:12px"><button class="btn plain" data-go="pro">Manage plan</button></div></div>';
  if(S.setSec==='account')body='<div class="g"><div class="card"><h3>Sign out</h3><p class="sub" style="margin:-4px 0 12px">Sign out of MBL PFin on this device.</p><button class="btn plain" data-signout>Sign out</button></div><div class="dz"><h3 style="font-size:17px;margin-bottom:6px">Delete account</h3><p class="sub" style="margin-bottom:12px">Permanently deletes your account and every entry. Export first if you want a copy.</p><button class="btn danger" data-delacct>Delete account</button></div></div>';
  return '<div class="hrow"><div><h1 class="h pt">Settings</h1><p class="sub">Profile, data and categories.</p></div></div><div class="set"><nav aria-label="Settings sections">'+secs.map(function(s){return '<button data-sec="'+s[0]+'" aria-current="'+(S.setSec===s[0])+'">'+s[1]+'</button>'}).join('')+'</nav><div>'+body+'</div></div>';
};
function waCard(){var w=CFG.whatsapp;if(!w)return '';return '<div class="card" style="margin-top:14px"><h3>WhatsApp</h3><p class="sub" style="margin:-4px 0 12px">Log entries by sending a text or voice note on WhatsApp. Nothing is saved until you tap Add.</p>'+(!w.enabled?'<p class="sub">Coming soon.</p>':w.connected?'<div style="display:flex;justify-content:space-between;align-items:center;gap:10px"><span>Connected to '+esc(w.phone_masked||'')+'</span><button class="btn danger" data-wadisc>Disconnect</button></div>':'<p class="sub" style="margin-bottom:10px">Message the MBL PFin bot and verify with an OTP to connect.</p>'+(w.bot_number?'<a class="btn" href="https://wa.me/'+esc(w.bot_number)+'?text=Hi" target="_blank" rel="noreferrer">Open WhatsApp</a>':''))+'</div>'}
function exRange(r){var fy=TM>=3?TY:TY-1;if(r==='month')return [ymd(TY,TM,1),TODAY];if(r==='last'){var p=prevYM(TY,TM);return [ymd(p[0],p[1],1),ymd(p[0],p[1],dim(p[0],p[1]))]}if(r==='lfy')return [(fy-1)+'-04-01',fy+'-03-31'];if(r==='custom')return [S.ex.from||ymd(TY,TM,1),S.ex.to||TODAY];return [fy+'-04-01',TODAY]}
V.pro=function(){var pl=CFG.plan||{};
  return '<div class="hrow"><div><h1 class="h pt">MBL PFin Pro</h1><p class="sub">'+(pl.active?'You’re on Pro. Thanks for backing an independent app.':'Unlimited entries, wallets and insights.')+'</p></div></div>'+
  '<div class="g gside"><div class="card" style="background:var(--ink);color:#fff;box-shadow:6px 6px 0 var(--saffron)"><small style="color:var(--saffron);font-weight:700">Current plan</small><p style="font-size:30px;font-weight:800;letter-spacing:-.03em">'+esc(pl.label||'Free')+'</p><p style="color:#C6CEE6">'+esc(pl.line||'')+'</p><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:16px">'+(pl.active?'<a class="btn" href="/pro">Update payment method</a><a class="btn plain" href="/pro">Cancel subscription</a>':'<a class="btn" href="/pro">Upgrade to Pro</a>')+'</div></div>'+
  '<div class="card"><h3>What Pro gives you</h3>'+['Unlimited entries','Unlimited wallets and categories','Unlimited AI insights','Export any date range','New features first','Priority support'].map(function(x){return '<div class="inv"><span>✓ '+x+'</span></div>'}).join('')+'</div></div>'+
  '<div class="card" style="margin-top:14px"><h3>Invoices</h3><p class="sub">Razorpay emails a receipt for every payment. Payment changes and cancelling are on the subscription page.</p></div>';
};

/* ---------- navigation ---------- */
var TITLES={dashboard:'Home',transactions:'Entries',wallets:'Wallets',wallet:'Wallet',analytics:'Insights',settings:'Settings',pro:'Pro'};
var URLS={dashboard:'tracker/dashboard',transactions:'tracker/transactions',wallets:'tracker/wallets',wallet:'tracker/wallets/',analytics:'tracker/analytics',settings:'tracker/settings',pro:'tracker/pro'};
function render(keepScroll){
  var y=$('#scroll').scrollTop;
  $('#view').innerHTML=V[S.view]();
  $('#ttl').textContent=S.view==='wallet'?W(S.wid).name:TITLES[S.view];var avb=$('.top .av');if(avb)avb.textContent=((S.profile.name||S.profile.user||'').trim().charAt(0)||'•').toUpperCase();
  API.url('/'+URLS[S.view]+(S.view==='wallet'?(W(S.wid).uuid||''):''));document.title=(S.view==='wallet'?W(S.wid).name:TITLES[S.view])+' · MBL PFin';
  var navKey=S.view==='wallet'?'wallets':S.view==='pro'&&isMobile()?'settings':S.view;
  $$('[data-go]').forEach(function(b){if(b.closest('.tabs')||b.closest('.bnav')){b.dataset.go===navKey?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current')}});
  if(keepScroll)$('#scroll').scrollTop=y;else $('#scroll').scrollTop=0;
}
function isMobile(){return $('#app').clientWidth<=760}
function go(v,opts){S.view=v;if(v!=='transactions')S.tx.cat='all';if(opts&&opts.wid)S.wid=opts.wid;S.tx.limit=30;render();$('#view').focus({preventScroll:true})}

/* ---------- toast ---------- */
var tt,undoFn=null;
function toast(msg,undo){$('#toastMsg').textContent=msg;var u=$('#toastUndo');undoFn=undo||null;u.hidden=!undo;var t=$('#toast');t.classList.add('show');clearTimeout(tt);tt=setTimeout(function(){t.classList.remove('show');undoFn=null},4200)}
document.addEventListener('click',function(ev){if(!ev.target.closest||!ev.target.closest('#toastUndo'))return;if(undoFn){var f=undoFn;undoFn=null;$('#toast').classList.remove('show');f()}});

/* ---------- sheets ---------- */
var lastFocus=null;
// a form redraws itself by reopening its sheet (a badge was picked): keep the reader's place then
/* 100000 reads as 1,00,000 while typing; every reader strips the commas again */
function commas(v){var s=String(v==null?'':v).replace(/[^\d.\-−]/g,''),sign=/^[-−]/.test(s)?s.charAt(0):'',p=s.replace(/[-−]/g,'').split('.'),i=p[0].replace(/^0+(?=\d)/,'');
  if(i.length>3)i=i.slice(0,-3).replace(/\B(?=(\d\d)+(?!\d))/g,',')+','+i.slice(-3);
  return sign+i+(p.length>1?'.'+p.slice(1).join(''):'')}
document.addEventListener('input',function(e){var t=e.target;if(!t||!t.matches||!t.matches('.mbl input[inputmode="decimal"]'))return;
  var clean=/[^\d.\-−]/g,at=t.selectionStart,n=t.value.slice(0,at).replace(clean,'').length,v=commas(t.value);if(v===t.value)return;
  t.value=v;for(var i=0;i<v.length&&n>0;i++)if(!/,/.test(v.charAt(i)))n--;t.setSelectionRange(i,i)},true);
function openSheet(html){var L=$('#layer'),old=L.classList.contains('open')&&L.querySelector('.sb'),was=old&&L.querySelector('#shTitle'),a=document.activeElement,key='';
  var title=was?was.textContent:null,top=old?old.scrollTop:0;
  if(old&&a&&L.contains(a)&&a.matches(':focus-visible')){var d=Object.keys(a.dataset)[0];key=a.id?'#'+CSS.escape(a.id):d?'[data-'+d.replace(/[A-Z]/g,'-$&').toLowerCase()+'="'+CSS.escape(a.dataset[d])+'"]':''}
  if(!old)lastFocus=a;$('#toast').classList.remove('show');L.innerHTML='<div class="sheet"><div class="handle"></div>'+html+'</div>';L.classList.add('open');
  if(old)L.firstChild.style.animation='none'; /* already open: redraw without sliding in again, which looks like a reload */
  Array.prototype.forEach.call(L.querySelectorAll('input[inputmode="decimal"]'),function(x){x.value=commas(x.value)});
  var now=L.querySelector('#shTitle');
  // the same form again, with no error to show: stay put instead of jumping to the first field
  if(old&&now&&now.textContent===title&&!L.querySelector('.err,.bad')){var keep=function(){var sb=L.querySelector('.sb');if(sb)sb.scrollTop=top};keep();queueMicrotask(keep);setTimeout(function(){keep();var k=key&&L.querySelector(key);if(k)k.focus({preventScroll:true})},30);return}
  if(L.querySelector('.sb .bad,.sb .err:not(:empty)')){queueMicrotask(function(){showMissing(L)});return}
  var f=L.querySelector('input:not([disabled]),button.x');setTimeout(function(){(L.querySelector('[data-autofocus]')||f||L).focus()},30)}
function closeSheet(){cancelVoice();var L=$('#layer');L.classList.remove('open');L.innerHTML='';if(lastFocus&&document.body.contains(lastFocus))lastFocus.focus()}
document.addEventListener('click',function(e){if(e.target&&e.target.id==='layer')closeSheet()});
document.addEventListener('keydown',function(e){if(e.key==='Escape'&&$('#layer').classList.contains('open'))closeSheet()});

/* entry form (add / edit) */
var F;
function recentCats(){var seen=[],out=[];S.entries.slice().reverse().forEach(function(e){if(e.type==='e'&&CATMAP[e.cat]&&e.cat!=='Uncategorised'&&seen.indexOf(e.cat)<0&&out.length<6){seen.push(e.cat);out.push(e.cat)}});return out}
function catOptions(type,sel){return CATS.filter(function(g){return type==='i'?g[0]==='Income':g[0]!=='Income'}).map(function(g){return '<optgroup label="'+esc(g[0])+'">'+g[1].map(function(c){return '<option value="'+esc(c[0])+'" '+(sel===c[0]?'selected':'')+'>'+c[1]+' '+esc(c[0])+'</option>'}).join('')+'</optgroup>'}).join('')}
function walOptions(sel){return S.wallets.map(function(w){return '<option value="'+w.id+'" '+(sel===w.id?'selected':'')+'>'+w.e+' '+esc(w.name)+'</option>'}).join('')}
function entryForm(edit,preset){
  F=edit?JSON.parse(JSON.stringify(edit)):{type:'e',amt:'',desc:'',date:TODAY,wal:(preset&&preset.wal)||defPot(),to:defPot(1),cat:'',kind:null,via:'UPI',note:'',labels:[],rec:false,voice:false};
  F.editing=!!edit;drawForm();
}
/* quick picks always include whatever is chosen below, so the two never seem to disagree */
function pickCats(chosen){var r=recentCats();return chosen&&r.indexOf(chosen)<0?[chosen].concat(r):r}
function drawForm(err){
  err=err||{};
  var t=F.type;
  openSheet('<div class="sh"><h2 id="shTitle">'+(F.editing?'Edit entry':'New entry')+'</h2><button class="x" data-close aria-label="Close">✕</button></div><div class="sb">'+
  (F.editing?'':'<div class="voicebox"><button class="mic" id="fMic" type="button" aria-label="Speak the entry">'+micSvg()+'</button><div id="vText"><b>Tap and say it</b><small>Try “Paid 450 for groceries from salary account by UPI”</small></div></div>')+
  '<div class="typeseg" role="group" aria-label="Type"><button type="button" data-t="e" aria-pressed="'+(t==='e')+'">Expense</button><button type="button" data-t="i" aria-pressed="'+(t==='i')+'">Income</button><button type="button" data-t="t" aria-pressed="'+(t==='t')+'">Transfer</button></div>'+
  '<label class="field"><span>Amount</span><div class="amt-in'+(err.amt?' bad':'')+'"><span>₹</span><input id="fAmt" inputmode="decimal" value="'+esc(F.amt)+'" placeholder="0" '+(F.editing?'data-autofocus':'')+'></div>'+(err.amt?'<span class="err">'+err.amt+'</span>':'')+'</label>'+
  '<label class="field"><span>Description</span><input class="inp'+(err.desc?' bad':'')+'" id="fDesc" value="'+esc(F.desc)+'" placeholder="'+(t==='t'?'e.g. Monthly top-up':'e.g. Lunch with a client')+'">'+(err.desc?'<span class="err">'+err.desc+'</span>':'')+'</label>'+
  '<div class="two"><label class="field"><span>Date</span><input class="inp" type="date" id="fDate" value="'+F.date+'" max="'+TODAY+'"></label><label class="field"><span>'+(t==='t'?'From wallet':'Wallet')+'</span><select class="inp" id="fWal">'+walOptions(F.wal)+'</select></label></div>'+
  (t==='t'?'<label class="field"><span>To wallet</span><select class="inp'+(err.to?' bad':'')+'" id="fTo">'+walOptions(F.to)+'</select>'+(err.to?'<span class="err">'+err.to+'</span>':'')+'</label>':
   '<div class="field"><span>Category</span>'+(t==='e'?'<div class="recent">'+pickCats(F.cat).map(function(c){return '<button type="button" class="pill" data-rc="'+esc(c)+'" aria-pressed="'+(F.cat===c)+'">'+(CATMAP[c]||{e:'•'}).e+' '+esc(c)+'</button>'}).join('')+'</div>':'')+'<select class="inp'+(err.cat?' bad':'')+'" id="fCat" aria-label="Category"><option value="">Choose a category</option>'+catOptions(t,F.cat)+'</select>'+(err.cat?'<span class="err">'+err.cat+'</span>':'')+'</div>'+
   (t==='e'?'<div class="field"><span>Spending type</span><div class="opts">'+[['need','Need'],['want','Want'],['oneoff','One-off']].map(function(k){return '<button type="button" class="pill" data-kind="'+k[0]+'" aria-pressed="'+(F.kind===k[0])+'">'+k[1]+'</button>'}).join('')+'</div></div>':''))+
  '<div class="field"><span>Paid via</span><div class="opts">'+VIA.map(function(v){return '<button type="button" class="pill" data-via="'+v+'" aria-pressed="'+(F.via===v)+'">'+v+'</button>'}).join('')+'</div></div>'+
  '<label class="field"><span>Note <span style="font-weight:500;color:var(--grey)">(optional)</span></span><input class="inp" id="fNote" value="'+esc(F.note||'')+'" placeholder="Anything you’ll want to remember"></label>'+
  (t!=='t'?'<button type="button" class="switch" role="switch" aria-checked="'+(!!F.rec)+'" id="fRec"><i></i>Repeat every month</button>':'')+
  '</div><div class="sf"><button class="btn plain" data-close>Cancel</button><button class="btn" id="fSave">'+(F.editing?'Save changes':'Log entry')+'</button></div>');
}
function readForm(){var g=function(id){var el=$('#'+id);return el?el.value:null};F.amt=g('fAmt');F.desc=g('fDesc');F.date=g('fDate')||TODAY;F.wal=g('fWal');if(F.type==='t')F.to=g('fTo');else F.cat=g('fCat')||F.cat;F.note=g('fNote')}
function saveForm(){
  readForm();var err={},a=parseFloat(String(F.amt).replace(/[,₹\s]/g,''));
  if(!(a>0))err.amt='Enter an amount above ₹0.';else if(a>1500000)err.amt='Entries can be up to ₹15,00,000.';
  if(!F.desc||!F.desc.trim())err.desc='Add a short description so you recognise it later.';
  if(F.type!=='t'&&!F.cat)err.cat='Choose a category.';
  if(F.type==='t'&&F.to===F.wal)err.to='Pick a different wallet to move money to.';
  if(Object.keys(err).length){drawForm(err);return}
  var e={type:F.type,amt:a,desc:F.desc.trim(),date:F.date,wal:F.wal,to:F.type==='t'?F.to:undefined,cat:F.type==='t'?'Transfer':F.cat,kind:F.type==='e'?F.kind:null,via:F.via,note:(F.note||'').trim(),labels:[],rec:!!F.rec,voice:!!F.voice};
  var old=F.editing?S.entries.filter(function(x){return x.id===F.id})[0]:null;
  e.id=old?old.id:'n'+Date.now();if(old&&F.inv)e.inv=F.inv;
  commit(e,old,function(){place(e,old);
    if(old){render(true);toast('Saved');return}
    var p=dparts(e.date);S.year=p.y;if(S.mode==='month')S.month=p.m;render(true);toast('Logged: '+e.desc+', '+inr(e.amt),function(){undoCreate(e)})});
}
function applyBal(e,dir){if(e.type==='i')W(e.wal).bal+=dir*e.amt;else if(e.type==='e')W(e.wal).bal-=dir*e.amt;else{W(e.wal).bal-=dir*e.amt;W(e.to).bal+=dir*e.amt}}
function removeEntry(id,silent){var i=S.entries.findIndex(function(x){return x.id===id});if(i<0)return;var e=S.entries[i];applyBal(e,-1);S.entries.splice(i,1);render(true);if(silent)return;
  var key=e.sid||e.tid||e.id;DELQ[key]=setTimeout(function(){delete DELQ[key];Promise.resolve(API.remove(serverRef(e))).then(function(){API.reload()},function(err){toast(errMsg(err));API.reload()})},5000);API.hold(key);
  toast('Deleted: '+e.desc,function(){clearTimeout(DELQ[key]);delete DELQ[key];API.release(key);S.entries.splice(i,0,e);applyBal(e,1);render(true)})}
function detailBase(id,confirm){
  var e=S.entries.filter(function(x){return x.id===id})[0];if(!e)return;var w=W(e.wal),c=CATMAP[e.cat];
  var cls=e.type==='i'?'in':e.type==='t'?'tr':'out',lab=e.type==='i'?'Income':e.type==='t'?'Transfer':'Expense',p=dparts(e.date);
  openSheet('<div class="sh"><h2 id="shTitle" style="font-family:var(--hand);font-weight:700;font-size:22px">'+esc(e.desc)+'</h2><button class="x" data-close aria-label="Close">✕</button></div><div class="sb">'+
  '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px"><span class="bigamt '+cls+'">'+(e.type==='i'?'+':e.type==='t'?'':'−')+inr(e.amt,true)+'</span><span class="tag '+(e.type==='e'?'want':e.type==='i'?'rec':'need')+'" style="font-size:13px;padding:3px 10px">'+lab+'</span></div>'+
  '<dl class="dl"><dt>Date</dt><dd>'+DOW[new Date(p.y,p.m,p.d).getDay()]+', '+p.d+' '+MONL[p.m]+' '+p.y+'</dd>'+
  (e.type==='t'?'<dt>From</dt><dd>'+w.e+' '+esc(w.name)+'</dd><dt>To</dt><dd>'+W(e.to).e+' '+esc(W(e.to).name)+'</dd>':'<dt>Wallet</dt><dd>'+w.e+' '+esc(w.name)+'</dd><dt>Category</dt><dd>'+(c?c.e+' ':'')+esc(e.cat)+'</dd>')+
  (e.via?'<dt>Paid via</dt><dd>'+esc(e.via)+'</dd>':'')+(e.kind?'<dt>Spending type</dt><dd><span class="tag '+e.kind+'">'+(e.kind==='oneoff'?'One-off':e.kind==='need'?'Need':'Want')+'</span></dd>':'')+(e.note?'<dt>Note</dt><dd style="font-family:var(--hand);font-size:17px">“'+esc(e.note)+'”</dd>':'')+(e.rec?'<dt>Repeats</dt><dd>Every month</dd>':'')+(e.voice?'<dt>Logged by</dt><dd>🎤 Voice</dd>':'')+(e.wa?'<dt>Logged by</dt><dd>'+WA_TAG+'</dd>':'')+'</dl>'+
  (confirm?'<div class="confirm"><b>Delete this entry?</b><p style="font-size:14px;margin-top:4px">'+(e.type==='t'?'Both sides of the transfer will be removed and both wallet balances updated.':'It will be removed and '+esc(w.name)+'’s balance updated.')+' You can undo for a few seconds.</p></div>':'')+
  '</div><div class="sf">'+(confirm?'<button class="btn plain" data-detail="'+id+'">Keep it</button><button class="btn dangerfill" data-dodelete="'+id+'">Delete entry</button>':'<button class="btn danger" data-askdelete="'+id+'">Delete</button><button class="btn plain" data-dup="'+id+'">Duplicate</button><button class="btn" data-edit="'+id+'">Edit</button>')+'</div>');
}

/* voice demo */
var SR=window.SpeechRecognition||window.webkitSpeechRecognition,recog=null;
function parseVoice(s){
  var t=s.replace(/,/g,''),m=t.match(/(\d+(?:\.\d+)?)\s*(k|thousand|lakh)?/i),amt=m?parseFloat(m[1])*(m[2]?({k:1000,thousand:1000,lakh:100000})[m[2].toLowerCase()]:1):'';
  var type=/receiv|salary credit|got paid|credited|invoice/i.test(t)?'i':/transfer|move/i.test(t)?'t':'e';
  var cat='';var map=[[/grocer|vegetable|milk|fruit/i,'Groceries'],[/coffee|cappuccino|chai|tea/i,'Coffee'],[/swiggy|zomato|deliver/i,'Food delivery'],[/lunch|dinner|breakfast/i,'Eating out'],[/fuel|petrol|diesel/i,'Car fuel'],[/auto|cab|uber|ola|rapido/i,'Cabs and autos'],[/temple|donation/i,'Donations'],[/electric|broadband|internet|wifi/i,'Mobile and internet'],[/salary/i,'Salary'],[/consult|invoice|client/i,'Consulting income']];
  for(var i=0;i<map.length;i++)if(map[i][0].test(t)){cat=map[i][1];break}
  var wal='w1';S.wallets.forEach(function(w){if(t.toLowerCase().indexOf(w.name.toLowerCase().split(' ')[0])>-1)wal=w.id});if(/emergency/i.test(t))wal='w3';
  var via=/cash/i.test(t)?'Cash':/card/i.test(t)?'Card':/bank|neft|imps/i.test(t)?'Bank':'UPI';
  var desc=t.replace(m?m[0]:'','').replace(/\b(paid|spent|for|on|from|by|via|using|upi|cash|card|rupees|rs|salary account|account|the|a)\b/gi,' ').replace(/\s+/g,' ').trim();desc=desc?desc.charAt(0).toUpperCase()+desc.slice(1):cat;
  return {amt:amt,type:type,cat:cat,wal:wal,via:via,desc:desc,kind:type==='e'?(/coffee|lunch|dinner|swiggy|zomato|movie/i.test(t)?'want':'need'):null};
}
/* the words we heard, with commas in the amounts */
function spoken(s){return esc(String(s).replace(/(^|[^\d.,])(\d{4,})/g,function(m,a,n){return a+commas(n)}))}
function applyVoice(s){readForm();var v=$('#vText');if(v)v.innerHTML='<span class="heard">“'+spoken(s)+'”</span><small>Working it out…</small>';
  Promise.resolve(API.parseVoice(s,F.type==='t'?'transfer':'entry')).then(function(r){if(!r)throw new Error('');readForm();F.voice=true;
    if(r.type)F.type=r.type;if(r.amt)F.amt=r.amt;if(r.desc)F.desc=r.desc;if(r.note)F.note=r.note;else if(F.voiceNote&&F.note===F.voiceNote)F.note='';F.voiceNote=r.note||'';if(r.date&&r.date<=TODAY)F.date=r.date;
    if(F.type==='t'){if(r.wal)F.wal=r.wal;if(r.to)F.to=r.to;F.cat=''}else{if(r.cat&&CATMAP[r.cat])F.cat=r.cat;if(r.wal)F.wal=r.wal;if(r.via)F.via=r.via}
    drawForm();var v2=$('#vText');if(v2)v2.innerHTML='<span class="heard">“'+spoken(s)+'”</span><small>'+(r.amt?'Filled in from what you said. Check it, then log it.':'Couldn’t find an amount. Fill it in, then log it.')+'</small>'},
   function(err){var v3=$('#vText');if(v3)v3.innerHTML='<span class="heard">“'+spoken(s)+'”</span><small>'+esc(errMsg(err)==='Couldn’t save. Check your connection and try again.'?'Couldn’t work that out. Fill it in below.':errMsg(err))+'</small>'})}
function voiceBtn(on){var m=$('#fMic');if(m){m.classList.toggle('live',on);m.setAttribute('aria-label',on?'Stop listening':'Speak your entry')}}
function voiceMsg(h){var v=$('#vText');if(v)v.innerHTML=h}
function cancelVoice(){if(recog){recog.cancel();recog=null}}
function startVoice(){
  if(recog){recog.stop();return}
  if(SR){try{var r=new SR(),err=null;r.lang='en-IN';r.interimResults=true;voiceBtn(true);voiceMsg('<b>Listening…</b><small>Say the amount, what it was for and the wallet</small>');
    recog=listen(r,{text:function(s){voiceMsg('<span class="heard">“'+spoken(s)+'”</span>')},
      error:function(code){err=code},
      done:function(s){recog=null;voiceBtn(false);if(s){applyVoice(s);return}voiceMsg('<b>'+(err==='not-allowed'?'Microphone access is blocked':'Didn’t catch that')+'</b><small>'+(err==='not-allowed'?'Allow the microphone in your browser settings, or type below.':'Tap the mic and try again, or type below.')+'</small>')}});
    return}catch(e){recog=null;voiceBtn(false)}}
  voiceMsg('<b>Voice isn’t available in this browser</b><small>Use Chrome or Safari for voice, or type below.</small>');
}

function defPot(n){var p=S.wallets.filter(function(w){return isPot(w)}),ev=p.filter(function(w){return w.g==='everyday'});var l=ev.concat(p.filter(function(w){return w.g!=='everyday'}));return (l[n||0]||l[0]||S.wallets[0]||{}).id}
/* other sheets */
function newWallet(edit){var w=edit?W(S.wid):null;openSheet('<div class="sh"><h2 id="shTitle">'+(w?'Edit wallet':'New wallet')+'</h2><button class="x" data-close aria-label="Close">✕</button></div><div class="sb"><label class="field"><span>Name</span><input class="inp" id="nwName" value="'+esc(w?w.name:'')+'" placeholder="e.g. Kotak savings" data-autofocus></label><div class="field"><span>Group</span><div class="opts">'+GROUPS.map(function(g){return '<button type="button" class="pill" data-nwg="'+g[0]+'" aria-pressed="'+((w?w.g:'everyday')===g[0])+'">'+g[1]+'</button>'}).join('')+'</div></div>'+(w?'':PLACES.length?'<p class="sub" style="margin:0 0 10px">Money already sitting in an account? Set it as that account’s opening balance in Accounts. Pots don’t have one.</p>':'<label class="field"><span>Opening balance</span><input class="inp" id="nwBal" inputmode="decimal" placeholder="0"></label>')+(PLACES.length&&(!w||isPot(w))?'<div class="two"><label class="field"><span>Main account</span><select class="inp" id="nwHome"><option value="">None yet</option>'+PLACES.map(function(p){return '<option value="'+p.id+'" '+(w&&w.home===p.id?'selected':'')+'>'+p.e+' '+esc(p.name)+'</option>'}).join('')+'</select></label><label class="field"><span>UPI account <span style="font-weight:500;color:var(--grey)">(optional)</span></span><select class="inp" id="nwUpi"><option value="">Same as main</option>'+PLACES.map(function(p){var c=w&&PL_CFG.wallets[w.id]||{};return '<option value="'+p.id+'" '+(c.upi===p.id?'selected':'')+'>'+p.e+' '+esc(p.name)+'</option>'}).join('')+'</select></label></div><label class="field"><span>Cash account <span style="font-weight:500;color:var(--grey)">(optional)</span></span><select class="inp" id="nwCash"><option value="">Same as main</option>'+PLACES.map(function(p){var c=w&&PL_CFG.wallets[w.id]||{};return '<option value="'+p.id+'" '+(c.cash===p.id?'selected':'')+'>'+p.e+' '+esc(p.name)+'</option>'}).join('')+'</select></label><p class="sub" style="margin:-6px 0 12px">Entries are placed in these accounts by how you paid. You can change it on any entry.</p>':'')+'<div class="field"><span>Icon</span><div class="opts">'+['💰','🏦','💳','📱','💵','✈️','🏗️','🎯'].map(function(e,i){return '<button type="button" class="pill" data-nwe="'+e+'" aria-pressed="'+((w?w.e:'💰')===e)+'" style="font-size:18px">'+e+'</button>'}).join('')+'</div></div>'+(w&&isPot(w)?'<button type="button" class="switch" role="switch" aria-checked="false" id="nwPerson" style="margin-top:4px"><i></i>This is a person or a loan, not a pot</button><p class="sub" style="margin:6px 0 0">It moves to Owed. Past transfers to and from it count as lending and repaying, not spending.</p>':'')+'<p class="err" id="nwErr"></p></div><div class="sf"><button class="btn plain" data-close>Cancel</button><button class="btn" id="nwSave" data-edit-wal="'+(w?'1':'')+'">'+(w?'Save wallet':'Create wallet')+'</button></div>')}
function addRec(){openSheet('<div class="sh"><h2 id="shTitle">Add recurring entry</h2><button class="x" data-close aria-label="Close">✕</button></div><div class="sb"><label class="field"><span>What is it?</span><input class="inp" id="rDesc" placeholder="e.g. Car EMI" data-autofocus></label><div class="two"><label class="field"><span>Amount</span><input class="inp" id="rAmt" inputmode="decimal" placeholder="0"></label><label class="field"><span>Day of month</span><select class="inp" id="rDay">'+Array.from({length:28},function(_,i){return '<option>'+(i+1)+'</option>'}).join('')+'</select></label></div><div class="field"><span>Type</span><div class="opts"><button type="button" class="pill" data-rtype="e" aria-pressed="true">Expense</button><button type="button" class="pill" data-rtype="i" aria-pressed="false">Income</button></div></div><div class="two"><label class="field"><span>Category</span><select class="inp" id="rCat"><option value="">Choose…</option>'+catOptions('e','')+'</select></label><label class="field"><span>Pot</span><select class="inp" id="rWal">'+potOptions((S.wallets.filter(isPot)[0]||{}).id)+'</select></label></div><p class="sub">It’s added automatically at 6:00 am on that day, with a “Repeats” tag.</p><p class="err" id="rErr"></p></div><div class="sf"><button class="btn plain" data-close>Cancel</button><button class="btn" id="rSave">Add recurring</button></div>')}
function cancelPro(){openSheet('<div class="sh"><h2 id="shTitle">Before you go</h2><button class="x" data-close aria-label="Close">✕</button></div><div class="sb"><div class="note" style="margin-bottom:14px"><small>A one-time offer</small>Stay on Pro for ₹764 a year instead of ₹899: 15% off every renewal, for as long as you stay.</div><p class="sub">If you cancel, Pro stays active until 31 March 2027. After that you move to Free and keep everything you’ve logged.</p></div><div class="sf"><button class="btn danger" data-close data-toast="Subscription cancelled. Pro stays active until 31 March 2027 (prototype)">Cancel anyway</button><button class="btn" data-close data-toast="15% discount applied (prototype)">Keep Pro at 15% off</button></div>')}
function delAcct(){openSheet('<div class="sh"><h2 id="shTitle" style="color:var(--red)">Delete your account?</h2><button class="x" data-close aria-label="Close">✕</button></div><div class="sb"><p>This permanently deletes your account, '+S.wallets.length+' wallets and '+S.entries.length+' entries. It can’t be undone.</p><label class="field" style="margin-top:12px"><span>Type DELETE to confirm</span><input class="inp" id="delTxt" autocomplete="off" data-autofocus></label></div><div class="sf"><button class="btn plain" data-close>Keep my account</button><button class="btn dangerfill" id="delGo" disabled>Delete account</button></div>')}

function catSheet(group){var inc=group==='Income';openSheet('<div class="sh"><h2 id="shTitle">New category</h2><button class="x" data-close aria-label="Close">✕</button></div><div class="sb"><label class="field"><span>Name</span><input class="inp" id="ncName" placeholder="e.g. Pet care" data-autofocus></label><div class="two"><label class="field"><span>Icon</span><input class="inp" id="ncIcon" placeholder="🐾" maxlength="4"></label><label class="field"><span>For</span><select class="inp" id="ncType"><option value="expense" '+(inc?'':'selected')+'>Spending</option><option value="income" '+(inc?'selected':'')+'>Income</option></select></label></div><p class="sub">'+(group&&!inc?'It joins '+esc(group)+' when the name fits that group, otherwise Other.':'')+'</p><p class="err" id="ncErr"></p></div><div class="sf"><button class="btn plain" data-close>Cancel</button><button class="btn" id="ncSave">Add category</button></div>')}
function labelSheet(){openSheet('<div class="sh"><h2 id="shTitle">New label</h2><button class="x" data-close aria-label="Close">✕</button></div><div class="sb"><label class="field"><span>Name</span><input class="inp" id="nlName" placeholder="e.g. Goa trip" data-autofocus></label><p class="err" id="nlErr"></p></div><div class="sf"><button class="btn plain" data-close>Cancel</button><button class="btn" id="nlSave">Add label</button></div>')}
var AKIND=[['bank','Bank','🏦'],['cash','Cash','💵'],['broker','Broker','📈']];
function acctSheet(pid){var p=pid?PLMAP[pid]:null,k=p?p.akind:'bank';openSheet('<div class="sh"><h2 id="shTitle">'+(p?'Edit account':'New account')+'</h2><button class="x" data-close aria-label="Close">✕</button></div><div class="sb"><label class="field"><span>Name</span><input class="inp" id="naName" value="'+esc(p?p.name:'')+'" placeholder="e.g. HDFC Salary" data-autofocus></label><div class="field"><span>Type</span><div class="opts">'+AKIND.map(function(x){return '<button type="button" class="pill" data-nak="'+x[0]+'" aria-pressed="'+(k===x[0])+'">'+x[2]+' '+x[1]+'</button>'}).join('')+'</div></div><label class="field"><span>What it’s for <span style="font-weight:500;color:var(--grey)">(optional)</span></span><input class="inp" id="naNote" value="'+esc(p&&p.note||'')+'" placeholder="e.g. Salary lands here, EMIs go out"></label>'+openFields(pid)+closeFields(pid)+'<p class="err" id="naErr"></p></div><div class="sf"><button class="btn plain" data-close>Cancel</button><button class="btn" id="naSave" data-pid="'+(pid||'')+'">'+(p?'Save account':'Add account')+'</button></div>')}

/* account opening lines: one per pot (per fund per pot on a broker account). Pots have none of their own. */
function dayBefore(d){var x=new Date(d+'T00:00:00Z');x.setUTCDate(x.getUTCDate()-1);return x.toISOString().slice(0,10)}
function olCss(){if(document.querySelector('#olcss'))return;var st=document.createElement('style');st.id='olcss';st.textContent=
 '.olrows{display:flex;flex-direction:column;gap:8px;margin:0 0 8px}.olrow{display:grid;grid-template-columns:1fr 1fr 36px;gap:6px;align-items:center;padding:8px;border:1.5px solid var(--rule);border-radius:12px;background:#fff}'+
 '.olrow .olf{grid-column:1/-1;display:none}.olw.broker .olrow .olf{display:block}.olsum{display:flex;justify-content:space-between;gap:8px;font-size:14px;margin:2px 0}.olsum b.bad{color:var(--red)}.olsum b.ok{color:var(--green)}'+
 '.afv{display:flex;gap:4px;margin:4px 0 8px}.afv button{font:inherit;font-size:12px;font-weight:700;padding:4px 10px;border-radius:999px;border:1.5px solid var(--rule);background:#fff;color:var(--ink);cursor:pointer}.afv button[aria-pressed=true]{background:var(--ink);color:#fff;border-color:var(--ink)}'+
 '.rcsplit .olrow{grid-template-columns:1fr 1fr}.rcsplit .olrow small{grid-column:1/-1;color:var(--grey);font-size:12px}';
 document.head.appendChild(st)}
function olPots(){return S.wallets.filter(function(w){return isPot(w)&&w.g!=='biz'})}
function potOpt(w,sel){return w.home?'<option value="'+w.id+'" '+(w.id===sel?'selected':'')+'>'+w.e+' '+esc(w.name)+'</option>':'<option value="'+w.id+'" disabled>'+w.e+' '+esc(w.name)+': give it a main account first</option>'}
function homelessNote(){var h=olPots().filter(function(w){return !w.home});return h.length?'<p class="sub" style="margin:0 0 8px">'+esc(h.map(function(w){return w.name}).join(', '))+(h.length>1?' have':' has')+' no main account yet, so '+(h.length>1?'they':'it')+' can’t hold money in an account. Open the pot, pick its main account, then come back.</p>':''}
function olRow(l,pots){l=l||{};return '<div class="olrow" data-ol><input class="inp olf" placeholder="Fund or stock, e.g. SBI Gold Fund" aria-label="Fund or stock" value="'+esc(l.holding||'')+'">'+
  '<select class="inp olp" aria-label="Pot"><option value="">Pick a pot</option>'+pots.map(function(w){return potOpt(w,l.wid)}).join('')+'</select>'+
  '<input class="inp ola" inputmode="decimal" placeholder="Amount" aria-label="Amount" value="'+(l.amt?esc(String(l.amt)):'')+'">'+
  '<button type="button" class="x" data-oldel aria-label="Remove this line">✕</button></div>'}
function olNum(v){var r=(v||'').replace(/[,₹\s]/g,'');return r===''?null:parseFloat(r)}
function olSumHtml(t,stmt){var h='<div class="olsum"><span>Lines add up to</span><b>'+inr(Math.round(t*100)/100,true)+'</b></div>';if(stmt===null||!isFinite(stmt))return h;
  var g=Math.round((stmt-t)*100)/100,ok=Math.abs(g)<0.005;return h+'<div class="olsum"><span>'+(ok?'Matches the statement':'Statement '+inr(stmt,true)+', left to split')+'</span><b class="'+(ok?'ok':'bad')+'">'+(ok?'✓':inr(g,true))+'</b></div>'}
function olUpdate(){var box=$('#olSum');if(!box)return;var t=0;document.querySelectorAll('#olRows .ola').forEach(function(i){var v=olNum(i.value);if(v!==null&&isFinite(v))t+=v});box.innerHTML=olSumHtml(t,olNum(($('#olStmt')||{}).value))}
function openFields(pid){olCss();var p=pid?PLMAP[pid]:null,ls=((p&&p.openings)||[]).slice(),broker=(p?p.akind:'bank')==='broker',pots=olPots();
  var dt=(p&&p.openDate)||(p&&p.firstDate?dayBefore(p.firstDate):TODAY),t=0;ls.forEach(function(l){t+=l.amt});
  if(!ls.length){var h=pid?S.wallets.filter(function(w){return isPot(w)&&w.home===pid})[0]:null;ls=[{wid:h?h.id:'',amt:0,holding:''}]}
  return '<div class="field olw'+(broker?' broker':'')+'" id="olWrap"><span>Opening balance <span style="font-weight:500;color:var(--grey)">(optional)</span></span>'+
   '<p class="sub" style="margin:0 0 8px">What was already in this account on the day you started tracking, split by the pot each part is for.<span class="olbk"'+(broker?'':' hidden')+'> For investments, add one line per fund per pot, at cost (what you put in). One fund can be split across pots.</span> It changes balances only, never income or spending.</p>'+
   '<div class="olrows" id="olRows">'+ls.map(function(l){return olRow(l,pots)}).join('')+'</div>'+
   homelessNote()+'<button type="button" class="btn plain" id="olAdd" data-oladd>＋ Add a line</button>'+
   '<div class="two" style="margin-top:10px"><label class="field"><span>As on</span><input class="inp" type="date" id="naOpenDate" value="'+esc(dt)+'" max="'+TODAY+'"></label>'+
   '<label class="field"><span>Statement, to check</span><input class="inp" id="olStmt" inputmode="decimal" placeholder="optional"></label></div>'+
   '<div id="olSum">'+olSumHtml(t,null)+'</div></div>'}
function readOpening(pid){var p=pid?PLMAP[pid]:null,had=!!(p&&p.openings&&p.openings.length),wrap=$('#olWrap'),broker=!!(wrap&&wrap.classList.contains('broker')),lines=[],seen={},bad=null;
  document.querySelectorAll('#olRows [data-ol]').forEach(function(r){if(bad)return;var a=olNum(r.querySelector('.ola').value),wid=r.querySelector('.olp').value,h=broker?(r.querySelector('.olf').value||'').trim().replace(/\s+/g,' '):'';
    if(a===null&&!h)return;
    if(a===null||!isFinite(a)){bad={err:'Type each line’s amount as a number.',focus:r.querySelector('.ola')};return}
    if(!a)return;
    if(!wid){bad={err:'Pick the pot for each line. If none fits, add a pot first (for example “PPF”).',focus:r.querySelector('.olp')};return}
    if(h.length>80){bad={err:'Keep fund names under 80 characters.',focus:r.querySelector('.olf')};return}
    var k=wid+'|'+h.toLowerCase();if(seen[k]){bad={err:(h?h+' is there twice for the same pot.':'The same pot is there twice.')+' Put them in one line.',focus:r.querySelector('.ola')};return}seen[k]=1;
    lines.push({wid:wid,amt:Math.round(a*100)/100,holding:h})});
  if(bad)return bad;
  var dt=($('#naOpenDate')||{}).value||TODAY;
  if(!lines.length)return had?{val:null}:{val:undefined};
  if(had){var norm=function(ls){return ls.map(function(l){return l.wid+'|'+l.amt+'|'+(l.holding||'').toLowerCase()}).sort().join(';')};if(norm(lines)===norm(p.openings)&&dt===p.openDate)return {val:undefined}}
  return {val:{date:dt,lines:lines}}}
function closeFields(pid){if(!pid)return '';var b=placeBal(pid),users=S.wallets.filter(function(w){var c=PL_CFG.wallets[w.id]||{};return isPot(w)&&(w.home===pid||c.upi===pid||c.cash===pid)});
  if(Math.abs(b)<0.005&&users.length)return '<p class="sub" style="margin:8px 0 4px">To close this account, first give '+esc(users.map(function(w){return w.name}).join(', '))+' another main account. '+(users.length>1?'They use':'It uses')+' this one.</p>';
  return Math.abs(b)<0.005?'<div class="rgap" style="margin:8px 0 4px"><p class="sub" style="margin:0 0 8px">Finished with this account, like a matured RD? Close it. Its entries stay in your history, and you can reopen it from Closed accounts.</p><button type="button" class="btn plain" data-closeacct="'+pid+'">Close account</button></div>'
   :'<p class="sub" style="margin:8px 0 4px">To close this account, bring it to ₹0 first. It has '+inr(b,true)+'.</p>'}
document.addEventListener('click',function(ev){var b;
  if((b=ev.target.closest('[data-oladd]'))){var rs=$('#olRows');if(!rs)return;rs.insertAdjacentHTML('beforeend',olRow({},olPots()));var w=$('#olWrap'),last=rs.lastElementChild;(w&&w.classList.contains('broker')?last.querySelector('.olf'):last.querySelector('.olp')).focus();return}
  if((b=ev.target.closest('[data-oldel]'))){var row=b.closest('[data-ol]'),rs2=$('#olRows');if(row)row.remove();if(rs2&&!rs2.children.length)rs2.insertAdjacentHTML('beforeend',olRow({},olPots()));olUpdate();return}
  if((b=ev.target.closest('[data-nak]'))){var w2=$('#olWrap');if(w2){var bk=b.dataset.nak==='broker';w2.classList.toggle('broker',bk);var tx=w2.querySelector('.olbk');if(tx)tx.hidden=!bk}return}
  if((b=ev.target.closest('[data-closeacct]'))){var pid=b.dataset.closeacct,nm=PLMAP[pid].name;busy(b,true);Promise.resolve(API.closeAccount(pid,true)).then(function(){closeSheet();toast(nm+' closed. It’s under Closed accounts if you need it again.');API.reload()},function(err){busy(b,false);$('#naErr').textContent=errMsg(err)});return}
  if((b=ev.target.closest('[data-reopenacct]'))){var pid2=b.dataset.reopenacct,nm2=PLMAP[pid2].name;b.disabled=true;Promise.resolve(API.closeAccount(pid2,false)).then(function(){toast(nm2+' reopened.');API.reload()},function(err){b.disabled=false;toast(errMsg(err))});return}
  if((b=ev.target.closest('[data-afv]'))){var q=b.dataset.afv.split(':');S.afv=S.afv||{};S.afv[q[0]]=q[1];render(true);return}
});
document.addEventListener('input',function(ev){if(ev.target.closest('#olWrap'))olUpdate()});
document.addEventListener('click',function(ev){var b=ev.target.closest('[data-openbal]');if(!b)return;var pid=b.dataset.openbal,v=(($('#rcIn')||{}).value||'').trim();closeSheet();acctSheet(pid);var i=document.querySelector('#olRows .ola');if(i&&v){i.value=v.replace(/[₹\s]/g,'');olUpdate()}if(i)i.focus()});
/* ---------- events ---------- */
document.addEventListener('click',function(ev){
  var b=ev.target.closest('button,[data-go]');if(!b)return;var d=b.dataset;
  if(d.dev){$$('[data-dev]').forEach(function(x){x.setAttribute('aria-pressed',x===b)});document.body.className='m-'+d.dev;setTimeout(function(){render(true)},30);return}
  if(b.id==='reset'){fresh();closeSheet();render();toast('Sample data reset');return}
  if(d.go){go(d.go);return}
  if(d.wal){go('wallet',{wid:d.wal});return}
  if(d.add!==undefined){entryForm(null,{wal:d.addwal||(S.view==='wallet'&&isPot(W(S.wid))?S.wid:defPot())});return}
  if(d.entry){detail(d.entry);return}
  if(d.detail){detail(d.detail);return}
  if(d.askdelete){detail(d.askdelete,true);return}
  if(d.dodelete){closeSheet();removeEntry(d.dodelete);return}
  if(d.edit){var e=S.entries.filter(function(x){return x.id===d.edit})[0];closeSheet();entryForm(e);return}
  if(d.dup){var e2=S.entries.filter(function(x){return x.id===d.dup})[0];closeSheet();entryForm(null);F=JSON.parse(JSON.stringify(e2));F.editing=false;F.date=TODAY;delete F.id;drawForm();return}
  if(d.close!==undefined){if(d.toast)toast(d.toast);closeSheet();return}
  if(d.toast){toast(d.toast);return}
  if(d.per){var n=+d.per;if(S.mode==='month'){S.month+=n;if(S.month<0){S.month=11;S.year--}if(S.month>11){S.month=0;S.year++}}else S.year+=n;render(true);return}
  if(d.mode){S.mode=d.mode;if(S.mode==='month'&&(S.year>TY||(S.year===TY&&S.month>TM))){S.year=TY;S.month=TM}render(true);return}
  if(d.txtab){S.tx.tab=d.txtab;render(true);return}
  if(d.txtype){S.tx.type=d.txtype;S.tx.limit=30;render(true);return}
  if(d.clearf!==undefined){S.tx.q='';S.tx.type='all';S.tx.wal='all';S.tx.cat='all';S.tx.via='all';render(true);return}
  if(d.more!==undefined){S.tx.limit+=30;render(true);return}
  if(d.catf){if(S.view==='wallet'){S.tx.cat=d.catf;render(true)}else{S.tx.cat=d.catf;S.tx.tab='all';S.view='transactions';render()}return}
  if(d.clearcat!==undefined){S.tx.cat='all';render(true);return}
  if(d.recsw){var r=S.rec.filter(function(x){return x.id===d.recsw})[0];r.on=!r.on;render(true);Promise.resolve(API.setRecurring(r.sid,r.on)).then(function(){API.reload()},function(err){r.on=!r.on;render(true);toast(errMsg(err))});toast(r.on?r.desc+' resumed':r.desc+' paused');return}
  if(d.addrec!==undefined){addRec();return}
  if(d.rtype){$$('[data-rtype]').forEach(function(x){x.setAttribute('aria-pressed',x===b)});var rc=$('#rCat');if(rc)rc.innerHTML='<option value="">Choose…</option>'+catOptions(d.rtype,'');return}
  if(b.id==='rSave'){var rd=$('#rDesc').value.trim(),ra=parseFloat($('#rAmt').value.replace(/[,₹\s]/g,''));if(!rd||!(ra>0)){need('#rErr','Add a name and an amount above ₹0.',rd?'#rAmt':'#rDesc');return}var day=+$('#rDay').value,rt=($$('[data-rtype]').filter(function(x){return x.getAttribute('aria-pressed')==='true'})[0]||{dataset:{rtype:'e'}}).dataset.rtype,rc=$('#rCat').value;if(!rc){need('#rErr','Choose a category.','#rCat');return}busy(b,true);Promise.resolve(API.addRecurring({desc:rd,amt:ra,wal:$('#rWal').value,day:day,type:rt,cat:rc})).then(function(){closeSheet();toast('Recurring entry added');API.reload()},function(err){busy(b,false);$('#rErr').textContent=errMsg(err)});return}
  if(d.excl!==undefined){S.ana.excl=!S.ana.excl;render(true);return}
  if(d.sec){S.setSec=d.sec;render(true);var cur=$('.set nav [aria-current=true]');if(cur&&cur.scrollIntoView)cur.scrollIntoView({block:'nearest',inline:'center'});return}
  if(d.saveprof!==undefined){var nm=$('#pName').value.trim();if(!nm){toast('Display name can’t be empty');return}var un=$('#pUser').value.trim();busy(b,true);Promise.resolve(API.saveProfile({name:nm,username:un})).then(function(){S.profile.name=nm;S.profile.user=un;toast('Profile saved');render(true)},function(err){busy(b,false);toast(errMsg(err))});return}
  if(d.exr!==undefined){if(!S.ex)S.ex={r:'fy',wal:'all'};S.ex.r=d.exr;render(true);return}
  if(d.dl){var R=exRange(S.ex.r);if(S.ex.r==='custom'){R=[($('#exFrom')||{}).value||R[0],($('#exTo')||{}).value||R[1]]}if(R[0]>R[1]){toast('The start date is after the end date.');return}busy(b,true);Promise.resolve(API.download(d.dl,R[0],R[1],S.ex.wal==='all'?null:S.ex.wal)).then(function(){busy(b,false);toast('Download started')},function(err){busy(b,false);toast(errMsg(err))});return}
  if(d.addcat){catSheet(d.addcat);return}
  if(d.addlabel!==undefined){labelSheet();return}
  if(d.signout!==undefined){busy(b,true);API.signOut();return}
  if(d.wadisc!==undefined){busy(b,true);Promise.resolve(API.whatsappDisconnect()).then(function(){toast('WhatsApp disconnected');API.reload()},function(err){busy(b,false);toast(errMsg(err))});return}
  if(d.newwal!==undefined){newWallet(false);return}
  if(d.editwal!==undefined){newWallet(true);return}
  if(d.nwg){$$('[data-nwg]').forEach(function(x){x.setAttribute('aria-pressed',x===b)});return}
  if(d.nwe){$$('[data-nwe]').forEach(function(x){x.setAttribute('aria-pressed',x===b)});return}
  if(b.id==='ncSave'){var cn=$('#ncName').value.trim();if(!cn){need('#ncErr','Give the category a name.','#ncName');return}if(CATMAP[cn]){need('#ncErr','That category already exists.','#ncName');return}busy(b,true);Promise.resolve(API.addCategory({name:cn,icon:$('#ncIcon').value.trim()||null,type:$('#ncType').value})).then(function(){closeSheet();toast('Category added: '+cn);API.reload()},function(err){busy(b,false);$('#ncErr').textContent=errMsg(err)});return}
  if(b.id==='nlSave'){var ln=$('#nlName').value.trim();if(!ln){need('#nlErr','Give the label a name.','#nlName');return}busy(b,true);Promise.resolve(API.addLabel({name:ln})).then(function(){closeSheet();toast('Label added: '+ln);API.reload()},function(err){busy(b,false);$('#nlErr').textContent=errMsg(err)});return}
  if(d.newacct!==undefined){acctSheet(null);return}
  if(d.editacct){acctSheet(d.editacct);return}
  if(d.nak){$$('[data-nak]').forEach(function(x){x.setAttribute('aria-pressed',x===b)});return}
  if(b.id==='naSave'){var an=$('#naName').value.trim();if(!an){need('#naErr','Give the account a name.','#naName');return}var ak=($$('[data-nak]').filter(function(x){return x.getAttribute('aria-pressed')==='true'})[0]||{dataset:{nak:'bank'}}).dataset.nak;var op=readOpening(d.pid||null);if(op.err){need('#naErr',op.err,'#olAdd');if(op.focus)op.focus.focus();return}busy(b,true);Promise.resolve(API.saveAccount({pid:d.pid||null,name:an,kind:ak,note:$('#naNote').value.trim(),opening:op.val})).then(function(){closeSheet();toast(d.pid?'Account saved':'Account added: '+an);API.reload()},function(err){busy(b,false);$('#naErr').textContent=errMsg(err)});return}
  if(b.id==='nwPerson'){b.setAttribute('aria-checked',b.getAttribute('aria-checked')!=='true');return}
  if(b.id==='nwSave'){var nn=$('#nwName').value.trim();if(!nn){need('#nwErr','Give the wallet a name.','#nwName');return}var g=($$('[data-nwg]').filter(function(x){return x.getAttribute('aria-pressed')==='true'})[0]||{}).dataset.nwg||'everyday',em=($$('[data-nwe]').filter(function(x){return x.getAttribute('aria-pressed')==='true'})[0]||{}).dataset.nwe||'💰',bal=parseFloat((($('#nwBal')||{}).value||'').replace(/[,₹\s]/g,''))||0;
    var acc={home:($('#nwHome')||{}).value||null,upi:($('#nwUpi')||{}).value||null,cash:($('#nwCash')||{}).value||null};busy(b,true);
    Promise.resolve(API.saveWallet({id:d.editWal?S.wid:null,name:nn,g:g,e:em,opening:d.editWal?0:bal,acc:acc,person:($('#nwPerson')||{getAttribute:function(){return 'false'}}).getAttribute('aria-checked')==='true'})).then(function(){closeSheet();if(!d.editWal)go('wallets');toast(d.editWal?'Wallet saved':'Wallet created: '+nn);API.reload()},function(err){busy(b,false);$('#nwErr').textContent=errMsg(err)});return}
  if(d.cancelpro!==undefined){cancelPro();return}
  if(d.delacct!==undefined){delAcct();return}
  if(b.id==='delGo'){busy(b,true);API.deleteAccount();return}
  // form controls
  if(d.t&&F){readForm();F.type=d.t;if(d.t!=='e')F.kind=null;F.cat='';drawForm();return}
  if(d.rc&&F){readForm();F.cat=d.rc;var fc=$('#fCat');if(fc){fc.value=d.rc;fixed(fc)}pressOne(b,'[data-rc]');return}
  if(d.kind&&F){readForm();F.kind=F.kind===d.kind?null:d.kind;pressOne(F.kind?b:null,'[data-kind]');return}
  if(d.via&&F){readForm();F.via=d.via;pressOne(b,'[data-via]');return}
  if(b.id==='fRec'){readForm();F.rec=!F.rec;b.setAttribute('aria-checked',String(F.rec));return}
  if(b.id==='fSave'){saveForm();return}
  if(b.id==='fMic'){startVoice();return}
});
document.addEventListener('input',function(ev){
  var t=ev.target;
  if(t.id==='txq'){S.tx.q=t.value;S.tx.limit=30;var pos=t.selectionStart;render(true);var n=$('#txq');n.focus();n.setSelectionRange(pos,pos)}
  if(t.id==='catq'){var q=t.value.toLowerCase();$$('[data-cg]').forEach(function(g){var any=false;$$('[data-cn]',g).forEach(function(c){var ok=c.dataset.cn.indexOf(q)>-1;c.hidden=!ok;if(ok)any=true});g.hidden=!any})}
  if(t.id==='delTxt'){$('#delGo').disabled=t.value!=='DELETE'}
});
document.addEventListener('change',function(ev){
  var t=ev.target;
  if(t.id==='dashWal'){S.walletFilter=t.value;render(true)}
  if(t.id==='txw'){S.tx.wal=t.value;render(true)}
  if(t.id==='txc'){S.tx.cat=t.value;render(true)}
  if(t.id==='txv'){S.tx.via=t.value;render(true)}
  if(t.id==='exWal'){S.ex.wal=t.value;render(true)}
  if(t.id==='exFrom'){S.ex.from=t.value;render(true)}
  if(t.id==='exTo'){S.ex.to=t.value;render(true)}
});
document.addEventListener('keydown',function(e){if(e.key==='Enter'&&e.target.closest&&e.target.closest('.sheet')&&e.target.tagName==='INPUT'&&$('#fSave')){e.preventDefault();saveForm()}});
/* ===================== WIDGETS (v2) ===================== */
var HAB=[];function habitCats(){var c={},since=L6()[0],k0=since.y*12+since.m;S.entries.forEach(function(e){if(e.type!=='e'||e.kind==='oneoff')return;var p=dparts(e.date);if(p.y*12+p.m<k0)return;var g=(CATMAP[e.cat]||{}).g;if(g==='Loans and EMIs'||g==='Investments'||g==='Taxes and duties'||g==='Home')return;var x=c[e.cat]||(c[e.cat]={n:0,w:0,t:0});x.n++;x.t+=e.amt;if(e.kind==='want')x.w++});return Object.keys(c).filter(function(k){return c[k].n>=6&&c[k].t/c[k].n<5000}).sort(function(a,b){return (c[b].w-c[a].w)||(c[b].n-c[a].n)}).slice(0,6)}
function netFor(e,wid){if(e.type==='i')return e.wal===wid?e.amt:0;if(e.type==='e')return e.wal===wid?-e.amt:0;var n=0;if(e.wal===wid)n-=e.amt;if(e.to===wid)n+=e.amt;return n}
function balAfter(wid,dateStr){var w=W(wid),later=0;S.entries.forEach(function(e){if(e.date>dateStr)later+=netFor(e,wid)});return w.bal-later}
function dim(y,m){return new Date(y,m+1,0).getDate()}
function ymd(y,m,d){return y+'-'+pad(m+1)+'-'+pad(d)}
function lastDayShown(y,m){return (y===TY&&m===TM)?TD:dim(y,m)}
function everyday(e){return e.type==='e'&&e.kind!=='oneoff'}
function monthList(y,m,fn){return S.entries.filter(function(e){var p=dparts(e.date);return p.y===y&&p.m===m&&(!fn||fn(e))})}
function prevYM(y,m){return m===0?[y-1,11]:[y,m-1]}
function kfmt(n){var a=Math.abs(n);return (n<0?'−':'')+(a>=100000?(a/100000).toFixed(a>=1000000?1:2).replace(/\.?0+$/,'')+'L':a>=1000?(a/1000).toFixed(a>=10000?0:1).replace(/\.0$/,'')+'k':String(Math.round(a)))}
S.wsel={day:null,cat:null};S.tx.day=null;S.tx.group='day';

/* ---------- wallet: balance bridge ---------- */
function otherMoves(wid,list){var t=totals(list,wid),all=sumBy(list,function(e){return netFor(e,wid)});return Math.round((all-(t.inc-t.exp+t.tin-t.tout))*100)/100}
function bridgeSvg(wid,list,openBal){
  var t=totals(list,wid),oth=otherMoves(wid,list),steps=[['Opening',openBal,'base'],['Money in',t.inc,'up'],['Money out',-t.exp,'down'],['Transfers in',t.tin,'up'],['Transfers out',-t.tout,'down']];if(Math.abs(oth)>=0.005)steps.push([isDebt(W(wid))?'Loan entries':'Loans and adjustments',oth,oth>0?'up':'down']);
  /* one zero line: every bar starts on it, money in rises above, money out hangs below */
  var bars=steps.map(function(s){return {l:s[0],v:s[1],k:s[2]}});
  var close=openBal+sumBy(steps.slice(1),function(s){return s[1]});bars.push({l:'Closing',v:close,k:'base'});
  var vals=[0].concat(bars.map(function(b){return b.v}));
  var mx=Math.max.apply(null,vals),mn=Math.min.apply(null,vals),rg=(mx-mn)||1,top=36,bot=164;function Y(v){return top+(mx-v)/rg*(bot-top)}
  var bw=600/bars.length,out='<svg viewBox="0 0 600 200" class="wsvg bsvg" role="img" aria-label="Balance bridge from opening to closing">';
  bars.forEach(function(b,i){var neg=b.v<0,h=Math.max(2,Math.abs(Y(b.v)-Y(0))),y1=neg?Y(0):Y(0)-h,x=i*bw+bw*.18,w=bw*.64;
    var fill=b.k==='base'?'#2D52C4':b.k==='up'?'#17894C':'#E25555';if(b.k!=='base'&&b.v===0)fill='#D3DCEE';
    out+='<rect x="'+x+'" y="'+y1+'" width="'+w+'" height="'+h+'" rx="4" fill="'+fill+'" stroke="#13224B" stroke-width="1.5"/>';
    out+='<text x="'+(x+w/2)+'" y="'+(neg?y1+h+10:y1-10)+'"'+(neg?' dominant-baseline="hanging"':'')+' text-anchor="middle" font-size="13" font-weight="700" fill="#13224B">'+(b.k!=='base'&&b.v>0?'+':'')+kfmt(b.v)+'</text>';
});
  out+='<line x1="0" x2="600" y1="'+Y(0)+'" y2="'+Y(0)+'" stroke="#13224B" stroke-width="1.5"/>';
  return out+'</svg><div class="bxl">'+bars.map(function(b){return '<span>'+b.l.replace(' ','<br>')+'</span>'}).join('')+'</div>';
}
/* ---------- wallet: scrubbable balance line ---------- */
function lineData(wid){
  var pts=[];if(S.mode==='year'){for(var m=0;m<12;m++){if(S.year===TY&&m>TM)break;var ld=lastDayShown(S.year,m);pts.push({k:ymd(S.year,m,ld),lab:MON[m],bal:balAfter(wid,ymd(S.year,m,ld)),m:m})}return pts}
  var n=lastDayShown(S.year,S.month);for(var d=1;d<=n;d++){var k=ymd(S.year,S.month,d);var day=S.entries.filter(function(e){return e.date===k&&(e.wal===wid||e.to===wid)});pts.push({k:k,lab:d+' '+MON[S.month],bal:balAfter(wid,k),n:day.length,sp:sumBy(day.filter(function(e){return e.type==='e'}),function(e){return e.amt}),d:d})}return pts;
}
function lineSvg(wid){
  var pts=lineData(wid);if(!pts.length)return '';var bs=pts.map(function(p){return p.bal}),mx=Math.max.apply(null,bs),mn=Math.min.apply(null,bs),rg=(mx-mn)||1,N=pts.length;
  function X(i){return N<2?300:10+i*(580/(N-1))}function Y(v){return 20+(mx-v)/rg*130}
  var path=pts.map(function(p,i){return (i?'L':'M')+X(i).toFixed(1)+' '+Y(p.bal).toFixed(1)}).join(' ');
  var dots=pts.map(function(p,i){return p.n?'<circle cx="'+X(i)+'" cy="'+Y(p.bal)+'" r="'+(p.k===S.wsel.day?6:3.5)+'" fill="'+(p.k===S.wsel.day?'#F5A524':'#2D52C4')+'" stroke="#13224B" stroke-width="1.2"/>':''}).join('');
  window._line={pts:pts,X:X,Y:Y,N:N};
  return '<div class="scrub" data-scrub><svg viewBox="0 0 600 170" preserveAspectRatio="none" class="wsvg" style="height:170px"><path d="'+path+' L'+X(N-1)+' 170 L'+X(0)+' 170 Z" fill="rgba(45,82,196,.10)"/><path d="'+path+'" fill="none" stroke="#2D52C4" stroke-width="2.5" vector-effect="non-scaling-stroke"/>'+(mn<0&&mx>0?'<line x1="0" x2="600" y1="'+Y(0)+'" y2="'+Y(0)+'" stroke="#E25555" stroke-dasharray="4 4" vector-effect="non-scaling-stroke"/>':'')+dots+'<line class="cur" x1="0" x2="0" y1="0" y2="170" stroke="#13224B" stroke-width="1.5" vector-effect="non-scaling-stroke" style="display:none"/></svg><div class="tip" hidden></div></div><div class="months" style="justify-content:space-between"><span style="flex:0">'+pts[0].lab+'</span><span style="flex:none;white-space:nowrap">'+pts[N-1].lab+'</span></div>';
}
/* ---------- wallet: spend calendar ---------- */
function calendarHtml(wid,list){
  if(S.mode==='year')return '<p class="sub">Switch to Month to see the calendar.</p>';
  var y=S.year,m=S.month,n=dim(y,m),first=(new Date(y,m,1).getDay()+6)%7,cells='';
  var spend={};list.forEach(function(e){if(e.type==='e'&&(!wid||e.wal===wid))spend[e.date]=(spend[e.date]||0)+e.amt});
  ['M','T','W','T','F','S','S'].forEach(function(d){cells+='<span class="cw">'+d+'</span>'});
  for(var i=0;i<first;i++)cells+='<span></span>';
  for(var d=1;d<=n;d++){var k=ymd(y,m,d),v=spend[k]||0,lvl=v===0?0:v<300?1:v<1500?2:v<10000?3:4,fut=k>TODAY;
    cells+='<button class="cd l'+lvl+(k===TODAY?' today':'')+(S.wsel.day===k||S.tx.day===k?' sel':'')+'" '+(fut?'disabled':'')+' data-cday="'+k+'" aria-label="'+d+' '+MON[m]+': spent '+inr(v)+'"><b>'+d+'</b>'+(v?'<i>'+kfmt(v)+'</i>':'')+'</button>'}
  return '<div class="cal">'+cells+'</div><div class="legend" style="margin-top:8px"><span><i style="background:#fff"></i>None</span><span><i style="background:#DCE6FB"></i>Under ₹300</span><span><i style="background:#9DB4F2"></i>Under ₹1,500</span><span><i style="background:#4F72D8"></i>Under ₹10k</span><span><i style="background:#1A3280"></i>₹10k+</span></div>';
}
/* ---------- wallet: category rings ---------- */
function ringsHtml(list){
  var c=byCat(list),tot=sumBy(c,function(x){return x[1]})||1,top=c.slice(0,4);if(!top.length)return '<p class="sub">No spending in this period.</p>';
  var svg='<svg viewBox="0 0 170 170" class="rings" role="img" aria-label="Spending by category as rings">';
  top.forEach(function(x,i){var r=72-i*15,C=2*Math.PI*r,f=x[1]/tot;svg+='<circle cx="85" cy="85" r="'+r+'" fill="none" stroke="#E8EEF9" stroke-width="11"/><circle cx="85" cy="85" r="'+r+'" fill="none" stroke="'+CATCOL[i]+'" stroke-width="11" stroke-linecap="round" stroke-dasharray="'+(C*f).toFixed(1)+' '+C.toFixed(1)+'" transform="rotate(-90 85 85)" data-wcat="'+esc(x[0])+'" style="cursor:pointer'+(S.wsel.cat&&S.wsel.cat!==x[0]?';opacity:.3':'')+'"/>'});
  svg+='</svg>';
  return '<div class="ringwrap">'+svg+'<div class="ringleg">'+top.map(function(x,i){return '<button class="rl'+(S.wsel.cat===x[0]?' on':'')+'" data-wcat="'+esc(x[0])+'"><i style="background:'+CATCOL[i]+'"></i><span>'+esc(x[0])+'</span><b>'+Math.round(x[1]/tot*100)+'%</b><em>'+inr(x[1])+'</em></button>'}).join('')+(c.length>4?'<p class="sub" style="margin-top:6px">+'+(c.length-4)+' more categories, '+inr(sumBy(c.slice(4),function(x){return x[1]}))+'</p>':'')+'</div></div>';
}
V.wallet=function(){
  var w=W(S.wid),list=periodEntries(S.wid),t=totals(list,S.wid);
  var startKey=S.mode==='year'?(S.year-1)+'-12-31':(S.month===0?(S.year-1)+'-12-31':ymd(S.year,S.month-1,dim(S.year,S.month-1)));
  var openBal=balAfter(S.wid,startKey);
  var filtered=list.filter(function(e){return (!S.wsel.day||e.date===S.wsel.day)&&(!S.wsel.cat||e.cat===S.wsel.cat)});
  var all=totals(S.entries.filter(function(e){return e.wal===w.id||e.to===w.id}),w.id);
  var chips=(S.wsel.day||S.wsel.cat)?'<div class="fchips">Showing '+(S.wsel.day?'<span class="pill" aria-pressed="true">'+dlabel(S.wsel.day)+'</span>':'')+(S.wsel.cat?'<span class="pill" aria-pressed="true">'+esc(S.wsel.cat)+'</span>':'')+'<button class="link" data-wclear>Show the whole '+(S.mode==='year'?'year':'month')+'</button></div>':'';
  return '<button class="back" data-go="wallets">‹ All wallets</button><div class="hrow"><div class="whead"><span class="e" style="border-color:'+w.c+'">'+w.e+'</span><div><h1 class="h">'+esc(w.name)+'</h1><p class="sub">'+(w.kind?esc(w.kind)+' · ':'')+'Balance today <b class="'+(w.bal<0?'out':'')+'">'+inr(w.bal,true)+'</b></p></div></div><div style="display:flex;gap:8px"><button class="btn plain" data-editwal>Edit wallet</button><button class="btn" data-add data-addwal="'+w.id+'">＋ Add entry</button></div></div>'+
  periodBar()+
  '<h2 class="wh2">'+periodLabel()+' at a glance</h2>'+
  '<div class="g gside"><div class="card"><h3>Balance bridge <small>how '+(S.mode==='year'?'the year':MONL[S.month])+' moved your balance</small></h3>'+bridgeSvg(S.wid,list,openBal)+'<p class="sub">Opened at <b>'+inr(openBal)+'</b>, '+(t.inc?'took in '+inr(t.inc)+', ':'')+(t.exp?'spent '+inr(t.exp)+', ':'')+((t.tin||t.tout)?'moved '+inr(t.tin-t.tout)+' net between wallets, ':'')+(Math.abs(otherMoves(S.wid,list))>=0.005?'loans and adjustments came to '+inr(otherMoves(S.wid,list))+', ':'')+'and '+(S.mode==='month'&&S.year===TY&&S.month===TM?'stands at ':'closed at ')+'<b>'+inr(openBal+t.inc-t.exp+t.tin-t.tout+otherMoves(S.wid,list))+'</b>.</p></div>'+
  '<div class="card"><h3>Where it went <small>tap a ring</small></h3>'+ringsHtml(list)+'</div></div>'+
  '<div class="card" style="margin-top:14px"><h3>Balance through '+(S.mode==='year'?S.year:MONL[S.month])+' <small>drag along the line, tap to pick a '+(S.mode==='year'?'month':'day')+'</small></h3>'+lineSvg(S.wid)+'</div>'+
  '<div class="g gside" style="margin-top:14px"><div>'+chips+ledger(filtered,S.wid)+'</div><div class="g" style="align-content:start"><div class="card"><h3>Spend calendar <small>tap a day</small></h3>'+calendarHtml(S.wid,list)+'</div><details class="card alltime" style="margin-top:0"><summary>All-time totals</summary><div class="g g2" style="margin-top:10px"><div class="stat"><small>Money in</small><b class="in" style="font-size:17px">'+inr(all.inc)+'</b></div><div class="stat"><small>Money out</small><b class="out" style="font-size:17px">'+inr(all.exp)+'</b></div><div class="stat"><small>Transfers in</small><b class="tr" style="font-size:17px">'+inr(all.tin)+'</b></div><div class="stat"><small>Transfers out</small><b class="tr" style="font-size:17px">'+inr(all.tout)+'</b></div></div></details></div></div>';
};

/* ---------- dashboard widgets ---------- */
function paceHtml(){
  var y=TY,m=TM,D=TD,pv=prevYM(y,m),DIM=dim(y,m);
  var cur=sumBy(monthList(y,m,function(e){return everyday(e)&&dparts(e.date).d<=D}),function(e){return e.amt});
  var prevSame=sumBy(monthList(pv[0],pv[1],function(e){return everyday(e)&&dparts(e.date).d<=D}),function(e){return e.amt});
  var prevFull=sumBy(monthList(pv[0],pv[1],everyday),function(e){return e.amt});
  var proj=Math.round(cur/D*DIM),max=Math.max(proj,prevFull,cur)*1.08,diff=cur-prevSame;
  return '<div class="card pace"><h3>Pace this month <small>everyday spending, day '+D+' of '+DIM+'</small></h3><p class="pbig">'+(diff<=0?'<span class="in">'+inr(-diff)+' less</span>':'<span class="out">'+inr(diff)+' more</span>')+' than by this day in '+MONL[pv[1]]+'</p>'+
  '<div class="ptrack"><i class="now" style="width:'+cur/max*100+'%"></i><i class="proj" style="left:'+cur/max*100+'%;width:'+(proj-cur)/max*100+'%"></i><b class="mk" style="left:'+prevSame/max*100+'%" title="'+MONL[pv[1]]+' by day '+D+'"></b><b class="mk full" style="left:'+prevFull/max*100+'%" title="All of '+MONL[pv[1]]+'"></b></div>'+
  '<div class="legend"><span><i style="background:var(--blue)"></i>So far '+inr(cur)+'</span><span><i style="background:repeating-linear-gradient(45deg,#9DB4F2 0 4px,#fff 4px 8px)"></i>On pace for '+inr(proj)+'</span><span><i style="background:var(--ink);width:3px;border:0"></i>'+MONL[pv[1]]+' by now '+inr(prevSame)+'</span><span><i style="background:var(--saffron);width:3px;border:0"></i>All of '+MONL[pv[1]]+' '+inr(prevFull)+'</span></div></div>';
}
function comingHtml(){
  var t0=new Date(TY,TM,TD),end=new Date(TY,TM,TD+14),due=[];
  S.rec.filter(function(r){return r.on}).forEach(function(r){for(var k=0;k<2;k++){var dt=new Date(TY,TM+k,r.day);if(dt>t0&&dt<=end)due.push({r:r,dt:dt})}});
  due.sort(function(a,b){return a.dt-b.dt});
  var main=S.wallets.filter(function(w){return w.g==='everyday'})[0]||S.wallets.filter(isPot)[0];
  var bal=main?main.bal:0,run=bal,rows='';
  due.forEach(function(x){if(main&&x.r.wal===main.id)run+=x.r.inc?x.r.amt:-x.r.amt;rows+='<div class="cu"><span class="cdte"><b>'+x.dt.getDate()+'</b>'+MON[x.dt.getMonth()]+'</span><span class="cn">'+x.r.e+' '+esc(x.r.desc)+'<small>'+esc(W(x.r.wal).name)+'</small></span><span class="'+(x.r.inc?'in':'out')+'" style="font-family:var(--hand);font-weight:700;font-size:18px">'+(x.r.inc?'+':'−')+num(x.r.amt)+'</span></div>'});
  return '<div class="card"><h3>Coming up <small>next 14 days</small></h3>'+(rows||'<p class="sub">Nothing due in the next two weeks.</p>')+(main?'<p class="sub" style="margin-top:10px">'+esc(main.name)+': <b>'+inr(bal)+'</b> now → <b class="'+(run<0?'out':'')+'">'+inr(run)+'</b> after these.</p>':'')+'<button class="link" data-go2rec>Manage recurring</button></div>';
}
function changesHtml(){
  var y=S.year,m=S.month,pv=prevYM(y,m);
  var a=byCat(monthList(y,m,everyday)),b=byCat(monthList(pv[0],pv[1],everyday)),ma={},mb={},keys={};
  a.forEach(function(x){ma[x[0]]=x[1];keys[x[0]]=1});b.forEach(function(x){mb[x[0]]=x[1];keys[x[0]]=1});
  var ch=Object.keys(keys).filter(function(k){return (CATMAP[k]||{}).g!=='Loans and EMIs'}).map(function(k){return [k,(ma[k]||0)-(mb[k]||0),ma[k]||0,mb[k]||0]}).sort(function(x,z){return Math.abs(z[1])-Math.abs(x[1])}).slice(0,3);
  if(S.mode==='year')return '<div class="card"><h3>What changed</h3><p class="sub">Switch to Month to compare with the month before.</p></div>';
  return '<div class="card"><h3>What changed <small>vs '+MONL[pv[1]]+'</small></h3>'+ch.map(function(x){var up=x[1]>0;return '<button class="chg" data-catf="'+esc(x[0])+'"><span class="ar '+(up?'out':'in')+'">'+(up?'▲':'▼')+'</span><span class="cn">'+(CATMAP[x[0]]||{e:''}).e+' '+esc(x[0])+'<small>'+inr(x[3])+' → '+inr(x[2])+'</small></span><b class="'+(up?'out':'in')+'">'+(up?'+':'−')+'₹'+num(x[1])+'</b></button>'}).join('')+'</div>';
}
var _dash=V.dashboard;
V.dashboard=function(){
  var h=_dash();
  var extra='<div class="g g3" style="margin-top:14px">'+paceHtml()+comingHtml()+changesHtml()+'</div>';
  return h.replace('<div class="g gside" style="margin-top:14px">',extra+'<div class="g gside" style="margin-top:14px">');
};
/* ---------- wallets: sparklines ---------- */
function spark(wid){var vals=L6().map(function(x){return balAfter(wid,ymd(x.y,x.m,lastDayShown(x.y,x.m)))});var mx=Math.max.apply(null,vals),mn=Math.min.apply(null,vals),rg=(mx-mn)||1;var p=vals.map(function(v,i){return (i?'L':'M')+(i*20)+' '+(22-(v-mn)/rg*18).toFixed(1)}).join(' ');var up=vals[5]>=vals[0];return '<svg viewBox="-2 0 104 26" class="spark" aria-hidden="true"><path d="'+p+'" fill="none" stroke="'+(up?'#17894C':'#C93636')+'" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="100" cy="'+(22-(vals[5]-mn)/rg*18).toFixed(1)+'" r="2.8" fill="'+(up?'#17894C':'#C93636')+'"/></svg>'}
var _wals=V.wallets;
V.wallets=function(){return _wals().replace(/(<button class="wal"[^>]*data-wal="(w\d+|n\d+)"[^>]*>)/g,function(m0,m1,id){return m1+'<span class="sparkwrap">'+spark(id)+'<em>'+MON[L6()[0].m]+'–'+MON[TM]+'</em></span>'})};

/* ---------- transactions widgets ---------- */
function txList(ignoreDay){return periodEntries('all').filter(function(e){
  var q=S.tx.q.toLowerCase();
  if(q&&(e.desc+' '+e.cat+' '+(e.note||'')+' '+e.amt+' '+W(e.wal).name).toLowerCase().indexOf(q)<0)return false;
  if(S.tx.type!=='all'&&e.type!==S.tx.type)return false;
  if(S.tx.wal!=='all'&&e.wal!==S.tx.wal&&e.to!==S.tx.wal)return false;
  if(S.tx.cat!=='all'&&e.cat!==S.tx.cat)return false;
  if(S.tx.via!=='all'&&e.via!==S.tx.via)return false;
  if(!ignoreDay&&S.tx.day&&e.date!==S.tx.day)return false;
  return true})}
function dayStrip(list){
  if(S.mode==='year'){var ms=[];for(var m=0;m<12;m++)ms.push(sumBy(list.filter(function(e){return e.type==='e'&&dparts(e.date).m===m}),function(e){return e.amt}));var mx=Math.max.apply(null,ms)||1;
    return '<div class="strip">'+ms.map(function(v,m){return '<button class="sd" data-txmonth="'+m+'" aria-label="'+MONL[m]+': '+inr(v)+'"><i style="height:'+Math.max(v?6:0,v/mx*100)+'%"></i><span>'+MON[m]+'</span></button>'}).join('')+'</div>'}
  var n=dim(S.year,S.month),vals=[];for(var d=1;d<=n;d++){var k=ymd(S.year,S.month,d);vals.push([k,sumBy(list.filter(function(e){return e.date===k&&e.type==='e'}),function(e){return e.amt}),d])}
  var sorted=vals.map(function(v){return v[1]}).filter(Boolean).sort(function(a,b){return a-b}),cap=sorted.length?sorted[Math.floor(sorted.length*.9)]:1;
  return '<div class="strip">'+vals.map(function(v){var h=v[1]?Math.max(8,Math.min(1,v[1]/cap)*100):0,fut=v[0]>TODAY;return '<button class="sd'+(S.tx.day===v[0]?' on':'')+(v[1]>cap?' over':'')+'" data-txday="'+v[0]+'" '+(fut?'disabled':'')+' aria-label="'+v[2]+' '+MON[S.month]+': spent '+inr(v[1])+'"><i style="height:'+h+'%"></i><span>'+(v[2]%5===1||v[2]===n?v[2]:'')+'</span></button>'}).join('')+'</div><p class="sub" style="margin-top:4px">Bars capped at a typical big day; taller days show a ▲. Tap a day to see only its entries.</p>';
}
function summaryHtml(list){
  var ex=list.filter(function(e){return e.type==='e'}),inc=list.filter(function(e){return e.type==='i'}),sp=sumBy(ex,function(e){return e.amt}),big=ex.slice().sort(function(a,b){return b.amt-a.amt})[0];
  return '<div class="sumbar"><div><small>Entries</small><b>'+list.length+'</b></div><div><small>Spent</small><b class="out">'+inr(sp)+'</b></div><div><small>Earned</small><b class="in">'+inr(sumBy(inc,function(e){return e.amt}))+'</b></div><div><small>Average spend</small><b>'+inr(ex.length?Math.round(sp/ex.length):0)+'</b></div><div class="wide"><small>Biggest</small><b>'+(big?'<button class="link" data-entry="'+big.id+'">'+esc(big.desc)+'</button> '+inr(big.amt):'—')+'</b></div></div>';
}
function normDesc(s){return s.toLowerCase().replace(/[0-9\/,:()]+/g,' ').replace(/\b(the|a|for|on|at|to|with|after|before|near)\b/g,' ').replace(/\s+/g,' ').trim()}
function groupedHtml(list){
  var g=S.tx.group,groups={},order=[];
  if(g==='repeat'){var all=S.entries.filter(function(e){return e.type==='e'});list.forEach(function(e){if(e.type!=='e')return;var k=normDesc(e.desc);if(!groups[k]){groups[k]={name:e.desc.replace(/\s*\d+\/\d+$/,''),items:[]};order.push(k)}groups[k].items.push(e)});
    order=order.filter(function(k){return groups[k].items.length>1}).sort(function(a,b){return sumBy(groups[b].items,function(e){return e.amt})-sumBy(groups[a].items,function(e){return e.amt})});
    if(!order.length)return '<div class="card empty"><b>No repeat spends here</b>Spends you make more than once in this period will group here.</div>';
    return order.map(function(k){var it=groups[k].items,tot=sumBy(it,function(e){return e.amt});return '<details class="grp"><summary><span class="gn">'+(CATMAP[it[0].cat]||{e:''}).e+' '+esc(groups[k].name)+'<small>×'+it.length+' · about '+inr(Math.round(tot/it.length))+' each</small></span><b class="out">'+inr(tot)+'</b></summary><div class="led">'+it.map(function(e){return rowHtml(e)}).join('')+'</div></details>'}).join('');
  }
  list.forEach(function(e){var k=g==='cat'?e.cat:(g==='wal'?e.wal:'');if(!groups[k]){groups[k]=[];order.push(k)}groups[k].push(e)});
  order.sort(function(a,b){return sumBy(groups[b],function(e){return e.type==='e'?e.amt:0})-sumBy(groups[a],function(e){return e.type==='e'?e.amt:0})});
  return order.map(function(k){var it=groups[k],sp=sumBy(it,function(e){return e.type==='e'?e.amt:0}),inc=sumBy(it,function(e){return e.type==='i'?e.amt:0});var nm=g==='cat'?(CATMAP[k]||{e:'⇄'}).e+' '+esc(k):W(k).e+' '+esc(W(k).name);
    return '<details class="grp" open><summary><span class="gn">'+nm+'<small>'+it.length+' entries</small></span><b class="'+(sp?'out':'in')+'">'+(sp?inr(sp):'+'+inr(inc))+'</b></summary>'+ledger(it,g==='wal'?k:null)+'</details>'}).join('');
}
var _tx=V.transactions;
V.transactions=function(){
  if(S.tx.tab==='rec')return _tx();
  var h=_tx(),full=txList(true),list=txList(false);
  var grp='<div class="grpbar"><span class="sub" style="margin:0">Group by</span><div class="seg" role="group" aria-label="Group by">'+[['day','Day'],['cat','Category'],['wal','Wallet'],['repeat','Repeat spends']].map(function(x){return '<button data-group="'+x[0]+'" aria-pressed="'+(S.tx.group===x[0])+'">'+x[1]+'</button>'}).join('')+'</div>'+(S.tx.day?'<span class="pill" aria-pressed="true">'+dlabel(S.tx.day)+'</span><button class="link" data-txdayclear>All days</button>':'')+'</div>';
  var top='<div class="card" style="margin-bottom:12px;padding:12px 14px">'+dayStrip(full)+'</div>'+summaryHtml(list)+grp;
  var body=S.tx.group==='day'?(list.length?ledger(list,null,S.tx.limit):'<div class="card empty"><b>No entries match</b>Try a different search, or <button class="link" data-clearf>clear the filters</button>.</div>'):groupedHtml(list);
  var i=h.indexOf('<div class="led">'),j=h.indexOf('<div class="card empty">');var cut=[i,j].filter(function(x){return x>-1}).sort(function(a,b){return a-b})[0];
  return (cut>-1?h.slice(0,cut):h)+top+body;
};
/* ---------- habit card in entry detail ---------- */
function habitHtml(e){
  if(e.type!=='e'||e.kind==='oneoff')return '';
  var k=normDesc(e.desc),same=S.entries.filter(function(x){return x.type==='e'&&x.cat===e.cat}),mon=[];
  L6().forEach(function(ym){var m=ym.m;var it=same.filter(function(x){var p=dparts(x.date);return p.y===ym.y&&p.m===m});mon.push({y:ym.y,m:m,n:it.length,t:sumBy(it,function(x){return x.amt})})});
  var active=mon.filter(function(x){return x.n}),months=active.length||1,count=sumBy(mon,function(x){return x.n}),tot=sumBy(mon,function(x){return x.t});
  if(count<2)return '<div class="habit"><small>Habit check</small><p>This is your first '+esc(e.cat.toLowerCase())+' entry in six months.</p></div>';
  var perM=count/6,avg=Math.round(tot/count),yearly=Math.round(tot/6*12),mx=Math.max.apply(null,mon.map(function(x){return x.t}))||1;
  var prev=same.filter(function(x){return x.date<e.date}).sort(function(a,b){return a.date<b.date?1:-1})[0];
  return '<div class="habit"><small>Habit check · '+esc(e.cat)+'</small><p>About <b>'+(perM>=1?Math.round(perM)+' times a month':Math.round(perM*6)+' times in six months')+'</b>, roughly <b>'+inr(avg)+'</b> each time. At this rate that’s <b>'+inr(yearly)+' a year</b>.</p><div class="hbars">'+mon.map(function(x){return '<span><i style="height:'+Math.max(x.t?6:0,x.t/mx*100)+'%"></i><em>'+MON[x.m]+'</em></span>'}).join('')+'</div>'+(prev?'<p class="sub" style="margin-top:6px">Last time: '+dlabel(prev.date)+', '+inr(prev.amt)+' ('+esc(prev.desc)+')</p>':'')+'</div>';
}
var detail=function(id,confirm){detailBase(id,confirm);if(confirm)return;var e=S.entries.filter(function(x){return x.id===id})[0];var sb=$('#layer .sb');if(e&&sb)sb.insertAdjacentHTML('beforeend',habitHtml(e))};

/* ---------- analytics widgets ---------- */
function habitsHtml(){
  var y=S.year,m=S.month;
  return '<div class="card"><h3>Small habits, big totals <small>yearly cost at your 6-month rate</small></h3><div class="habits">'+(HAB=habitCats(),HAB.length?'':'<p class="sub">Habits show up once a small spend repeats six times or more in six months.</p>')+HAB.map(function(c){var mon=L6().map(function(ym){var it=monthList(ym.y,ym.m,function(e){return e.type==='e'&&e.cat===c});return {n:it.length,t:sumBy(it,function(e){return e.amt})}});
    var tot=sumBy(mon,function(x){return x.t}),cnt=sumBy(mon,function(x){return x.n});if(!cnt)return '';var thisM=S.mode==='month'?monthList(y,m,function(e){return e.type==='e'&&e.cat===c}):[];
    return '<button class="hb" data-drill="'+esc(c)+'"><span class="he">'+(CATMAP[c]||{e:'•'}).e+'</span><span class="hn">'+esc(c)+'<small>'+(S.mode==='month'?thisM.length+'× this month, '+inr(sumBy(thisM,function(e){return e.amt})):cnt+'× in six months')+'</small></span><span class="hy"><b>'+inr(Math.round(tot/6*12))+'</b><small>a year</small></span><span class="dots">'+mon.map(function(x){return '<i style="opacity:'+(x.n?Math.min(1,.25+x.n/10):.12)+'" title="'+x.n+'"></i>'}).join('')+'</span></button>'}).join('')+'</div><p class="sub" style="margin-top:8px'+(HAB.length?'':';display:none')+'">Each dot is a month, '+MONL[L6()[0].m]+' to '+MONL[TM]+'; darker means more often. Tap a habit for its trend.</p></div>';
}
function weekdayHtml(){
  var sums=[0,0,0,0,0,0,0],days=[0,0,0,0,0,0,0];
  var L=L6(),k0=L[0].y*12+L[0].m;L.forEach(function(ym){var n=lastDayShown(ym.y,ym.m);for(var d=1;d<=n;d++){var wd=(new Date(ym.y,ym.m,d).getDay()+6)%7;days[wd]++}});
  S.entries.forEach(function(e){if(!everyday(e))return;var p=dparts(e.date);if(p.y*12+p.m<k0||e.date>TODAY)return;var gg=(CATMAP[e.cat]||{}).g;if(gg==='Loans and EMIs'||gg==='Investments'||/allowance/i.test(e.cat))return;var wd=(new Date(p.y,p.m,p.d).getDay()+6)%7;sums[wd]+=e.amt});
  var cnt=0;S.entries.forEach(function(e){if(everyday(e)&&e.date<=TODAY){var p=dparts(e.date);if(p.y*12+p.m>=k0)cnt++}});if(cnt<20)return '<div class="card"><h3>Weekday pattern <small>day-to-day spends, last 6 months</small></h3><p class="sub">Shows up once there are 20 or more everyday spends in the last six months. You have '+cnt+' so far.</p></div>';
  var avg=sums.map(function(s,i){return days[i]?Math.round(s/days[i]):0}),mx=Math.max.apply(null,avg)||1,top=avg.indexOf(mx),low=avg.indexOf(Math.min.apply(null,avg));var names=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
  return '<div class="card"><h3>Weekday pattern <small>day-to-day spends, last 6 months</small></h3><p class="pbig" style="font-size:16px">'+names[top]+'s cost you most: about <b>'+inr(mx)+'</b> a day. '+names[low]+'s are lightest at '+inr(avg[low])+'.</p><div class="bars" style="height:130px">'+avg.map(function(v,i){return '<div class="b'+(i===top?' cur':'')+'"><span>'+kfmt(v)+'</span><i style="height:'+v/mx*80+'%"></i></div>'}).join('')+'</div><div class="months">'+['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(function(x){return '<span>'+x+'</span>'}).join('')+'</div><p class="sub" style="margin-top:6px">Leaves out loans, EMIs, chit, investments and allowances, which fall on fixed dates.</p></div>';
}
function flowHtml(list){
  var use=list.filter(function(e){return e.type!=='t'&&!(S.ana.excl&&(e.kind==='oneoff'))});
  var src={},dst={};use.forEach(function(e){if(e.type==='i')src[e.cat]=(src[e.cat]||0)+e.amt;else{var g=(CATMAP[e.cat]||{g:'Other'}).g;dst[g]=(dst[g]||0)+e.amt}});
  var S1=Object.keys(src).map(function(k){return [k,src[k]]}).sort(function(a,b){return b[1]-a[1]}),D1=Object.keys(dst).map(function(k){return [k,dst[k]]}).sort(function(a,b){return b[1]-a[1]});
  var inT=sumBy(S1,function(x){return x[1]}),outT=sumBy(D1,function(x){return x[1]});
  if(outT>inT)S1.push(['From savings or loan money',outT-inT]);else if(inT>outT)D1.push(['Kept',inT-outT]);
  var TT=Math.max(inT,outT)||1;function squash(arr,keep){var big=[],small=0;arr.forEach(function(x){if(x[1]/TT>=0.06||keep.indexOf(x[0])>-1)big.push(x);else small+=x[1]});if(small)big.push(['Other',small]);return big}
  D1=squash(D1,['Kept']);S1=squash(S1,['From savings or loan money']);
  var T=Math.max(inT,outT)||1,H=300,gap=6,W2=640,nw=12,lx=150,mx=W2/2-nw/2,rx=W2-150-nw;
  function stack(arr){var avail=H-gap*(arr.length-1),y=0;return arr.map(function(x){var h=Math.max(2,x[1]/T*avail);var o={n:x[0],v:x[1],y:y,h:h};y+=h+gap;return o})}
  var L=stack(S1),R=stack(D1),svg='<svg viewBox="0 0 '+W2+' '+(H+10)+'" class="wsvg flow" role="img" aria-label="Money flow from income sources to spending groups">';
  // ribbons (left -> middle)
  var acc=0;L.forEach(function(n){var h=n.v/T*H,y1=acc;acc+=h;svg+=ribbon(lx+nw,n.y,n.h,mx,y1,h,n.n.indexOf('From')===0?'rgba(245,165,36,.35)':'rgba(23,137,76,.28)')});
  acc=0;R.forEach(function(n,i){var h=n.v/T*H,y1=acc;acc+=h;svg+=ribbon(mx+nw,y1,h,rx,n.y,n.h,n.n==='Kept'?'rgba(23,137,76,.28)':hexA(CATCOL[i%CATCOL.length],.30))});
  L.forEach(function(n){svg+='<rect x="'+lx+'" y="'+n.y+'" width="'+nw+'" height="'+n.h+'" fill="'+(n.n.indexOf('From')===0?'#F5A524':'#17894C')+'" stroke="#13224B" stroke-width="1.2"/><text x="'+(lx-8)+'" y="'+(n.y+n.h/2-2)+'" text-anchor="end" font-size="12.5" font-weight="700" fill="#13224B">'+esc(n.n.length>24?n.n.slice(0,22)+'…':n.n)+'</text><text x="'+(lx-8)+'" y="'+(n.y+n.h/2+13)+'" text-anchor="end" font-size="11.5" fill="#5C6683">'+kfmt(n.v)+'</text>'});
  svg+='<rect x="'+mx+'" y="0" width="'+nw+'" height="'+H+'" fill="#2D52C4" stroke="#13224B" stroke-width="1.2"/>';
  R.forEach(function(n,i){svg+='<rect x="'+rx+'" y="'+n.y+'" width="'+nw+'" height="'+n.h+'" fill="'+(n.n==='Kept'?'#17894C':CATCOL[i%CATCOL.length])+'" stroke="#13224B" stroke-width="1.2"/><text x="'+(rx+nw+8)+'" y="'+(n.y+n.h/2-2)+'" font-size="12.5" font-weight="700" fill="#13224B">'+esc(n.n)+'</text><text x="'+(rx+nw+8)+'" y="'+(n.y+n.h/2+13)+'" font-size="11.5" fill="#5C6683">'+kfmt(n.v)+' · '+Math.round(n.v/T*100)+'%</text>'});
  return '<div class="card"><h3>Money flow <small>'+(S.ana.excl?'one-offs and transfers excluded':'everything except transfers')+'</small></h3><div style="overflow-x:auto">'+svg+'</svg></div><p class="sub">Left, where money came from; right, where it went. '+(outT>inT?'You spent '+inr(outT-inT)+' more than came in, so the gap came from savings or loan money.':'You kept '+inr(inT-outT)+'.')+'</p></div>';
}
function ribbon(x1,y1,h1,x2,y2,h2,col){var c1=x1+(x2-x1)*.5;return '<path d="M'+x1+' '+y1+' C'+c1+' '+y1+','+c1+' '+y2+','+x2+' '+y2+' L'+x2+' '+(y2+h2)+' C'+c1+' '+(y2+h2)+','+c1+' '+(y1+h1)+','+x1+' '+(y1+h1)+' Z" fill="'+col+'"/>'}
function hexA(h,a){var n=parseInt(h.slice(1),16);return 'rgba('+(n>>16)+','+(n>>8&255)+','+(n&255)+','+a+')'}
var _ana=V.analytics;
V.analytics=function(){
  var h=_ana().replace(/data-catf=/g,'data-drill='),list=periodEntries('all');
  return h+'<div class="g" style="margin-top:14px">'+flowHtml(list)+'</div><div class="g g2" style="margin-top:14px">'+habitsHtml()+weekdayHtml()+'</div>';
};
function drill(cat){
  var mon=L6().map(function(ym){var it=monthList(ym.y,ym.m,function(e){return e.cat===cat&&e.type==='e'});return {y:ym.y,m:ym.m,t:sumBy(it,function(e){return e.amt}),n:it.length}});
  var mx=Math.max.apply(null,mon.map(function(x){return x.t}))||1,avg=Math.round(sumBy(mon,function(x){return x.t})/6),cur=mon[5].t;
  var big=S.entries.filter(function(e){return e.cat===cat&&inPeriod(e)}).sort(function(a,b){return b.amt-a.amt}).slice(0,5);
  openSheet('<div class="sh"><h2 id="shTitle">'+(CATMAP[cat]||{e:''}).e+' '+esc(cat)+'</h2><button class="x" data-close aria-label="Close">✕</button></div><div class="sb">'+
  '<div class="g g3" style="gap:10px;margin-bottom:12px"><div class="stat"><small>'+MONL[TM]+'</small><b style="font-size:20px">'+inr(cur)+'</b></div><div class="stat"><small>Monthly average</small><b style="font-size:20px">'+inr(avg)+'</b></div><div class="stat"><small>Vs average</small><b style="font-size:20px" class="'+(cur>avg?'out':'in')+'">'+(cur>avg?'+':'−')+'₹'+num(cur-avg)+'</b></div></div>'+
  '<div class="bars" style="height:130px">'+mon.map(function(x){return '<div class="b'+(x.m===TM&&x.y===TY?' cur':'')+'"><span>'+kfmt(x.t)+'</span><i style="height:'+x.t/mx*80+'%"></i></div>'}).join('')+'</div><div class="months">'+mon.map(function(x){return '<span>'+MON[x.m]+'</span>'}).join('')+'</div>'+
  '<h3 style="font-size:16px;margin:16px 0 8px">Biggest in '+periodLabel()+'</h3>'+(big.length?'<div class="led">'+big.map(function(e){return rowHtml(e)}).join('')+'</div>':'<p class="sub">Nothing in this period.</p>')+
  '</div><div class="sf"><button class="btn plain" data-close>Close</button><button class="btn" data-drillgo="'+esc(cat)+'">See all entries</button></div>');
}

/* ---------- widget events ---------- */
document.addEventListener('click',function(ev){
  var t=ev.target.closest('[data-wcat],[data-cday],[data-wclear],[data-txday],[data-txdayclear],[data-txmonth],[data-group],[data-drill],[data-drillgo],[data-go2rec],[data-scrub]');if(!t)return;var d=t.dataset;
  if(d.wcat){S.wsel.cat=S.wsel.cat===d.wcat?null:d.wcat;render(true);return}
  if(d.cday){if(S.view==='wallet'){S.wsel.day=S.wsel.day===d.cday?null:d.cday}else{S.tx.day=d.cday;S.view='transactions'}render(true);return}
  if(d.wclear!==undefined){S.wsel={day:null,cat:null};render(true);return}
  if(d.txday){S.tx.day=S.tx.day===d.txday?null:d.txday;render(true);return}
  if(d.txdayclear!==undefined){S.tx.day=null;render(true);return}
  if(d.txmonth){S.mode='month';S.month=+d.txmonth;S.tx.day=null;render(true);return}
  if(d.group){S.tx.group=d.group;render(true);return}
  if(d.drill){ev.stopPropagation();drill(d.drill);return}
  if(d.drillgo){closeSheet();S.tx.cat=d.drillgo;S.tx.tab='all';S.tx.day=null;S.view='transactions';render();return}
  if(d.go2rec!==undefined){S.tx.tab='rec';go('transactions');return}
  if(d.scrub!==undefined&&window._line&&S.view==='wallet'){var i=scrubIndex(ev,t);var p=window._line.pts[i];if(!p)return;if(S.mode==='year'){S.mode='month';S.month=p.m;S.wsel.day=null}else S.wsel.day=S.wsel.day===p.k?null:p.k;render(true)}
},true);
function scrubIndex(ev,el){var r=el.getBoundingClientRect(),x=(ev.clientX-r.left)/r.width,N=window._line.N;return Math.max(0,Math.min(N-1,Math.round((x*600-10)/580*(N-1))))}
document.addEventListener('pointermove',function(ev){
  var el=ev.target.closest&&ev.target.closest('[data-scrub]');if(!el||!window._line)return;var L=window._line,i=scrubIndex(ev,el),p=L.pts[i];if(!p)return;
  var cur=el.querySelector('.cur'),tip=el.querySelector('.tip'),xp=L.X(i);cur.setAttribute('x1',xp);cur.setAttribute('x2',xp);cur.style.display='';
  tip.hidden=false;tip.innerHTML='<b>'+p.lab+'</b>'+inr(p.bal)+(p.n!=null?'<em>'+(p.n?p.n+' entries'+(p.sp?', spent '+inr(p.sp):''):'No entries')+'</em>':'');
  var pct=xp/600*100;tip.style.left=Math.min(78,Math.max(2,pct-10))+'%';
});
document.addEventListener('pointerleave',function(ev){var el=ev.target&&ev.target.closest&&ev.target.closest('[data-scrub]');if(el){el.querySelector('.cur').style.display='none';el.querySelector('.tip').hidden=true}},true);
var _go=go;go=function(v,o){if(v==='wallet'||v==='wallets')S.wsel={day:null,cat:null};if(v!=='transactions')S.tx.day=null;_go(v,o)};

/* ---------- v.next: wallet money in/out isolation, wallet-coded flow and 6-month bars ---------- */
(function(){var st=document.createElement('style');st.textContent=
'.ftiles{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:14px}'+
'.ft{position:relative;text-align:left;background:#fff;border:2px solid var(--ink);border-radius:14px;padding:12px 14px;cursor:pointer;font:inherit;color:var(--ink)}'+
'.ft small{display:block;font-size:13px;font-weight:600;color:var(--grey)}.ft b{display:block;font-size:20px;font-weight:800;letter-spacing:-.02em;margin-top:2px}.ft em{display:block;font-style:normal;font-size:12px;color:var(--grey);margin-top:2px}'+
'.ft[aria-pressed="true"]{background:var(--ink);color:#fff;box-shadow:4px 4px 0 var(--saffron)}.ft[aria-pressed="true"] small,.ft[aria-pressed="true"] em{color:#C6CEE6}.ft[aria-pressed="true"] b{color:#fff}'+
'.ft:hover{box-shadow:4px 4px 0 var(--blue)}.ft[aria-pressed="true"]:hover{box-shadow:4px 4px 0 var(--saffron)}'+
'.tip{position:absolute;left:0;top:calc(100% + 8px);z-index:30;width:290px;background:#fff;color:var(--ink);border:2px solid var(--ink);border-radius:12px;padding:12px;box-shadow:5px 5px 0 rgba(19,34,75,.18);opacity:0;visibility:hidden;transform:translateY(-4px);transition:opacity .12s,transform .12s;pointer-events:none;text-align:left}'+
'.ft:hover .tip,.ft:focus-visible .tip{opacity:1;visibility:visible;transform:none}.ft[aria-pressed="true"] .tip{display:none}.ftiles .ft:nth-child(4) .tip,.ftiles .ft:nth-child(3) .tip{left:auto;right:0}'+
'.tip h5{font-size:13px;margin:0 0 6px;font-weight:800}.tip .tb{display:flex;align-items:flex-end;gap:3px;height:60px;margin:4px 0 2px}.tip .tb i{flex:1;background:#C9D4EF;border-radius:3px 3px 0 0;min-height:2px}.tip .tb i.cur{background:var(--blue)}'+
'.tip .tm{display:flex;gap:3px;font-size:9.5px;color:var(--grey)}.tip .tm span{flex:1;text-align:center}.tip .tr2{display:flex;justify-content:space-between;gap:8px;font-size:12.5px;padding:3px 0;border-top:1px dashed #D3DCEE}.tip .tr2:first-of-type{border-top:0}.tip .tr2 b{font-size:12.5px;display:inline;margin:0;color:var(--ink)}'+
'.iso{border-left:6px solid var(--blue)}.iso.out{border-left-color:var(--red)}.iso .cat{cursor:pointer}'+
'.wleg{display:flex;flex-wrap:wrap;gap:6px 14px;margin-top:10px;font-size:12.5px;font-weight:600}.wleg span{display:inline-flex;align-items:center;gap:6px}.wleg i{width:12px;height:12px;border-radius:3px;border:1.5px solid var(--ink)}'+
'.wbars{display:flex;align-items:flex-end;gap:10px;height:190px;padding-top:18px}.wbars .wb{flex:1;display:flex;flex-direction:column-reverse;height:100%;position:relative}.wbars .wb>span{position:absolute;top:-18px;left:0;right:0;text-align:center;font-size:12px;font-weight:700}'+
'.wbars .wseg{display:block;width:100%;border:1.5px solid var(--ink);border-top-width:0;cursor:pointer;padding:0;min-height:0}.wbars .wseg:last-child{border-top-width:1.5px;border-radius:5px 5px 0 0}.wbars .wseg:first-child{border-radius:0}.wbars .wseg:only-child{border-radius:5px 5px 0 0}.wbars .wseg:hover{filter:brightness(1.12)}'+
'.wbars .wb.cur>span{color:var(--blue)}.wbars .wb>span em{display:block;font-style:normal;font-size:10.5px;font-weight:600;color:var(--grey)}.wbars .wb>span{top:-30px!important}.wbars{padding-top:32px!important}.wbars .wseg.ghost{background:repeating-linear-gradient(135deg,#C9D1E3 0 4px,#fff 4px 8px);border-style:dashed}.wleg i.gh{background:repeating-linear-gradient(135deg,#C9D1E3 0 3px,#fff 3px 6px);border-style:dashed}.flowsel{margin-top:12px;border-top:2px dashed #D3DCEE;padding-top:12px}.flowsel h4{font-size:15px;margin:0 0 8px}.flow .fn{cursor:pointer}.flow .dim{opacity:.12}'+
'@container app (max-width:760px){.ftiles{grid-template-columns:1fr 1fr}.tip{display:none}.ft b{font-size:17px}.wbars{gap:6px}}';
document.head.appendChild(st)})();

var WPAL=['#2D52C4','#E25555','#17894C','#F5A524','#7C3AED','#0891B2','#DB2777','#65A30D','#EA580C','#475569','#0D9488','#A16207','#38BDF8','#BE123C','#1D4ED8'];
function wcol(id){var i=S.wallets.findIndex(function(w){return w.id===id});return i<0?'#94A3B8':WPAL[i%WPAL.length]}
S.wsel.flow=null;S.flowSel=null;

/* which entries count for a flow, from this wallet's point of view */
function flowMatch(e,f,wid){if(f==='in')return e.type==='i';if(f==='out')return e.type==='e';if(f==='tin')return e.type==='t'&&e.to===wid;if(f==='tout')return e.type==='t'&&e.wal===wid;return true}
function flowKey(e,f){if(f==='tin')return W(e.wal).e+' From '+W(e.wal).name;if(f==='tout')return W(e.to).e+' To '+W(e.to).name;return e.cat}
var FLN={in:'Money in',out:'Money out',tin:'Transfers in',tout:'Transfers out'};
function flowBreak(list,f){var m={};list.forEach(function(e){var k=flowKey(e,f);m[k]=(m[k]||0)+e.amt});return Object.keys(m).map(function(k){return [k,m[k]]}).sort(function(a,b){return b[1]-a[1]})}
function flowMonths(wid,f){var y=S.year,out=[];for(var m=0;m<12;m++){if(y===TY&&m>TM)break;out.push(sumBy(S.entries.filter(function(e){var p=dparts(e.date);return p.y===y&&p.m===m&&(e.wal===wid||e.to===wid)&&flowMatch(e,f,wid)}),function(e){return e.amt}))}return out}

function flowTiles(wid,list){
  return '<div class="ftiles" role="group" aria-label="Money in and out">'+['in','out','tin','tout'].map(function(f){
    var it=list.filter(function(e){return flowMatch(e,f,wid)}),tot=sumBy(it,function(e){return e.amt}),br=flowBreak(it,f).slice(0,4),ms=flowMonths(wid,f),mx=Math.max.apply(null,ms)||1;
    var tip='<span class="tip" role="tooltip"><h5>'+FLN[f]+' by month, '+S.year+'</h5><span class="tb">'+ms.map(function(v,m){return '<i class="'+(S.mode==='month'&&m===S.month?'cur':'')+'" style="height:'+Math.max(3,v/mx*100)+'%" title="'+MON[m]+' '+inr(v)+'"></i>'}).join('')+'</span><span class="tm">'+ms.map(function(v,m){return '<span>'+MON[m]+'</span>'}).join('')+'</span>'+
      '<h5 style="margin-top:10px">'+(br.length?'Biggest in '+periodLabel():'Nothing in '+periodLabel())+'</h5>'+br.map(function(x){return '<span class="tr2"><span>'+esc(x[0])+'</span><b>'+inr(x[1])+'</b></span>'}).join('')+'</span>';
    return '<button class="ft" data-wflow="'+f+'" aria-pressed="'+(S.wsel.flow===f)+'"><small>'+FLN[f]+'</small><b class="'+(S.wsel.flow===f?'':(f==='in'?'in':f==='out'?'out':'tr'))+'">'+inr(tot)+'</b><em>'+it.length+' '+(it.length===1?'entry':'entries')+' · tap to isolate</em>'+tip+'</button>'}).join('')+'</div>';
}
function isoCard(wid,list){
  var f=S.wsel.flow;if(!f)return '';var it=list.filter(function(e){return flowMatch(e,f,wid)}),tot=sumBy(it,function(e){return e.amt}),br=flowBreak(it,f),mx=br.length?br[0][1]:1;
  var head=br.length?(f==='in'||f==='tin'?'Most of it came from ':'Most of it went on ')+'<b>'+esc(br[0][0])+'</b> ('+Math.round(br[0][1]/(tot||1)*100)+'%)'+(br[1]?', then <b>'+esc(br[1][0])+'</b> ('+Math.round(br[1][1]/(tot||1)*100)+'%)':'')+'.':'Nothing here for '+periodLabel()+'.';
  var big=it.slice().sort(function(a,b){return b.amt-a.amt})[0];
  var rows=br.map(function(x,i){var cat=(f==='in'||f==='out');return '<div class="cat"'+(cat?' data-wcat="'+esc(x[0])+'"':'')+'><span class="nm">'+(cat?(CATMAP[x[0]]||{e:''}).e+' ':'')+esc(x[0])+'</span><span class="tk"><i style="width:'+Math.max(2,x[1]/mx*100)+'%;background:'+(f==='in'?'var(--green)':f==='out'?'var(--red)':'var(--blue)')+'"></i></span><b>'+inr(x[1])+'</b></div>'}).join('');
  return '<div class="card iso'+(f==='out'?' out':'')+'" style="margin-top:14px"><h3>'+FLN[f]+' only · '+periodLabel()+' <small>'+it.length+' entries · '+inr(tot)+'</small></h3><p class="pbig" style="font-size:16px;margin-bottom:10px">'+head+(big?' Biggest single entry: '+esc(big.desc)+', '+inr(big.amt)+'.':'')+'</p>'+rows+'<p class="sub" style="margin-top:8px">'+((f==='in'||f==='out')?'Tap a category to narrow the list. ':'')+'<button class="link" data-wflow="'+f+'">Show everything again</button></p></div>';
}

V.wallet=function(){
  var w=W(S.wid),list=periodEntries(S.wid),t=totals(list,S.wid),f=S.wsel.flow;
  var startKey=S.mode==='year'?(S.year-1)+'-12-31':(S.month===0?(S.year-1)+'-12-31':ymd(S.year,S.month-1,dim(S.year,S.month-1)));
  var openBal=balAfter(S.wid,startKey);
  var filtered=list.filter(function(e){return (!f||flowMatch(e,f,S.wid))&&(!S.wsel.day||e.date===S.wsel.day)&&(!S.wsel.cat||e.cat===S.wsel.cat)});
  var all=totals(S.entries.filter(function(e){return e.wal===w.id||e.to===w.id}),w.id);
  var chips=(S.wsel.day||S.wsel.cat||f)?'<div class="fchips">Showing '+(f?'<span class="pill" aria-pressed="true">'+FLN[f]+' only</span>':'')+(S.wsel.day?'<span class="pill" aria-pressed="true">'+dlabel(S.wsel.day)+'</span>':'')+(S.wsel.cat?'<span class="pill" aria-pressed="true">'+esc(S.wsel.cat)+'</span>':'')+'<button class="link" data-wclear>Show the whole '+(S.mode==='year'?'year':'month')+'</button></div>':'';
  return '<button class="back" data-go="wallets">‹ All wallets</button><div class="hrow"><div class="whead"><span class="e" style="border-color:'+w.c+'">'+w.e+'</span><div><h1 class="h">'+esc(w.name)+'</h1><p class="sub">'+(w.kind?esc(w.kind)+' · ':'')+'Balance today <b class="'+(w.bal<0?'out':'')+'">'+inr(w.bal,true)+'</b></p></div></div><div style="display:flex;gap:8px"><button class="btn plain" data-editwal>Edit wallet</button><button class="btn" data-add data-addwal="'+w.id+'">＋ Add entry</button></div></div>'+
  periodBar()+
  '<h2 class="wh2">'+periodLabel()+' at a glance</h2>'+flowTiles(S.wid,list)+isoCard(S.wid,list)+
  (f?'':'<div class="g gside"><div class="card"><h3>Balance bridge <small>tap a bar to isolate it</small></h3>'+bridgeSvg(S.wid,list,openBal)+'<p class="sub">Opened at <b>'+inr(openBal)+'</b>, '+(t.inc?'took in '+inr(t.inc)+', ':'')+(t.exp?'spent '+inr(t.exp)+', ':'')+((t.tin||t.tout)?'moved '+inr(t.tin-t.tout)+' net between wallets, ':'')+(Math.abs(otherMoves(S.wid,list))>=0.005?'loans and adjustments came to '+inr(otherMoves(S.wid,list))+', ':'')+'and '+(S.mode==='month'&&S.year===TY&&S.month===TM?'stands at ':'closed at ')+'<b>'+inr(openBal+t.inc-t.exp+t.tin-t.tout+otherMoves(S.wid,list))+'</b>.</p></div>'+
  '<div class="card"><h3>Where it went <small>tap a ring</small></h3>'+ringsHtml(list)+'</div></div>'+
  '<div class="card" style="margin-top:14px"><h3>Balance through '+(S.mode==='year'?S.year:MONL[S.month])+' <small>drag along the line, tap to pick a '+(S.mode==='year'?'month':'day')+'</small></h3>'+lineSvg(S.wid)+'</div>')+
  '<div class="g gside" style="margin-top:14px"><div>'+chips+ledger(filtered,S.wid)+'</div><div class="g" style="align-content:start"><div class="card"><h3>Spend calendar <small>tap a day</small></h3>'+calendarHtml(S.wid,list)+'</div><details class="card alltime" style="margin-top:0"><summary>All-time totals</summary><div class="g g2" style="margin-top:10px"><div class="stat"><small>Money in</small><b class="in" style="font-size:17px">'+inr(all.inc)+'</b></div><div class="stat"><small>Money out</small><b class="out" style="font-size:17px">'+inr(all.exp)+'</b></div><div class="stat"><small>Transfers in</small><b class="tr" style="font-size:17px">'+inr(all.tin)+'</b></div><div class="stat"><small>Transfers out</small><b class="tr" style="font-size:17px">'+inr(all.tout)+'</b></div></div></details></div></div>';
};
/* bridge bars become hoverable + clickable */
var _bridge=bridgeSvg;bridgeSvg=function(wid,list,ob){var map={'Money in':'in','Money out':'out','Transfers in':'tin','Transfers out':'tout'},i=0,labs=['Opening','Money in','Money out','Transfers in','Transfers out','Closing'];
  return _bridge(wid,list,ob).replace(/<rect /g,function(m){var l=labs[i++];var f=map[l];return f?'<rect data-wflow="'+f+'" style="cursor:pointer" ':m}).replace(/(<rect data-wflow="(\w+)"[^>]*?)\/>/g,function(m,a,f){return a+'><title>'+FLN[f]+': tap to see only these entries</title></rect>'})};

/* ---------- analytics: spending by wallet, last 6 months ---------- */
function walletMonths(){return L6().map(function(ym){var reg={},oo={};S.entries.forEach(function(e){var p=dparts(e.date);if(p.y===ym.y&&p.m===ym.m&&e.type==='e'){var o=e.oo?oo:reg;o[e.wal]=(o[e.wal]||0)+e.amt}});return {y:ym.y,m:ym.m,reg:reg,oo:oo}})}
function hatch(c){return 'repeating-linear-gradient(135deg,'+c+' 0 5px,'+hexA(c,.35)+' 5px 10px)'}
function walletBars(excl){
  var s=walletMonths(),tot={};function sm(o){return sumBy(Object.keys(o),function(k){return o[k]})}
  s.forEach(function(x){[x.reg,x.oo].forEach(function(o,j){if(excl&&j)return;Object.keys(o).forEach(function(k){tot[k]=(tot[k]||0)+o[k]})})});
  var order=S.wallets.map(function(w){return w.id}).filter(function(id){return tot[id]||s.some(function(x){return x.oo[id]})});
  var max=Math.max.apply(null,s.map(function(x){return sm(x.reg)+sm(x.oo)}))||1;
  var hidden=sumBy(s,function(x){return sm(x.oo)});
  return '<div class="wbars">'+s.map(function(x){var r=sm(x.reg),o=sm(x.oo),t=r+(excl?0:o),segs='';
    order.forEach(function(id){var v=x.reg[id];if(v)segs+='<button class="wseg" data-wgo="'+id+'" data-wm="'+x.y+'-'+x.m+'" style="height:'+(v/max*84)+'%;background:'+wcol(id)+'" title="'+esc(W(id).name)+' · '+MONL[x.m]+' everyday: '+inr(v)+'. Tap to open."></button>'});
    if(o){var lines=order.filter(function(id){return x.oo[id]}).map(function(id){return W(id).name+' '+inr(x.oo[id])}).join(', ');
      if(excl)segs+='<button class="wseg ghost" data-exclfix style="height:'+(o/max*84)+'%" title="One-offs hidden in '+MONL[x.m]+': '+esc(lines)+'. Tap to include them."></button>';
      else order.forEach(function(id){var v=x.oo[id];if(v)segs+='<button class="wseg" data-wgo="'+id+'" data-wm="'+x.y+'-'+x.m+'" style="height:'+(v/max*84)+'%;background:'+hatch(wcol(id))+'" title="'+esc(W(id).name)+' · '+MONL[x.m]+' one-offs: '+inr(v)+'. Tap to open."></button>'})}
    return '<div class="wb'+(x.m===S.month&&x.y===S.year&&S.mode==='month'?' cur':'')+'"><span>'+kfmt(t)+(excl&&o?'<em>+'+kfmt(o)+' one-off</em>':'')+'</span>'+segs+'</div>'}).join('')+'</div><div class="months">'+s.map(function(x){return '<span>'+MON[x.m]+'</span>'}).join('')+'</div>'+
  '<div class="wleg">'+order.sort(function(a,b){return (tot[b]||0)-(tot[a]||0)}).map(function(id){return '<span><i style="background:'+wcol(id)+'"></i>'+esc(W(id).name)+' '+kfmt(tot[id]||0)+'</span>'}).join('')+(excl?(hidden?'<span><i class="gh"></i>One-offs, hidden '+kfmt(hidden)+'</span>':''):'<span><i style="background:'+hatch('#5C6683')+'"></i>Striped = one-offs</span>')+'</div>'+
  (excl&&hidden?'<p class="sub" style="margin-top:8px">Dotted blocks are one-offs, left out of the everyday view. <button class="link" data-exclfix>Show them in colour</button></p>':'');
}

/* ---------- analytics: money flow, source → wallet → where it went ---------- */
flowHtml=function(list){
  var use=list.filter(function(e){return (e.type==='i'||e.type==='e')&&!(S.ana.excl&&e.oo)});
  var inW={},outW={},srcT={},dstT={},sw={},wd={};
  use.forEach(function(e){if(e.type==='i'){srcT[e.cat]=(srcT[e.cat]||0)+e.amt;inW[e.wal]=(inW[e.wal]||0)+e.amt;var k=e.cat+'|'+e.wal;sw[k]=(sw[k]||0)+e.amt}else{var g=(CATMAP[e.cat]||{g:'Other'}).g;dstT[g]=(dstT[g]||0)+e.amt;outW[e.wal]=(outW[e.wal]||0)+e.amt;var k2=e.wal+'|'+g;wd[k2]=(wd[k2]||0)+e.amt}});
  var inT=sumBy(Object.keys(srcT),function(k){return srcT[k]}),outT=sumBy(Object.keys(dstT),function(k){return dstT[k]});
  if(!inT&&!outT)return '<div class="card"><h3>Money flow</h3><p class="sub">Nothing logged for '+periodLabel()+'.</p></div>';
  var TT=Math.max(inT,outT);
  function squash(obj,thr,other){var big=[],small=[];Object.keys(obj).sort(function(a,b){return obj[b]-obj[a]}).forEach(function(k){if(obj[k]/TT>=thr)big.push(k);else small.push(k)});if(small.length===1){big.push(small[0]);small=[]}return {keep:big,small:small,other:other}}
  var SQs=squash(srcT,.035,'Other income'),SQd=squash(dstT,.035,'Other spending');
  var walIds=Object.keys(Object.assign({},inW,outW)),SQw=(function(){var o={};walIds.forEach(function(id){o[id]=Math.max(inW[id]||0,outW[id]||0)});return squash(o,.02,'other')})();
  function sKey(c){return SQs.small.indexOf(c)>-1?'Other income':c}function dKey(g){return SQd.small.indexOf(g)>-1?'Other spending':g}function wKey(id){return SQw.small.indexOf(id)>-1?'other':id}
  var S2={},D2={},WI={},WO={},SW={},WD={};
  Object.keys(sw).forEach(function(k){var p=k.split('|'),a=sKey(p[0]),b=wKey(p[1]);S2[a]=(S2[a]||0)+sw[k];WI[b]=(WI[b]||0)+sw[k];SW[a+'|'+b]=(SW[a+'|'+b]||0)+sw[k]});
  Object.keys(wd).forEach(function(k){var p=k.split('|'),a=wKey(p[0]),b=dKey(p[1]);D2[b]=(D2[b]||0)+wd[k];WO[a]=(WO[a]||0)+wd[k];WD[a+'|'+b]=(WD[a+'|'+b]||0)+wd[k]});
  var srcs=Object.keys(S2).sort(function(a,b){return (a==='Other income')-(b==='Other income')||S2[b]-S2[a]}),dsts=Object.keys(D2).sort(function(a,b){return (a==='Other spending')-(b==='Other spending')||D2[b]-D2[a]});
  var wals=Object.keys(Object.assign({},WI,WO)).sort(function(a,b){return (a==='other')-(b==='other')||Math.max(WI[b]||0,WO[b]||0)-Math.max(WI[a]||0,WO[a]||0)});
  function wName(id){return id==='other'?'Other wallets':W(id).name}function wC(id){return id==='other'?'#94A3B8':wcol(id)}
  var nmax=Math.max(srcs.length,dsts.length,wals.length),gap=8,SLOT=36,H=Math.max(300,nmax*30),W2=860,nw=14,lx=180,mx=W2/2-60,rx=W2-170-nw;
  var midTot=sumBy(wals,function(id){return Math.max(WI[id]||0,WO[id]||0)});
  var T=Math.max(inT,outT,midTot),avail=H-gap*(nmax-1);function hh(v){return Math.max(2,v/T*avail)}
  var maxY=0;function stack(keys,val){var y=0,o={};keys.forEach(function(k){var h=hh(val(k));o[k]={y:y,h:h};y+=Math.max(h,SLOT)+gap});maxY=Math.max(maxY,y);return o}
  var L=stack(srcs,function(k){return S2[k]}),R=stack(dsts,function(k){return D2[k]}),M=stack(wals,function(id){return Math.max(WI[id]||0,WO[id]||0)});
  var sel=S.flowSel;function on(kind,a,b){if(!sel)return true;if(sel.k==='src')return kind==='sw'&&a===sel.n;if(sel.k==='dst')return kind==='wd'&&b===sel.n;if(sel.k==='wal')return (kind==='sw'&&b===sel.n)||(kind==='wd'&&a===sel.n);return true}
  var svg='<svg viewBox="0 0 '+W2+' '+(maxY+10)+'" class="wsvg flow" role="img" aria-label="Money flow from income sources, through wallets, to where it went">';
  var lo={},mi={},mo={},ro={};srcs.forEach(function(k){lo[k]=0});wals.forEach(function(k){mi[k]=0;mo[k]=0});dsts.forEach(function(k){ro[k]=0});
  srcs.forEach(function(s){wals.forEach(function(w){var v=SW[s+'|'+w];if(!v)return;var h=v/T*avail;svg+=ribbon(lx+nw,L[s].y+lo[s],h,mx,M[w].y+mi[w],h,hexA(wC(w),.38)).replace('/>','><title>'+esc(s)+' → '+esc(wName(w))+': '+inr(v)+'</title></path>').replace('<path','<path class="'+(on('sw',s,w)?'':'dim')+'"');lo[s]+=h;mi[w]+=h})});
  wals.forEach(function(w){dsts.forEach(function(d){var v=WD[w+'|'+d];if(!v)return;var h=v/T*avail;svg+=ribbon(mx+nw,M[w].y+mo[w],h,rx,R[d].y+ro[d],h,hexA(wC(w),.30)).replace('/>','><title>'+esc(wName(w))+' → '+esc(d)+': '+inr(v)+'</title></path>').replace('<path','<path class="'+(on('wd',w,d)?'':'dim')+'"');mo[w]+=h;ro[d]+=h})});
  function lab(x,y,anchor,t1,t2){return '<text x="'+x+'" y="'+(y-2)+'" text-anchor="'+anchor+'" font-size="12.5" font-weight="700" fill="#13224B" style="paint-order:stroke;stroke:#fff;stroke-width:4px">'+esc(t1.length>24?t1.slice(0,22)+'…':t1)+'</text><text x="'+x+'" y="'+(y+13)+'" text-anchor="'+anchor+'" font-size="11.5" fill="#5C6683" style="paint-order:stroke;stroke:#fff;stroke-width:4px">'+t2+'</text>'}
  srcs.forEach(function(s){var n=L[s];svg+='<g class="fn" data-fsel="src|'+esc(s)+'"><rect x="'+lx+'" y="'+n.y+'" width="'+nw+'" height="'+n.h+'" fill="#13224B" stroke="#13224B" stroke-width="1.2"/>'+lab(lx-8,n.y+n.h/2,'end',s,kfmt(S2[s]))+'</g>'});
  wals.forEach(function(w){var n=M[w];svg+='<g class="fn" data-fsel="wal|'+w+'"><rect x="'+mx+'" y="'+n.y+'" width="'+nw+'" height="'+n.h+'" fill="'+wC(w)+'" stroke="#13224B" stroke-width="1.2"/>'+lab(mx+nw+8,n.y+Math.max(n.h,SLOT-8)/2+2,'start',wName(w),'pot · got '+kfmt(WI[w]||0)+', spent '+kfmt(WO[w]||0))+'</g>'});
  dsts.forEach(function(d){var n=R[d];svg+='<g class="fn" data-fsel="dst|'+esc(d)+'"><rect x="'+rx+'" y="'+n.y+'" width="'+nw+'" height="'+n.h+'" fill="#13224B" stroke="#13224B" stroke-width="1.2"/>'+lab(rx+nw+8,n.y+n.h/2,'start',d,kfmt(D2[d])+' · '+Math.round(D2[d]/(outT||1)*100)+'%')+'</g>'});
  svg+='</svg>';
  // selection panel
  var panel='',catPanel='';
  if(sel){var rows=[],title='';
    if(sel.k==='src'){title=esc(sel.n)+' · '+inr(S2[sel.n]||0)+' came into';rows=wals.map(function(w){return [wName(w),SW[sel.n+'|'+w]||0,wC(w),w]}).filter(function(r){return r[1]})}
    if(sel.k==='dst'){title=esc(sel.n)+' · '+inr(D2[sel.n]||0)+' was paid from';rows=wals.map(function(w){return [wName(w),WD[w+'|'+sel.n]||0,wC(w),w]}).filter(function(r){return r[1]});
      var cw={},ct={};use.forEach(function(e){if(e.type!=='e')return;if(dKey((CATMAP[e.cat]||{g:'Other'}).g)!==sel.n)return;var w=wKey(e.wal);ct[e.cat]=(ct[e.cat]||0)+e.amt;cw[e.cat]=cw[e.cat]||{};cw[e.cat][w]=(cw[e.cat][w]||0)+e.amt});
      var cats=Object.keys(ct).sort(function(a,b){return ct[b]-ct[a]}),cmax=cats.length?ct[cats[0]]:1;
      catPanel='<h4 style="margin-top:16px">What it went on</h4>'+cats.map(function(c){var ws=Object.keys(cw[c]).sort(function(a,b){return cw[c][b]-cw[c][a]});
        return '<div class="cat" data-drill="'+esc(c)+'" style="cursor:pointer"><span class="nm">'+(CATMAP[c]||{e:''}).e+' '+esc(c)+'<small style="display:block;font-weight:500;color:var(--grey);font-size:12px">'+ws.map(function(w){return esc(wName(w))+' '+kfmt(cw[c][w])}).join(' · ')+'</small></span><span class="tk" style="display:flex;overflow:hidden"><span style="display:flex;width:'+Math.max(2,ct[c]/cmax*100)+'%">'+ws.map(function(w){return '<i style="display:block;height:100%;width:'+(cw[c][w]/ct[c]*100)+'%;background:'+wC(w)+'" title="'+esc(wName(w))+' '+inr(cw[c][w])+'"></i>'}).join('')+'</span></span><b>'+inr(ct[c])+' · '+Math.round(ct[c]/(D2[sel.n]||1)*100)+'%</b></div>'}).join('')}
    if(sel.k==='wal'){title=esc(wName(sel.n))+' pot · got '+inr(WI[sel.n]||0)+', spent '+inr(WO[sel.n]||0);
      var ins=srcs.map(function(s){return ['＋ '+s,SW[s+'|'+sel.n]||0,'#17894C']}).filter(function(r){return r[1]}),outs=dsts.map(function(d){return ['− '+d,WD[sel.n+'|'+d]||0,'#E25555']}).filter(function(r){return r[1]});rows=ins.concat(outs)}
    rows.sort(function(a,b){return sel.k==='wal'?0:b[1]-a[1]});var rmax=Math.max.apply(null,rows.map(function(r){return r[1]}))||1,rt=sumBy(rows,function(r){return r[1]});
    panel='<div class="flowsel"><h4>'+title+'</h4>'+rows.map(function(r){return '<div class="cat"'+(r[3]&&r[3]!=='other'?' data-wal="'+r[3]+'"':'')+'><span class="nm">'+esc(r[0])+'</span><span class="tk"><i style="width:'+Math.max(2,r[1]/rmax*100)+'%;background:'+r[2]+'"></i></span><b>'+inr(r[1])+(sel.k==='wal'?'':' · '+Math.round(r[1]/(rt||1)*100)+'%')+'</b></div>'}).join('')+catPanel+'<p class="sub" style="margin-top:6px">'+(sel.k!=='wal'?'Tap a wallet to open it'+(sel.k==='dst'?', or a category to see its entries':'')+'. ':'')+'<button class="link" data-fsel="">Clear selection</button></p></div>'}
  var leg='<div class="wleg">'+wals.map(function(w){return '<span><i style="background:'+wC(w)+'"></i>'+esc(wName(w))+'</span>'}).join('')+'</div>';
  return '<div class="card"><h3>Money flow <small>'+(S.ana.excl?'one-offs and transfers excluded':'everything except transfers')+' · tap any bar</small></h3><div style="overflow-x:auto">'+svg+'</div>'+leg+
    '<p class="sub" style="margin-top:8px">'+(srcs.length?'':'<b>No income was logged in '+esc(periodLabel())+'</b>, so the left column is empty. ')+'Left, where money came from; middle, the pot it landed in or was spent from; right, where it went. '+(outT>inT?'You spent '+inr(outT-inT)+' more than came in, so the gap came from wallet balances or loan money.':'You kept '+inr(inT-outT)+'.')+'</p>'+panel+'</div>';
};

/* swap the 6-month chart in Analytics for the wallet-coded one */
var _ana3=V.analytics;V.analytics=function(){var h=_ana3();
  return h.replace(/<h3>Spending, last 6 months <small>[^<]*<\/small><\/h3>[\s\S]*?<div class="months">[\s\S]*?<\/div>/,'<h3>Spending, last 6 months <small>by wallet'+(S.ana.excl?', everyday only':', one-offs striped')+' · tap a block</small></h3>'+walletBars(S.ana.excl));
};

document.addEventListener('click',function(ev){
  var t=ev.target.closest('[data-wflow],[data-fsel],[data-wgo],[data-exclfix]');if(!t)return;var d=t.dataset;ev.stopPropagation();ev.preventDefault();
  if(d.wflow){S.wsel.flow=S.wsel.flow===d.wflow?null:d.wflow;S.wsel.cat=null;render(true);return}
  if(d.fsel!==undefined){if(!d.fsel){S.flowSel=null}else{var p=d.fsel.split('|');S.flowSel=(S.flowSel&&S.flowSel.k===p[0]&&S.flowSel.n===p[1])?null:{k:p[0],n:p[1]}}render(true);return}
  if(d.exclfix!==undefined){S.ana.excl=false;render(true);return}
  if(d.wgo){S.mode='month';var wm=d.wm.split('-');S.year=+wm[0];S.month=+wm[1];go('wallet',{wid:d.wgo});return}
},true);
var _go3=go;go=function(v,o){if(v==='wallet'||v==='wallets')S.wsel.flow=null;if(v!=='analytics')S.flowSel=null;_go3(v,o);if(v==='wallet'||v==='wallets')S.wsel.flow=null};

/* ---------- Investments wallet + Invest / Redeem ---------- */
var INV_ID='__inv';
var INV_BUY=['Mutual funds','Future travel | SIP','Mortgage SIP','Mutual fund SIP','Stocks'].filter(function(c){return CATMAP[c]});
var INV_SELL=['Mutual fund redemption','Stocks redemption'].filter(function(c){return CATMAP[c]});
(function(){var g=CATS.filter(function(x){return x[0]==='Investments'})[0];
  if(g&&!CATMAP['Mutual fund loss']&&!CATMAP['Investment loss']){g[1].push(['Investment loss','📉']);CATMAP['Investment loss']={e:'📉',g:'Investments'}}
  var ig=CATS.filter(function(x){return x[0]==='Income'})[0];
  if(ig&&!CATMAP['Mutual fund redemption']&&!CATMAP['Investment redemption']){ig[1].push(['Investment redemption','🏦']);CATMAP['Investment redemption']={e:'🏦',g:'Income'};INV_SELL.push('Investment redemption')}
})();
var PROFIT_CAT=CATMAP['Mutual fund profits']?'Mutual fund profits':(CATMAP['Stock gains']?'Stock gains':'Interest');
var LOSS_CAT=CATMAP['Mutual fund loss']?'Mutual fund loss':'Investment loss';
GROUPS.splice(2,0,['invest','Investments']);
(function(){var st=document.createElement('style');st.textContent=
'.typeseg{grid-template-columns:repeat(5,1fr)!important;display:grid!important}.typeseg button[aria-pressed=true][data-t=v]{background:#D9F2EE}.typeseg button[aria-pressed=true][data-t=r]{background:#FFF1D6}'+
'.am.inv{color:#0D9488}.tag.ivt{background:#D9F2EE;color:#0F5F57;border-color:#9ED9CF}.rpv{background:#F6F8FD;border:1.5px dashed #B9C5E4;border-radius:12px;padding:10px 12px;font-size:14px;margin:4px 0 14px}.rpv b{font-weight:800}.rpv .ln{display:flex;justify-content:space-between;gap:10px;padding:3px 0}'+
'.invnote{border-left:6px solid #0D9488}@container app (max-width:760px){.typeseg button{font-size:13px;padding:8px 2px}}';document.head.appendChild(st)})();

function retrofitInvest(){return;
  if(!S.wallets.some(function(w){return w.id===INV_ID}))S.wallets.splice(2,0,{id:INV_ID,name:'Investments',e:'📈',c:'#0D9488',g:'invest',kind:'At cost, since tracking began',bal:0});
  var inv=W(INV_ID);inv.bal=0;
  S.entries.forEach(function(e){
    if(e.type==='e'&&INV_BUY.indexOf(e.cat)>-1){e.type='t';e.to=INV_ID;e.inv='buy';e.kind=null;e.oo=false}
    else if(e.type==='i'&&INV_SELL.indexOf(e.cat)>-1){e.type='t';e.to=e.wal;e.wal=INV_ID;e.inv='sell'}
    if(e.type==='t'){if(e.to===INV_ID)inv.bal+=e.amt;if(e.wal===INV_ID)inv.bal-=e.amt}
  });inv.bal=Math.round(inv.bal*100)/100;
}
retrofitInvest();
var _freshI=fresh;fresh=function(){_freshI();retrofitInvest()};

/* rows and detail */
var _rowI=rowHtml;rowHtml=function(e,ctx){
  if(!e.inv)return _rowI(e,ctx);
  var buy=e.inv==='buy',other=buy?W(e.wal):W(e.to),c=CATMAP[e.cat]||{e:'📈'};
  var sign=ctx?(ctx===INV_ID?(buy?'+':'−'):(buy?'−':'+')):'';
  var sub=(buy?'Invested from ':'Redeemed into ')+esc(other.e+' '+other.name);
  return '<button class="row" data-entry="'+e.id+'"><span class="ic">'+(buy?'📈':'🏦')+'</span><span class="w"><b>'+esc(e.desc)+'</b><small>'+esc(e.cat)+' · '+sub+' <span class="tag ivt">'+(buy?'Invested':'Redeemed')+'</span></small>'+(e.note?'<span class="nt">“'+esc(e.note)+'”</span>':'')+'</span><span class="am inv">'+sign+num(e.amt)+'<small>'+(buy?'Invested':'Redeemed at cost')+'</small></span></button>';
};
var _detB=detailBase;detailBase=function(id,confirm){_detB(id,confirm);var e=S.entries.filter(function(x){return x.id===id})[0];if(!e||!e.inv)return;
  var sb=document.querySelector('#layer .sb');if(!sb)return;
  sb.innerHTML=sb.innerHTML.replace('>Transfer</span>','>'+(e.inv==='buy'?'Invested':'Redeemed')+'</span>').replace('<dt>Paid via</dt>','<dt>Investment</dt><dd>'+esc(e.cat)+'</dd><dt>Paid via</dt>');
  if(!confirm)sb.insertAdjacentHTML('beforeend','<p class="sub" style="margin-top:10px">'+(e.inv==='buy'?'Money moved into your Investments wallet. It isn’t counted as spending.':'The cost of what you sold, moved back out of Investments. Any profit or loss is a separate entry.')+'</p>')};

/* category list for Expense hides things that are investments now */
var _catOpt=catOptions;catOptions=function(type,sel){
  if(type==='v')return '<optgroup label="Investments">'+INV_BUY.map(function(c){return '<option value="'+esc(c)+'" '+(sel===c?'selected':'')+'>'+(CATMAP[c]||{e:'•'}).e+' '+esc(c)+'</option>'}).join('')+'</optgroup>';
  return _catOpt(type,sel).replace(new RegExp('<option value="('+INV_BUY.concat(INV_SELL).map(function(c){return c.replace(/[|()]/g,'\\$&')}).join('|')+')"[^>]*>[^<]*</option>','g'),'');
};

/* form: two new types */
var _drawF=drawForm;drawForm=function(err){
  if(F.type!=='v'&&F.type!=='r'){_drawF(err);addTypes();return}
  err=err||{};var t=F.type,inv=W(INV_ID);if(!F.wal||F.wal===INV_ID)F.wal=(S.wallets.filter(function(w){return w.id!==INV_ID})[0]||{}).id;
  var rcv=parseFloat(String(F.amt||'').replace(/[,₹\s]/g,''))||0,cost=parseFloat(String(F.cost||'').replace(/[,₹\s]/g,''))||0,pl=rcv-cost;
  var prev=t==='r'&&rcv&&cost?'<div class="rpv" id="rpv"><div class="ln"><span>⇄ Back to '+esc(W(F.wal).name)+' from Investments, at cost</span><b>'+inr(cost)+'</b></div><div class="ln"><span>'+(pl>=0?'＋ Profit, logged as income ('+esc(PROFIT_CAT)+')':'− Loss, logged as an expense ('+esc(LOSS_CAT)+')')+'</span><b class="'+(pl>=0?'in':'out')+'">'+inr(Math.abs(pl))+'</b></div></div>':'<div class="rpv" id="rpv">'+(t==='r'?'Enter both amounts and we’ll split it into the money coming back and your profit or loss.':'This moves money into your Investments wallet. It won’t count as spending.')+'</div>';
  openSheet('<div class="sh"><h2 id="shTitle">'+(F.editing?'Edit entry':'New entry')+'</h2><button class="x" data-close aria-label="Close">✕</button></div><div class="sb">'+
  '<div class="typeseg" role="group" aria-label="Type"><button type="button" data-t="e" aria-pressed="false">Expense</button><button type="button" data-t="i" aria-pressed="false">Income</button><button type="button" data-t="t" aria-pressed="false">Transfer</button><button type="button" data-t="v" aria-pressed="'+(t==='v')+'">Invest</button><button type="button" data-t="r" aria-pressed="'+(t==='r')+'">Redeem</button></div>'+
  '<label class="field"><span>'+(t==='r'?'Amount received':'Amount invested')+'</span><div class="amt-in'+(err.amt?' bad':'')+'"><span>₹</span><input id="fAmt" inputmode="decimal" value="'+esc(F.amt||'')+'" placeholder="0" data-rcalc></div>'+(err.amt?'<span class="err">'+err.amt+'</span>':'')+'</label>'+
  (t==='r'?'<label class="field"><span>What it cost you</span><div class="amt-in'+(err.cost?' bad':'')+'"><span>₹</span><input id="fCost" inputmode="decimal" value="'+esc(F.cost||'')+'" placeholder="What you paid for the units you sold" data-rcalc></div>'+(err.cost?'<span class="err">'+err.cost+'</span>':'')+'</label>':'')+
  '<label class="field"><span>Description</span><input class="inp'+(err.desc?' bad':'')+'" id="fDesc" value="'+esc(F.desc||'')+'" placeholder="'+(t==='r'?'e.g. Sold 3,000 units of ICICI Gold ETF':'e.g. Kotak Gold Fund, 7,820 units')+'">'+(err.desc?'<span class="err">'+err.desc+'</span>':'')+'</label>'+
  '<div class="two"><label class="field"><span>Date</span><input class="inp" type="date" id="fDate" value="'+F.date+'" max="'+TODAY+'"></label><label class="field"><span>'+(t==='r'?'Money goes into':'Paid from')+'</span><select class="inp" id="fWal">'+walOptions(F.wal).replace('<option value="'+INV_ID+'"','<option disabled value="'+INV_ID+'"')+'</select></label></div>'+
  '<label class="field"><span>'+(t==='r'?'What you sold':'Invested in')+'</span><select class="inp" id="fCat">'+catOptions('v',F.cat||INV_BUY[0])+'</select></label>'+
  prev+
  '<label class="field"><span>Note <span style="font-weight:500;color:var(--grey)">(optional)</span></span><input class="inp" id="fNote" value="'+esc(F.note||'')+'" placeholder="Units, platform, folio"></label>'+
  '<p class="sub">Investments wallet now: <b>'+inr(inv.bal)+'</b> at cost.</p>'+
  '</div><div class="sf"><button class="btn plain" data-close>Cancel</button><button class="btn" id="fSave">'+(F.editing?'Save changes':(t==='r'?'Log redemption':'Log investment'))+'</button></div>');
};
function addTypes(){var ts=document.querySelector('#layer .typeseg');if(!ts||ts.querySelector('[data-t=v]'))return;
  ts.insertAdjacentHTML('beforeend','<button type="button" data-t="v" aria-pressed="false">Invest</button><button type="button" data-t="r" aria-pressed="false">Redeem</button>')}
var _readF=readForm;readForm=function(){if(F.type!=='v'&&F.type!=='r')return _readF();var g=function(id){var el=$('#'+id);return el?el.value:null};F.amt=g('fAmt');F.cost=g('fCost');F.desc=g('fDesc');F.date=g('fDate')||TODAY;F.wal=g('fWal');F.cat=g('fCat');F.note=g('fNote')};
var _entF=entryForm;entryForm=function(edit,preset){_entF(edit,preset);if(edit&&edit.inv==='buy'){F.type='v';F.inv='buy';drawForm()}else if(edit&&edit.inv){F.inv=edit.inv;drawForm()}};
var _saveF=saveForm;saveForm=function(){
  if(F.type!=='v'&&F.type!=='r'){var keep=F.inv;_saveF();if(keep&&F.editing){var x=S.entries.filter(function(y){return y.id===F.id})[0];if(x&&x.type==='t')x.inv=keep}return}
  readForm();var err={},a=parseFloat(String(F.amt).replace(/[,₹\s]/g,'')),c=parseFloat(String(F.cost||'').replace(/[,₹\s]/g,''));
  if(!(a>0))err.amt='Enter an amount above ₹0.';
  if(F.type==='r'&&!(c>0))err.cost='Enter what the sold units cost you. Your note on the purchase usually has it.';
  if(!F.desc||!F.desc.trim())err.desc='Add a short description so you recognise it later.';
  if(Object.keys(err).length){drawForm(err);return}
  var base={date:F.date,desc:F.desc.trim(),via:'Not set',kind:null,note:(F.note||'').trim(),labels:[],rec:false,voice:false},made=[],st=Date.now();
  function mk(o){var e=Object.assign({},base,o);e.id='n'+(st++);return e}
  if(F.type==='v'){var e=mk({type:'t',amt:a,cat:F.cat,wal:F.wal,to:INV_ID,inv:'buy'});
    if(F.editing){var i=S.entries.findIndex(function(x){return x.id===F.id});applyBal(S.entries[i],-1);e.id=F.id;S.entries[i]=e;applyBal(e,1);closeSheet();render(true);toast('Saved');return}
    made.push(e)}
  else{made.push(mk({type:'t',amt:c,cat:F.cat,wal:INV_ID,to:F.wal,inv:'sell'}));var pl=Math.round((a-c)*100)/100;
    if(pl>0)made.push(mk({type:'i',amt:pl,cat:PROFIT_CAT,wal:F.wal,desc:'Profit: '+base.desc}));
    if(pl<0)made.push(mk({type:'e',amt:-pl,cat:LOSS_CAT,wal:F.wal,desc:'Loss: '+base.desc}))}
  made.forEach(function(e){S.entries.push(e);applyBal(e,1)});var p=dparts(F.date);S.year=p.y;if(S.mode==='month')S.month=p.m;closeSheet();render(true);
  toast(F.type==='v'?'Invested '+inr(a)+' from '+W(F.wal).name:'Redeemed '+inr(a)+': '+inr(c)+' back at cost'+(a!==c?', '+(a>c?'profit ':'loss ')+inr(Math.abs(a-c)):''),function(){made.forEach(function(e){removeEntry(e.id,true)})});
};
document.addEventListener('input',function(ev){if(!F||(F.type!=='r'))return;if(!ev.target.matches('[data-rcalc]'))return;
  var a=parseFloat(($('#fAmt').value||'').replace(/[,₹\s]/g,''))||0,c=parseFloat((($('#fCost')||{}).value||'').replace(/[,₹\s]/g,''))||0,pl=a-c,box=$('#rpv');if(!box)return;
  box.innerHTML=a&&c?'<div class="ln"><span>⇄ Back to '+esc(W($('#fWal').value).name)+' from Investments, at cost</span><b>'+inr(c)+'</b></div><div class="ln"><span>'+(pl>=0?'＋ Profit, logged as income ('+esc(PROFIT_CAT)+')':'− Loss, logged as an expense ('+esc(LOSS_CAT)+')')+'</span><b class="'+(pl>=0?'in':'out')+'">'+inr(Math.abs(pl))+'</b></div>':'Enter both amounts and we’ll split it into the money coming back and your profit or loss.'});

/* Investments wallet: explain the balance */
var _walI=V.wallet;V.wallet=function(){var h=_walI();if(S.wid!==INV_ID)return h;
  var all=S.entries.filter(function(e){return e.inv}),put=sumBy(all.filter(function(e){return e.inv==='buy'}),function(e){return e.amt}),out=sumBy(all.filter(function(e){return e.inv==='sell'}),function(e){return e.amt});
  var gain=sumBy(S.entries.filter(function(e){return e.type==='i'&&/profit|gains/i.test(e.cat)}),function(e){return e.amt}),loss=sumBy(S.entries.filter(function(e){return e.type==='e'&&/loss/i.test(e.cat)}),function(e){return e.amt});
  var note='<div class="card invnote" style="margin-bottom:14px"><h3>How this wallet works</h3><p class="sub" style="margin-bottom:10px">Buying moves money in, selling moves the cost back out. Profit and loss are logged separately as income and expense, so investing never inflates your spending.</p><div class="g g4" style="gap:10px"><div class="stat"><small>Put in</small><b style="font-size:18px">'+inr(put)+'</b></div><div class="stat"><small>Taken out, at cost</small><b style="font-size:18px">'+inr(out)+'</b></div><div class="stat"><small>Profits</small><b class="in" style="font-size:18px">'+inr(gain)+'</b></div><div class="stat"><small>Losses</small><b class="out" style="font-size:18px">'+inr(loss)+'</b></div></div>'+
    (W(INV_ID).bal<0?'<p class="sub" style="margin-top:10px">The balance is below zero because you sold holdings bought before you started tracking. Add their cost as an opening balance to see what you hold today.</p>':'')+'</div>';
  return h.replace('<div class="period">',note+'<div class="period">');
};

/* Analytics: an investing card */
var _anaI=V.analytics;V.analytics=function(){var h=_anaI(),list=periodEntries('all');
  var put=sumBy(list.filter(function(e){return e.inv==='buy'}),function(e){return e.amt}),out=sumBy(list.filter(function(e){return e.inv==='sell'}),function(e){return e.amt});
  var gain=sumBy(list.filter(function(e){return e.type==='i'&&/profit|gains/i.test(e.cat)}),function(e){return e.amt}),loss=sumBy(list.filter(function(e){return e.type==='e'&&/loss/i.test(e.cat)}),function(e){return e.amt});
  if(!put&&!out&&!gain&&!loss)return h;
  var card='<div class="card invnote" style="margin-top:14px"><h3>Investing, '+periodLabel()+' <small>not counted as spending or income</small></h3><div class="g g4" style="gap:10px"><div class="stat"><small>Put in</small><b style="font-size:18px">'+inr(put)+'</b></div><div class="stat"><small>Taken out, at cost</small><b style="font-size:18px">'+inr(out)+'</b></div><div class="stat"><small>Net profit</small><b class="'+(gain-loss>=0?'in':'out')+'" style="font-size:18px">'+inr(gain-loss)+'</b></div><div class="stat"><small>Net put in</small><b style="font-size:18px">'+inr(put-out)+'</b></div></div><p class="sub" style="margin-top:8px"><button class="link" data-wal="'+INV_ID+'">Open the Investments wallet</button></p></div>';
  return h+card;
};

var PL_CFG=CFG.pl;
/* ---------- Purpose x account: wallets say what money is for, accounts say where it sits ---------- */
var PLACES=PL_CFG.places;            /* [{id,name,e,kind}] the real accounts, cash and the broker */
var PLMAP={};function buildPlMap(){for(var k in PLMAP)delete PLMAP[k];PLACES.forEach(function(p){PLMAP[p.id]=p});(PL_CFG.closed||[]).forEach(function(p){PLMAP[p.id]=p})}buildPlMap();
var ASSETS=['Liquid fund','Debt fund','Equity fund','Stocks','Gold'];
var NEXT={};
function plName(id){return id==='own'?'Its own account':(PLMAP[id]?PLMAP[id].name:'?')}
function plShort(id){return id==='own'?'Own account':(PLMAP[id]?(PLMAP[id].short||PLMAP[id].name):'?')}
function isPurpose(w){return w&&w.id!==INV_ID&&!!w.home}
function defPl(wid,via){var w=W(wid);if(wid===INV_ID)return 'kt';if(!w.home)return 'own';
  var c=PL_CFG.wallets[wid]||{};if(via==='Cash'&&c.cash)return c.cash;if((via==='UPI'||via==='GPay')&&c.upi)return c.upi;return w.home}
function guessAsset(e){var f=PL_CFG.wallets[e.for]||{};if(f.asset)return f.asset;return /stock|share/i.test(e.cat+' '+e.desc)?'Stocks':/gold/i.test(e.cat+' '+e.desc)?'Gold':/liquid/i.test(e.cat+' '+e.desc)?'Liquid fund':'Equity fund'}
function spl(wid,pl,d){var w=W(wid);if(!w.split)return;var k=wid===INV_ID?'kt':(w.home?pl:'own');w.split[k]=Math.round(((w.split[k]||0)+d)*100)/100}
function tagPlaces(e){
  if(e.pl!==undefined)return;
  if(e.type==='a'){e.pl=NEXT.acc||defPl(e.wal,e.via);return}
  if(e.inv==='sell'){e.pl='kt';e.topl=NEXT.acc||defPl(e.to,e.via)}
  else if(e.inv==='buy'){e.pl=NEXT.acc||defPl(e.wal,e.via);e.topl='kt'}
  else{e.pl=NEXT.acc||defPl(e.wal,e.via);if(e.type==='t')e.topl=NEXT.toacc||defPl(e.to,e.via)}
  if(e.inv&&!e.for){e.for=NEXT.for||(e.inv==='buy'?e.wal:e.to);e.asset=NEXT.asset||guessAsset(e)}
}
function initPlaces(){
  (PL_CFG.seed||[]).forEach(function(s){var e=Object.assign({labels:[],rec:false,voice:false,kind:null,note:'',via:'Bank'},s);e.id='p'+(S.entries.length+1);S.entries.push(e);
    if(e.type==='t'&&e.to===INV_ID)W(INV_ID).bal=Math.round((W(INV_ID).bal+e.amt)*100)/100;/* the source wallet's balance today already reflects it */});
  (PL_CFG.pots||[]).forEach(function(p){if(!S.wallets.some(function(w){return w.id===p.id}))S.wallets.push(Object.assign({},p))});
  S.wallets.forEach(function(w){var c=PL_CFG.wallets[w.id];
    if(c&&c.name)w.name=c.name;if(c&&c.kind)w.kind=c.kind;if(c&&c.g)w.g=c.g;if(c&&c.unset)w.unset=true;
    if(w.id===INV_ID){w.home=null;w.split={kt:w.bal};w.kind='At cost · in your broker account';return}
    w.home=c&&c.home||null;
    if(!w.home){w.split={own:w.bal};return}
    var sp={},rest=w.bal;Object.keys(c.split||{}).forEach(function(k){sp[k]=c.split[k];rest-=c.split[k]});sp[w.home]=Math.round(((sp[w.home]||0)+rest)*100)/100;w.split=sp});
  var keep=NEXT;NEXT={};S.entries.forEach(tagPlaces);NEXT=keep;
}
initPlaces();
var _freshP=fresh;fresh=function(){_freshP();initPlaces()};

/* balances */
var _applyP=applyBal;applyBal=function(e,dir){
  if(e.type==='a'){tagPlaces(e);var d=dir*e.sg*e.amt;W(e.wal).bal=Math.round((W(e.wal).bal+d)*100)/100;spl(e.wal,e.pl,d);return}
  tagPlaces(e);_applyP(e,dir);
  if(e.type==='i')spl(e.wal,e.pl,dir*e.amt);else if(e.type==='e')spl(e.wal,e.pl,-dir*e.amt);else{spl(e.wal,e.pl,-dir*e.amt);spl(e.to,e.topl,dir*e.amt)}
};
var _netP=netFor;netFor=function(e,wid){if(e.type==='a')return e.wal===wid?e.sg*e.amt:0;return _netP(e,wid)};
var _totP=totals;totals=function(list,wid){return _totP(list.filter(function(e){return e.type!=='a'&&!e.internal&&!e.debt}),wid)};
if(typeof flowMatch==='function'){var _fmP=flowMatch;flowMatch=function(e,f,wid){if((e.type==='a'||e.internal||e.debt)&&f!=='all')return false;return _fmP(e,f,wid)}}

function ktBal(){return W(INV_ID).bal}
function placeBal(pid){var t=0;S.wallets.forEach(function(w){if(w.split&&w.split[pid])t+=w.split[pid]});return Math.round(t*100)/100}
function placeParts(pid){return S.wallets.filter(function(w){return w.split&&Math.abs(w.split[pid]||0)>=0.005&&w.id!==INV_ID}).map(function(w){return [w,w.split[pid]]})}
function investedFor(){var m={};S.entries.forEach(function(e){var k=e.for||'?';
  if(e.inv==='buy')m[k]=(m[k]||0)+e.amt;else if(e.inv==='sell')m[k]=(m[k]||0)-e.amt;else if(e.type==='a'&&e.wal===INV_ID)m[k]=(m[k]||0)+e.sg*e.amt});
  var tagged=0;Object.keys(m).forEach(function(k){m[k]=Math.round(m[k]*100)/100;if(k!=='?')tagged+=m[k]});var rest=Math.round((ktBal()-tagged)*100)/100;m['?']=rest;return m}
function investedByAsset(forWid){var m={};S.entries.forEach(function(e){if(forWid&&e.for!==forWid)return;var k=e.asset||'Equity fund';
  if(e.inv==='buy')m[k]=(m[k]||0)+e.amt;else if(e.inv==='sell')m[k]=(m[k]||0)-e.amt;else if(e.type==='a'&&e.wal===INV_ID)m[k]=(m[k]||0)+e.sg*e.amt});return m}

(function(){var st=document.createElement('style');st.textContent=
'.plc{display:flex;flex-wrap:wrap;gap:4px;margin-top:8px}.plc span{font-size:11.5px;font-weight:600;background:var(--paper);border:1px solid #D5DCEC;border-radius:999px;padding:2px 8px;color:var(--ink);white-space:nowrap}.plc span.iv{background:#D9F2EE;border-color:#9ED9CF;color:#0F5F57}.plc span.tot{background:var(--ink);color:#fff;border-color:var(--ink)}'+
'.acct{background:#fff;border:2px solid var(--ink);border-radius:14px;padding:16px;display:flex;flex-direction:column;gap:6px}.acct .atop{display:flex;justify-content:space-between;align-items:flex-start;gap:10px}.acct .atop small{display:block;color:var(--grey);font-size:12.5px;font-weight:600}.acct .atop b{font-size:15px}.acct .big{font-size:28px;font-weight:800;letter-spacing:-.03em}'+
'.acct .part{display:flex;justify-content:space-between;gap:8px;font-size:14px;padding:5px 0;border-top:1px dashed #DDE3F0}.acct .part i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:6px;vertical-align:-1px}.acct .part b{white-space:nowrap}.acct .part em{font-style:normal;color:var(--grey);font-size:12px;margin-left:4px}.acct .btn{align-self:flex-start;margin-top:6px}'+
'.accts{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:12px}.wvseg{margin-right:8px}.plt{display:inline-block;font-size:11px;font-weight:700;color:#3B4B78;background:#EEF2FB;border-radius:6px;padding:0 6px;margin-left:4px}'+
'.row.intl{opacity:.62}.row.intl .am{color:var(--grey)}.am.adj{color:#8A5A00}.tag.adj{background:#FFF1D6;color:#7A4E00;border-color:#F2CF8A}.tag.intl{background:#EEF2FB;color:#3B4B78;border-color:#C9D3EC}'+
'.rgap{border:2px dashed #B9C5E4;border-radius:12px;padding:12px;margin:6px 0 14px;font-size:14px}.rgap .ln{display:flex;justify-content:space-between;padding:3px 0}.rgap .ln.g{border-top:1.5px solid var(--ink);margin-top:6px;padding-top:8px;font-weight:800;font-size:16px}.rgap.ok{border-color:#17894C;background:#EAF7EF}'+
'.sits .part{display:flex;justify-content:space-between;padding:6px 0;border-top:1px dashed #DDE3F0;font-size:14px}.sits .part.t{border-top:1.5px solid var(--ink);font-weight:800}'+
'@container app (max-width:760px){.hrow .wvseg{order:3;width:100%;margin:8px 0 0}.accts{grid-template-columns:1fr}}';document.head.appendChild(st)})();

/* wallets: two views */
var _walsP=V.wallets;V.wallets=function(){if(!S.wview)S.wview='purpose';
  var seg='<div class="seg wvseg" role="group" aria-label="View wallets"><button data-wview="purpose" aria-pressed="'+(S.wview==='purpose')+'">By purpose</button><button data-wview="acct" aria-pressed="'+(S.wview==='acct')+'">By account</button></div>';
  if(S.wview==='acct')return accountsView(seg);
  var inv=investedFor(),h=_walsP();
  h=h.replace('<button class="btn plain" data-newwal>',seg+'<button class="btn plain" data-newwal>');
  return h.replace(/(<button class="wal"[^>]*data-wal="(w\d+|n\d+)"[^>]*>)([\s\S]*?)(<\/button>)/g,function(m0,open,id,body,close){var w=W(id);var chips='';
    if(id===INV_ID){chips=Object.keys(inv).filter(function(k){return Math.abs(inv[k])>=1}).map(function(k){return '<span class="iv">'+(k==='?'?'Not tagged':esc(W(k).name))+' '+inr(inv[k])+'</span>'}).join('')}
    else if(isPurpose(w)){var ks=Object.keys(w.split).filter(function(k){return Math.abs(w.split[k])>=1}).sort(function(a,b){return (b===w.home)-(a===w.home)});chips=ks.map(function(k){return '<span>'+esc(plShort(k))+' '+inr(w.split[k])+'</span>'}).join('');
      if(inv[id]&&Math.abs(inv[id])>=1){var a=investedByAsset(id),an=Object.keys(a).filter(function(k){return Math.abs(a[k])>=1});chips+='<span class="iv">'+(an.length===1?esc(an[0]):'Invested')+' '+inr(inv[id])+'</span><span class="tot">Total '+inr(w.bal+inv[id])+'</span>'}}
    return open+body+(chips?'<span class="plc">'+chips+'</span>':'')+close});
};
function accountsView(seg){var inv=investedFor();
  var cards=PLACES.map(function(p){var bal=p.id==='kt'?ktBal():placeBal(p.id);
    var parts=p.id==='kt'?Object.keys(inv).filter(function(k){return Math.abs(inv[k])>=1}).map(function(k){var w=k==='?'?{name:'Not tagged yet',c:'#9AA6C4'}:W(k),a=k==='?'?{}:investedByAsset(k),an=Object.keys(a).filter(function(x){return Math.abs(a[x])>=1});return '<div class="part"><span><i style="background:'+w.c+'"></i>'+esc(w.name)+(an.length?'<em>'+esc(an.join(', '))+'</em>':'')+'</span><b>'+inr(inv[k])+'</b></div>'}).join('')
      :(S.afv&&S.afv[p.id]==='fund'&&fundLines(p).length?fundParts(p,bal):placeParts(p.id).map(function(x){return '<div class="part"><span><i style="background:'+x[0].c+'"></i>'+esc(x[0].name)+'</span><b class="'+(x[1]<0?'out':'')+'">'+inr(x[1])+'</b></div>'}).join(''));
    return '<div class="acct"><div class="atop"><div><b>'+p.e+' '+esc(p.name)+'</b><small>'+esc(p.kind)+'</small></div><button class="link" data-editacct="'+p.id+'" aria-label="Edit '+esc(p.name)+'">Edit</button></div><div class="big '+(bal<0?'out':'')+'">'+inr(bal,true)+'</div>'+afvToggle(p)+(parts||'<p class="sub">Nothing here yet.</p>')+'<button class="btn plain" data-recon="'+p.id+'">Check against '+(p.id==='ca'?'what you count':p.akind==='broker'?'holdings':'statement')+'</button></div>'}).join('');
  var own=S.wallets.filter(function(w){return !w.home&&w.id!==INV_ID});
  return '<div class="hrow"><div><h1 class="h pt">Wallets</h1><p class="sub">'+PLACES.length+' accounts · each should match its statement to the paisa</p></div>'+seg+'<button class="btn plain" data-newacct>＋ New account</button></div>'+
  (PLACES.length?'':'<div class="card empty" style="margin-bottom:14px"><b>Add your accounts</b>Your bank accounts, cash and broker. Then tell each pot which account its money sits in, and every account can be checked against its statement.<div style="margin-top:12px"><button class="btn" data-newacct>＋ New account</button></div></div>')+
  '<div class="note" style="margin-bottom:14px"><small>How to read this</small>'+(PL_CFG.note?esc(PL_CFG.note)+' ':'')+'Each card is a real account. The lines inside are the wallets whose money sits there, and together they should equal what your bank shows. Moving money between accounts for the same wallet is an internal move, not spending.</div>'+
  '<div class="accts">'+cards+'</div>'+
  (own.length?'<section class="wgrp" style="margin-top:22px"><h2>Loans, money lent and businesses<span>each is its own account</span></h2><div class="wals">'+own.map(function(w){return '<button class="wal" style="border-left-color:'+w.c+'" data-wal="'+w.id+'"><small><span>'+w.e+' '+esc(w.name)+'</span><span>'+esc(w.kind)+'</span></small><b class="'+(w.bal<0?'out':'')+'">'+inr(w.bal)+'</b></button>'}).join('')+'</div></section>':'');
}

/* reconcile one account against its statement */
var RC=null;
function rcLocalParts(pid){var o={};placeParts(pid).forEach(function(x){o[x[0].id]=x[1]});return o}
function reconSheet(pid,err,keep){var p=PLMAP[pid],kt=pid==='kt',inv=kt||p.akind==='broker';olCss();
  if(!keep||!RC||RC.pid!==pid)RC={pid:pid,date:TODAY,app:kt?ktBal():placeBal(pid),parts:kt?{}:rcLocalParts(pid),split:false,stmt:'',targets:{},extra:[]};
  var app=RC.app,have=Object.keys(RC.parts).filter(function(k){return Math.abs(RC.parts[k])>=0.005&&W(k)});
  var opts=kt?S.wallets.filter(isPurpose):have.map(function(k){return W(k)});if(!opts.length)opts=S.wallets.filter(isPurpose);
  var def=kt?(Object.keys(investedFor()).filter(function(k){return k!=='?'})[0]||opts[0].id):opts.slice().sort(function(a,b){return Math.abs(RC.parts[b.id]||0)-Math.abs(RC.parts[a.id]||0)})[0].id;
  var fresh=!kt&&!placeParts(pid).length&&!have.length;if(fresh)def='';
  var past=RC.date!==TODAY,shows='MBL PFin shows'+(past?' on '+fmtD(RC.date):'');
  var body;
  if(RC.split){var rows=have.concat(RC.extra.filter(function(k){return have.indexOf(k)<0})),others=olPots().filter(function(w){return rows.indexOf(w.id)<0});
    body='<div class="field rcsplit"><span>What each pot should hold here</span><div class="olrows" id="rcRows">'+rows.map(function(k){var w=W(k),cur=RC.parts[k]||0,t=k in RC.targets?RC.targets[k]:(cur?String(cur):'');
        return '<div class="olrow" data-rcrow="'+k+'"><b>'+w.e+' '+esc(w.name)+'</b><input class="inp rct" inputmode="decimal" placeholder="0" value="'+esc(t)+'" aria-label="'+esc(w.name)+' should hold"><small>The app has '+inr(cur,true)+'</small></div>'}).join('')+'</div>'+
      (others.length?'<select class="inp" id="rcAddPot" aria-label="Add a pot"><option value="">＋ Add a pot that should have money here</option>'+others.map(function(w){return potOpt(w,'')}).join('')+'</select>':'')+homelessNote()+
      '<div id="rcSplitSum" style="margin-top:8px"></div></div>'+
      '<p class="sub">One <b>Balance adjustment</b> for each pot that changes. It changes balances only, isn’t income or spending, and doesn’t show in Insights.</p>'+
      '<button type="button" class="link" data-rcsplit="0" style="margin-top:6px">Put the whole difference in one pot instead</button>'}
  else body='<label class="field"><span>'+(inv?'Whose investments is the difference':'Put the difference in')+'</span><select class="inp" id="rcWal">'+(fresh?'<option value="" selected>Pick a pot</option>':'')+opts.map(function(w){return '<option value="'+w.id+'" '+(w.id===def?'selected':'')+'>'+w.e+' '+esc(w.name)+'</option>'}).join('')+'</select></label>'+
    '<p class="sub">This adds one <b>Balance adjustment</b> entry. It changes the balance only. It isn’t counted as income or spending, and it doesn’t show in Insights.</p>'+
    (!kt&&olPots().length>1?'<button type="button" class="link" data-rcsplit="1" style="margin-top:6px">Split the difference across pots instead</button>':'');
  openSheet('<div class="sh"><h2 id="shTitle">Check '+esc(p.name)+'</h2><button class="x" data-close aria-label="Close">✕</button></div><div class="sb">'+
  '<p class="sub" style="margin-bottom:12px">'+(pid==='ca'||p.akind==='cash'?'Count the cash and type what you have.':inv?'Open your broker’s holdings report and type the total cost (what you put in), not today’s value.':'Open your bank app and type the closing balance.')+'</p>'+
  '<div class="two"><label class="field"><span>'+(pid==='ca'||p.akind==='cash'?'Cash you counted':inv?'Holdings at cost':'Statement balance')+'</span><div class="amt-in'+(err?' bad':'')+'"><span>₹</span><input id="rcIn" inputmode="decimal" placeholder="0" data-rcin="'+pid+'" data-app="'+app+'" value="'+esc(RC.stmt)+'" data-autofocus></div>'+(err?'<span class="err">'+err+'</span>':'')+'</label>'+
  (kt?'':'<label class="field"><span>As on</span><input class="inp" type="date" id="rcDate" data-rcdate="'+pid+'" value="'+RC.date+'" max="'+TODAY+'"></label>')+'</div>'+
  '<div class="rgap" id="rcGap"><div class="ln"><span>'+shows+'</span><b>'+inr(app,true)+'</b></div><div class="ln"><span>Statement</span><b>—</b></div></div>'+
  body+
  (fresh?'<div class="rgap" style="margin-top:12px"><p class="sub" style="margin:0 0 8px">Nothing is recorded in this account yet. If this money was already there when you started tracking, set it as the account’s <b>opening balance</b> instead.</p><button type="button" class="btn plain" data-openbal="'+pid+'">Set as opening balance</button></div>':'')+
  '</div><div class="sf"><button class="btn plain" data-close>Cancel</button>'+(RC.split?'<button class="btn" data-rsplit="'+pid+'">Save pot amounts</button>':'<button class="btn" data-radj="'+pid+'">Add balance adjustment</button>')+'</div>');
  var i=$('#rcIn');if(i&&RC.stmt)i.dispatchEvent(new Event('input',{bubbles:true}));rcSplitSum();
  if(err){var se=document.querySelector('#layer .sb span.err'),box=i&&i.closest('.amt-in');if(se)se.textContent=err;if(box)box.classList.add('bad')}}
function rcKeep(){var i=$('#rcIn');if(i&&RC)RC.stmt=i.value;document.querySelectorAll('[data-rcrow]').forEach(function(r){RC.targets[r.dataset.rcrow]=r.querySelector('.rct').value})}
function rcSplitSum(){var box=$('#rcSplitSum');if(!box)return;var t=0;document.querySelectorAll('#rcRows .rct').forEach(function(i){var v=olNum(i.value);if(v!==null&&isFinite(v))t+=v});
  var st=olNum(($('#rcIn')||{}).value),h='<div class="olsum"><span>Pots add up to</span><b>'+inr(Math.round(t*100)/100,true)+'</b></div>';
  if(st!==null&&isFinite(st)){var g=Math.round((st-t)*100)/100,ok=Math.abs(g)<0.005;h+='<div class="olsum"><span>'+(ok?'Matches the statement':'Statement '+inr(st,true)+', left to place')+'</span><b class="'+(ok?'ok':'bad')+'">'+(ok?'✓':inr(g,true))+'</b></div>'}
  box.innerHTML=h}
document.addEventListener('input',function(ev){if(ev.target.closest('#rcRows')||ev.target.id==='rcIn')rcSplitSum()});
document.addEventListener('change',function(ev){var t=ev.target;
  if(t.id==='rcDate'&&RC){rcKeep();var pid=RC.pid,d=t.value&&t.value<=TODAY?t.value:TODAY;RC.date=d;
    if(d===TODAY){RC.app=placeBal(pid);RC.parts=rcLocalParts(pid);reconSheet(pid,null,true);return}
    t.disabled=true;Promise.resolve(API.balancesAsOf(pid,d)).then(function(r){if(!RC||RC.pid!==pid||RC.date!==d)return;RC.app=Math.round(r.total*100)/100;RC.parts=r.parts;reconSheet(pid,null,true)},function(err){t.disabled=false;toast(errMsg(err))});return}
  if(t.id==='rcAddPot'&&RC&&t.value){rcKeep();RC.extra.push(t.value);reconSheet(RC.pid,null,true)}});
document.addEventListener('click',function(ev){var b;
  if((b=ev.target.closest('[data-rcsplit]'))&&RC){rcKeep();RC.split=b.dataset.rcsplit==='1';reconSheet(RC.pid,null,true);return}
  if((b=ev.target.closest('[data-rsplit]'))){var pid=b.dataset.rsplit;rcKeep();var v=olNum(RC.stmt);
    if(v===null||!isFinite(v)){reconSheet(pid,'Type the balance from your statement first.',true);return}
    var pots=[],bad=null;document.querySelectorAll('[data-rcrow]').forEach(function(r){var t=olNum(r.querySelector('.rct').value);if(t===null)t=0;if(!isFinite(t))bad='Type each pot’s amount as a number.';pots.push({wid:r.dataset.rcrow,target:Math.round(t*100)/100})});
    if(bad){reconSheet(pid,bad,true);return}
    var sum=Math.round(pots.reduce(function(a,x){return a+x.target},0)*100)/100;
    if(Math.abs(sum-v)>=0.005){reconSheet(pid,'The pots add up to '+inr(sum,true)+', but the statement says '+inr(v,true)+'.',true);return}
    busy(b,true);var nm=PLMAP[pid].name;Promise.resolve(API.splitCheck(pid,RC.date,v,pots)).then(function(n){closeSheet();toast(n?nm+' now matches: '+n+' pot'+(n>1?'s':'')+' adjusted':nm+' already matches. Nothing to adjust.');API.reload()},function(err){busy(b,false);toast(errMsg(err))});return}
});
document.addEventListener('input',function(ev){if(!ev.target.matches('[data-rcin]'))return;var app=parseFloat(ev.target.dataset.app),v=parseFloat((ev.target.value||'').replace(/[,₹\s]/g,'')),box=$('#rcGap');if(!box)return;
  if(isNaN(v)){box.className='rgap';box.innerHTML='<div class="ln"><span>MBL PFin shows</span><b>'+inr(app,true)+'</b></div><div class="ln"><span>Statement</span><b>—</b></div>';return}
  var g=Math.round((v-app)*100)/100;box.className='rgap'+(g===0?' ok':'');
  box.innerHTML='<div class="ln"><span>Statement</span><b>'+inr(v,true)+'</b></div><div class="ln"><span>MBL PFin shows</span><b>'+inr(app,true)+'</b></div><div class="ln g"><span>'+(g===0?'They match':'Difference (statement minus app)')+'</span><b class="'+(g>0?'in':g<0?'out':'')+'">'+(g>0?'+':'')+inr(g,true)+'</b></div>'+(g!==0?'<p class="sub" style="margin-top:6px">'+(ev.target.dataset.rcin==='debt'?(g>0?'The statement shows '+inr(g,true)+' more owed than the app. The adjustment adds it.':'The statement shows '+inr(-g,true)+' less owed than the app. The adjustment takes it off.'):(g>0?'The bank has more than the app. The adjustment adds '+inr(g,true)+'.':'The app has more than the bank. The adjustment takes away '+inr(-g,true)+'.'))+'</p>':'')});

/* rows, detail */
var _rowP=rowHtml;rowHtml=function(e,ctx){
  if(e.type==='a'){var w=W(e.wal);return '<button class="row" data-entry="'+e.id+'"><span class="ic">⚖️</span><span class="w"><b>'+esc(e.desc)+'</b><small>'+(ctx?'':esc(w.name)+' · ')+esc(plName(e.pl))+' <span class="tag adj">Adjustment</span></small>'+(e.note?'<span class="nt">“'+esc(e.note)+'”</span>':'')+'</span><span class="am adj">'+(e.sg>0?'+':'−')+num(e.amt)+'<small>Not income or spending</small></span></button>'}
  if(e.internal){var w2=W(e.wal);return '<button class="row intl" data-entry="'+e.id+'"><span class="ic">↹</span><span class="w"><b>'+esc(e.desc)+'</b><small>'+(ctx?'':esc(w2.name)+' · ')+esc(plShort(e.pl))+' → '+esc(plShort(e.topl))+' <span class="tag intl">Internal move</span></small>'+(e.note?'<span class="nt">“'+esc(e.note)+'”</span>':'')+'</span><span class="am">'+num(e.amt)+'<small>Same wallet</small></span></button>'}
  var h=_rowP(e,ctx),w3=W(e.wal);
  if(e.inv){var f=e.for&&W(e.for);return h.replace('</small>',(f&&f.name!=='?'?' <span class="plt">Belongs to '+esc(f.name)+(e.asset?' · '+esc(e.asset):'')+'</span>':'')+'</small>')}
  if(isPurpose(w3)&&e.type!=='t'&&e.pl)return h.replace('</small>',' <span class="plt">'+esc(plShort(e.pl))+'</span></small>');
  if(e.type==='t'&&(e.pl||e.topl))return h.replace('</small>',' <span class="plt">'+esc(plShort(e.pl))+' → '+esc(plShort(e.topl))+'</span></small>');
  return h};
var _detP=detailBase;detailBase=function(id,confirm){var e=S.entries.filter(function(x){return x.id===id})[0];
  if(e&&(e.type==='a'||e.internal)){var w=W(e.wal),p=dparts(e.date);
    openSheet('<div class="sh"><h2 id="shTitle" style="font-family:var(--hand);font-weight:700;font-size:22px">'+esc(e.desc)+'</h2><button class="x" data-close aria-label="Close">✕</button></div><div class="sb">'+
    '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px"><span class="bigamt '+(e.type==='a'?'':'tr')+'">'+(e.type==='a'?(e.sg>0?'+':'−'):'')+inr(e.amt,true)+'</span><span class="tag '+(e.type==='a'?'adj':'intl')+'" style="font-size:13px;padding:3px 10px">'+(e.type==='a'?'Balance adjustment':'Internal move')+'</span></div>'+
    '<dl class="dl"><dt>Date</dt><dd>'+DOW[new Date(p.y,p.m,p.d).getDay()]+', '+p.d+' '+MONL[p.m]+' '+p.y+'</dd><dt>Wallet</dt><dd>'+w.e+' '+esc(w.name)+'</dd>'+
    (e.internal?'<dt>From account</dt><dd>'+esc(plName(e.pl))+'</dd><dt>To account</dt><dd>'+esc(plName(e.topl))+'</dd>':'<dt>Account</dt><dd>'+esc(plName(e.pl))+'</dd>')+(e.note?'<dt>Note</dt><dd style="font-family:var(--hand);font-size:17px">“'+esc(e.note)+'”</dd>':'')+'</dl>'+
    '<p class="sub" style="margin-top:10px">'+(e.internal?'The money stayed in '+esc(w.name)+'. Only the account changed, so it isn’t a transfer and isn’t spending.':'Brings the app in line with the statement. It changes the balance only, never income, spending or Insights.')+'</p>'+
    (confirm?'<div class="confirm"><b>Delete this entry?</b><p style="font-size:14px;margin-top:4px">'+esc(w.name)+'’s balance goes back to what it was. You can undo for a few seconds.</p></div>':'')+
    '</div><div class="sf">'+(confirm?'<button class="btn plain" data-detail="'+id+'">Keep it</button><button class="btn dangerfill" data-dodelete="'+id+'">Delete entry</button>':'<button class="btn danger" data-askdelete="'+id+'">Delete</button>')+'</div>');return}
  _detP(id,confirm);if(!e)return;var sb=document.querySelector('#layer .sb');if(!sb)return;var dl=sb.querySelector('.dl');if(!dl)return;
  var add='';if(e.inv){var f=e.for&&W(e.for);add=(f&&f.name!=='?'?'<dt>Belongs to</dt><dd>'+f.e+' '+esc(f.name)+'</dd>':'')+(e.asset?'<dt>Type</dt><dd>'+esc(e.asset)+'</dd>':'')+'<dt>'+(e.inv==='buy'?'Paid from account':'Money went into')+'</dt><dd>'+esc(plName(e.inv==='buy'?e.pl:e.topl))+'</dd>'}
  else if(e.type==='t')add='<dt>From account</dt><dd>'+esc(plName(e.pl))+'</dd><dt>To account</dt><dd>'+esc(plName(e.topl))+'</dd>';
  else if(e.pl)add='<dt>Account</dt><dd>'+esc(plName(e.pl))+'</dd>';
  dl.insertAdjacentHTML('beforeend',add)};

/* entry form: account pickers, and For / Type on investments */
function acctOptions(wid,sel,forInv){var w=W(wid);if(!w.home&&wid!==INV_ID){if(!isPot(w)||!PLACES.length)return '<option value="own">Its own account</option>';
    return '<option value="" '+(PLMAP[sel]&&!PLMAP[sel].closed?'':'selected')+'>'+esc(w.name)+' has no account yet: pick one</option>'+PLACES.filter(function(p){return p.id!=='kt'}).map(function(p){return '<option value="'+p.id+'" '+(sel===p.id?'selected':'')+'>'+p.e+' '+esc(p.name)+'</option>'}).join('')}
  return PLACES.filter(function(p){return p.id!=='kt'}).map(function(p){return '<option value="'+p.id+'" '+(sel===p.id?'selected':'')+'>'+p.e+' '+esc(p.name)+'</option>'}).join('')}
function plInject(){var L=$('#layer');if(!L||!F)return;var fw=$('#fWal');if(!fw||$('#fPl'))return;var t=F.type;
  if(F._plt!==t&&!F.editing){F.pl=null;F.topl=null}F._plt=t;var wid=fw.value,vv=(t==='v'||t==='r')?'Bank':F.via;if(!F.pl||(W(wid).home&&F.pl==='own')||(!W(wid).home&&F.pl!=='own'&&!(isPot(W(wid))&&PLMAP[F.pl])))F.pl=defPl(wid,vv);
  var lab=t==='r'?'Into account':t==='v'?'Paid from account':t==='t'?'From account':'Account';
  var html='<label class="field"><span>'+lab+'</span><select class="inp" id="fPl">'+acctOptions(wid,F.pl)+'</select></label>';
  var row=fw.closest('.two')||fw.closest('.field');
  if(t==='t'){var ft=$('#fTo');if(!F.topl||(W(ft.value).home&&F.topl==='own'))F.topl=defPl(ft.value,F.via);
    var tf=ft.closest('.field');tf.insertAdjacentHTML('afterend','<div class="two"><label class="field"><span>From account</span><select class="inp" id="fPl">'+acctOptions(wid,F.pl)+'</select></label><label class="field"><span>To account</span><select class="inp" id="fToPl">'+acctOptions(ft.value,F.topl)+'</select></label></div><p class="sub" id="fIntl" style="margin:-6px 0 12px"></p>');intlHint();return}
  if(t==='v'||t==='r'){var purp=S.wallets.filter(isPurpose);if(!F.for||!isPurpose(W(F.for)))F.for=isPurpose(W(wid))?wid:purp[0].id;if(!F.asset)F.asset=(PL_CFG.wallets[F.for]||{}).asset||'Equity fund';
    row.insertAdjacentHTML('afterend','<div class="two">'+html+'<label class="field"><span>'+(t==='r'?'Whose units are these?':'Whose money is this?')+'</span><select class="inp" id="fFor">'+purp.map(function(w){return '<option value="'+w.id+'" '+(F.for===w.id?'selected':'')+'>'+w.e+' '+esc(w.name)+'</option>'}).join('')+'</select></label></div>'+
      '<div class="field"><span>Type</span><div class="opts" id="fAssetOpts">'+ASSETS.map(function(a){return '<button type="button" class="pill" data-asset="'+a+'" aria-pressed="'+(F.asset===a)+'">'+a+'</button>'}).join('')+'</div></div>'+
      '<p class="sub" id="fForHint" style="margin:-6px 0 12px"></p>');forHint();return}
  row.insertAdjacentHTML('afterend',html);
}
function intlHint(){var h=$('#fIntl');if(!h)return;var same=$('#fWal').value===$('#fTo').value;h.textContent=same?($('#fPl').value===$('#fToPl').value?'Same wallet and same account: pick a different account to move money between.':'Same wallet, different account: this is an internal move. It won’t count as a transfer between wallets.'):''}
function forHint(){var h=$('#fForHint');if(!h)return;var f=$('#fFor').value,inv=investedFor()[f]||0;h.innerHTML=F.type==='r'?esc(W(f).name)+' has <b>'+inr(inv)+'</b> invested at cost. The money goes back to it.':'Tags the investment as '+esc(W(f).name)+' money. It counts towards that goal’s total, not your spending.'}
var _drawP=drawForm;drawForm=function(err){_drawP(err);plInject()};
document.addEventListener('change',function(ev){if(!F||!$('#layer .sheet'))return;var id=ev.target.id;
  if(id==='fWal'){var o=$('#fPl');if(o){F.pl=defPl(ev.target.value,(F.type==='v'||F.type==='r')?'Bank':F.via);o.innerHTML=acctOptions(ev.target.value,F.pl)}var ff=$('#fFor');if(ff&&isPurpose(W(ev.target.value))&&F.type==='v'){ff.value=ev.target.value;F.for=ff.value;var a0=(PL_CFG.wallets[F.for]||{}).asset;if(a0){F.asset=a0;document.querySelectorAll('[data-asset]').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.asset===a0)})}forHint()}intlHint()}
  if(id==='fTo'){var o2=$('#fToPl');if(o2){F.topl=defPl(ev.target.value,F.via);o2.innerHTML=acctOptions(ev.target.value,F.topl)}intlHint()}
  if(id==='fPl'||id==='fToPl')intlHint();
  if(id==='fFor'){F.for=ev.target.value;var a=(PL_CFG.wallets[F.for]||{}).asset;if(a&&F.type==='v'){F.asset=a;document.querySelectorAll('[data-asset]').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.asset===a)})}forHint()}});
var _readP=readForm;readForm=function(){_readP();var g=function(id){var el=$('#'+id);return el?el.value:null};F.pl=g('fPl')||F.pl;F.topl=g('fToPl')||F.topl;F.for=g('fFor')||F.for};
function noHomePick(){var t=F.type;if(t==='v'||t==='r'||F.debt||!PLACES.length)return true;var chk=[[F.wal,'pl']];if(t==='t'&&F.to!==F.wal)chk.push([F.to,'topl']);
  var todo=[];for(var i=0;i<chk.length;i++){var w=W(chk[i][0]),k=chk[i][1];if(!w||!isPot(w)||w.home)continue;
    if(!PLMAP[F[k]]||PLMAP[F[k]].closed){toast('Pick which account '+w.name+'’s money is in. It becomes the pot’s main account.');var sel=$(k==='pl'?'#fPl':'#fToPl');if(sel)sel.focus();return false}
    todo.push([w,F[k]])}
  todo.forEach(function(x){var w=x[0],pid=x[1];w.home=pid;(PL_CFG.wallets[w.id]=PL_CFG.wallets[w.id]||{}).home=pid;if(w.split){var own=w.split.own||0;delete w.split.own;w.split[pid]=Math.round(((w.split[pid]||0)+own)*100)/100}
    Promise.resolve(API.setMainAccount(w.id,pid)).then(function(){toast(PLMAP[pid].name+' is now '+w.name+'’s main account.');API.reload()},function(err){toast(errMsg(err))})});
  return true}
var _saveP=saveForm;saveForm=function(){
  readForm();if(!noHomePick())return;
  if(F.type==='t'&&F.wal===F.to){var a=parseFloat(String(F.amt).replace(/[,₹\s]/g,'')),err={};
    if(!(a>0))err.amt='Enter an amount above ₹0.';if(!F.desc||!F.desc.trim())err.desc='Add a short description so you recognise it later.';
    if(F.pl===F.topl)err.to='Pick a different wallet or account to move money to.';
    if(Object.keys(err).length){drawForm(err);return}
    var e={type:'t',internal:true,amt:a,desc:F.desc.trim(),date:F.date,wal:F.wal,to:F.wal,pl:F.pl,topl:F.topl,cat:'Internal move',kind:null,via:F.via||'Bank',note:(F.note||'').trim(),labels:[],rec:false,voice:false};
    var old=F.editing?S.entries.filter(function(x){return x.id===F.id})[0]:null,editing=F.editing;e.id=old?old.id:'n'+Date.now();
    commit(e,old,function(){place(e,old);render(true);toast('Moved '+inr(a)+' from '+plShort(e.pl)+' to '+plShort(e.topl),editing?null:function(){undoCreate(e)})});return}
  NEXT={acc:F.pl,toacc:F.topl,for:F.for,asset:F.asset};try{_saveP()}finally{NEXT={}}};
var _entP=entryForm;entryForm=function(edit,preset){if(edit&&(edit.type==='a'))return;_entP(edit,preset);if(edit){F.pl=edit.pl;F.topl=edit.topl;F.for=edit.for;F.asset=edit.asset;
  if(edit.inv)F.pl=edit.inv==='sell'?edit.topl:edit.pl;drawForm()}};
document.addEventListener('click',function(ev){var b;
  if((b=ev.target.closest('[data-wview]'))){S.wview=b.dataset.wview;render();return}
  if((b=ev.target.closest('[data-asset]'))){F.asset=b.dataset.asset;document.querySelectorAll('[data-asset]').forEach(function(x){x.setAttribute('aria-pressed',x===b)});return}
  if((b=ev.target.closest('[data-recon]'))){reconSheet(b.dataset.recon);return}
  if((b=ev.target.closest('[data-radj]'))){var pid=b.dataset.radj,inp=$('#rcIn'),v=parseFloat((inp.value||'').replace(/[,₹\s]/g,''));var asOf=RC&&RC.pid===pid?RC.date:TODAY;if(RC&&RC.pid===pid)rcKeep();if(isNaN(v)){reconSheet(pid,'Type the balance from your statement first.',true);return}
    var app=pid==='kt'?ktBal():(asOf!==TODAY?RC.app:placeBal(pid)),g=Math.round((v-app)*100)/100,wid=$('#rcWal').value;
    if(!wid){reconSheet(pid,'Pick the pot this money is for, or set it as the opening balance.',true);return}
    if(g===0){closeSheet();toast(PLMAP[pid].name+' matches the app. Nothing to adjust.');return}
    var e={type:'a',sg:g>0?1:-1,amt:Math.abs(g),desc:'Balance adjustment',cat:'Balance adjustment',date:asOf,wal:pid==='kt'?INV_ID:wid,pl:pid==='kt'?'kt':pid,for:pid==='kt'?wid:undefined,via:'Bank',kind:null,note:'Statement '+inr(v,true)+', app '+inr(app,true),labels:[],rec:false,voice:false,id:'n'+Date.now(),scope:'account',stmt:v};
    S.entries.push(e);applyBal(e,1);persist(e);closeSheet();render(true);toast(PLMAP[pid].name+' now matches: '+(g>0?'+':'−')+inr(Math.abs(g),true)+' adjustment',function(){undoCreate(e)});return}
});

/* wallet detail: where this money sits */
var _walP=V.wallet;V.wallet=function(){var h=_walP(),w=W(S.wid),inv=investedFor(),card='';
  if(S.wid===INV_ID&&!PL_CFG.lots){var ks=Object.keys(inv).filter(function(k){return Math.abs(inv[k])>=1}),as=investedByAsset(),ak=Object.keys(as).filter(function(k){return Math.abs(as[k])>=1});
    card='<div class="card sits" style="margin-bottom:14px"><h3>Whose money it is <small>set by “Whose money is this?” when you invest</small></h3><div class="g g2" style="gap:18px"><div>'+ks.map(function(k){return '<div class="part"><span>'+(k==='?'?'Not tagged yet':W(k).e+' '+esc(W(k).name))+'</span><b class="'+(inv[k]<0?'out':'')+'">'+inr(inv[k])+'</b></div>'}).join('')+'</div><div>'+ak.map(function(k){return '<div class="part"><span>'+esc(k)+'</span><b class="'+(as[k]<0?'out':'')+'">'+inr(as[k])+'</b></div>'}).join('')+'</div></div></div>'}
  else if(isPurpose(w)){var ks2=Object.keys(w.split).filter(function(k){return Math.abs(w.split[k])>=0.5}).sort(function(a,b){return (b===w.home)-(a===w.home)}),iv=inv[w.id]||0,as2=investedByAsset(w.id);
    card='<div class="card sits" style="margin-bottom:14px"><h3>Where this money sits <small>add them up and you get the wallet</small></h3>'+ks2.map(function(k){return '<div class="part"><span>'+PLMAP[k].e+' '+esc(PLMAP[k].name)+'</span><b class="'+(w.split[k]<0?'out':'')+'">'+inr(w.split[k],true)+'</b></div>'}).join('')+
      (Math.abs(iv)>=1?Object.keys(as2).filter(function(k){return Math.abs(as2[k])>=1}).map(function(k){return '<div class="part"><span>📈 '+esc(k)+', invested at cost</span><b>'+inr(as2[k],true)+'</b></div>'}).join('')+'<div class="part t"><span>Total for '+esc(w.name)+'</span><b>'+inr(w.bal+iv,true)+'</b></div><p class="sub" style="margin-top:6px">The wallet balance above is what sits in accounts. Invested money is counted here so you see the whole pot.</p>':'')+'</div>'}
  return card?h.replace('<div class="period">',card+'<div class="period">'):h};
window.__pl={placeBal:placeBal,W:function(id){return W(id)},prepay:function(){return S.wallets.filter(function(w){return /prepay/i.test(w.name)})[0].id},
 chk:function(){var bad=[];S.wallets.forEach(function(w){var s=0;Object.keys(w.split||{}).forEach(function(k){s+=w.split[k]});if(Math.abs(s-w.bal)>0.01)bad.push(w.name+' '+s+' vs '+w.bal)});
 var pl={};PLACES.forEach(function(p){pl[p.name]=p.id==='kt'?ktBal():placeBal(p.id)});var iv=investedFor(),ivn={};Object.keys(iv).forEach(function(k){ivn[k==='?'?'untagged':W(k).name]=iv[k]});return {bad:bad,places:pl,inv:ivn}}};

/* ---------- Pots, and what's owed: lending and borrowing without wallets to manage ---------- */
function isDebt(w){return w&&(w.g==='owe'||w.g==='lent')}
function isPot(w){return w&&!isDebt(w)&&w.id!==INV_ID}
(function(){for(var i=GROUPS.length-1;i>=0;i--)if(GROUPS[i][0]==='owe'||GROUPS[i][0]==='lent')GROUPS.splice(i,1);
  var gl={everyday:'Everyday',goals:'Set aside',projects:'Projects',biz:'Business'};GROUPS.forEach(function(g){if(gl[g[0]])g[1]=gl[g[0]]})})();
function initDebts(){(PL_CFG.debts||[]).forEach(function(d){if(!S.wallets.some(function(w){return w.id===d.id}))S.wallets.push(Object.assign({split:{own:d.bal||0},home:null},d))});
  S.entries.forEach(function(e){if(e.type!=='t'||e.debt||e.inv)return;var a=W(e.wal),b=W(e.to);
    if(b&&b.g==='lent'&&isPot(a))e.debt='lend';else if(a&&a.g==='lent'&&isPot(b))e.debt='back';else if(a&&a.g==='owe'&&isPot(b))e.debt='borrow';else if(b&&b.g==='owe'&&isPot(a))e.debt='repay'})}
initDebts();var _freshD=fresh;fresh=function(){_freshD();initDebts()};
function owedAmt(w){return w.bal}
function sideOf(w){if(w.unset)return 'by';return w.bal>=0.995?'to':(w.bal<=-0.995?'by':'settled')}
function netLine(w){var s=sideOf(w);return w.unset?'amount not set':s==='to'?'owes you '+inr(w.bal):s==='by'?'you owe '+inr(-w.bal):'settled'}
var DK={lend:['Lend','Lent to','Lent'],back:['Got back','Got back from','Got back'],borrow:['Borrow','Borrowed from','Borrowed'],repay:['Repay','Repaid','Repaid']};
function debtOf(e){return e.debt==='lend'||e.debt==='repay'?W(e.to):W(e.wal)}
function potOf(e){return e.debt==='lend'||e.debt==='repay'?W(e.wal):W(e.to)}

(function(){var st=document.createElement('style');st.textContent=
'.typeseg{grid-template-columns:repeat('+(CFG.invest?6:4)+',1fr)!important}.typeseg button[aria-pressed=true][data-t=d]{background:#F3E8FF}@container app (max-width:760px){.typeseg{grid-template-columns:repeat('+(CFG.invest?3:4)+',1fr)!important}.typeseg button{padding-left:2px!important;padding-right:2px!important}}'+
'.owed{display:flex;flex-direction:column;gap:0;background:#fff;border:2px solid var(--ink);border-radius:14px;overflow:hidden}.owed .orow{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:12px 16px;border-top:1px dashed #DDE3F0;text-align:left;background:none;border-left:0;border-right:0;border-bottom:0;font:inherit;color:inherit;cursor:pointer;width:100%}.owed .orow:first-child{border-top:0}.owed .orow:hover{background:#F6F8FD}'+
'.owed .orow small{display:block;color:var(--grey);font-size:12.5px;font-weight:600}.owed .orow b{font-size:17px;white-space:nowrap}.owed .orow .unset{font-size:13px;color:#8A5A00;font-weight:700}.ogrid{display:grid;grid-template-columns:1fr 1fr;gap:16px}.ogrid h2{font-size:18px;margin:0 0 8px;display:flex;justify-content:space-between}.ogrid h2 span{font-weight:700}'+
'.owed.settled .orow{opacity:.7}.orow .stl{font-size:13px;font-weight:700;color:#17894C;background:#E7F6EC;border-radius:999px;padding:2px 10px}.ostl{margin-top:8px;font-size:13.5px;color:var(--grey)}.ostl summary{cursor:pointer;font-weight:600}.tag.debt{background:#F3E8FF;color:#5B21B6;border-color:#D8C2F5}.dkseg{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-bottom:12px}'+
'@container app (max-width:760px){.ogrid{grid-template-columns:1fr}.dkseg{grid-template-columns:repeat(2,1fr)}}';document.head.appendChild(st)})();

/* wallets: Pots / Accounts / Owed */
var _walsQ=V.wallets;V.wallets=function(){if(!S.wview)S.wview='purpose';
  var seg='<div class="seg wvseg" role="group" aria-label="View wallets"><button data-wview="purpose" aria-pressed="'+(S.wview==='purpose')+'">Pots</button><button data-wview="acct" aria-pressed="'+(S.wview==='acct')+'">Accounts</button><button data-wview="owed" aria-pressed="'+(S.wview==='owed')+'">Owed</button></div>';
  if(S.wview==='owed')return owedView(seg);
  var h=_walsQ().replace(/<div class="seg wvseg"[\s\S]*?<\/div>/,seg);
  if(S.wview==='acct')return h;
  var pots=S.wallets.filter(function(w){return !isDebt(w)}),inP=pots.reduce(function(a,w){return a+w.bal},0),
    to=S.wallets.filter(function(w){return isDebt(w)&&sideOf(w)==='to'}).reduce(function(a,w){return a+w.bal},0),
    by=S.wallets.filter(function(w){return isDebt(w)&&!w.unset&&sideOf(w)==='by'}).reduce(function(a,w){return a-w.bal},0),uns=S.wallets.filter(function(w){return isDebt(w)&&w.unset}).length;
  to=Math.round(to)<1?0:to;
  h=h.replace(/<p class="sub">\d+ wallets · balances as of today<\/p>/,'<p class="sub">'+pots.length+' pots · what your money is for</p>');
  return h.replace(/<div class="g g3" style="margin-bottom:22px">[\s\S]*?<\/em><\/div><\/div>/,
   '<div class="g g3" style="margin-bottom:22px"><div class="card stat"><small>In your pots</small><b>'+inr(inP)+'</b><em>Every pot, investments at cost</em></div><button class="card stat" data-wview="owed" style="text-align:left;cursor:pointer"><small>Owed to you</small><b class="in">'+inr(to)+'</b><em>Money you’ve lent ›</em></button><button class="card stat" data-wview="owed" style="text-align:left;cursor:pointer"><small>You owe</small><b class="out">'+inr(by)+'</b><em>'+(uns?uns+' loan'+(uns>1?'s':'')+' still to add from statements ›':'Loans, as the app has them ›')+'</em></button></div>')};
function owedView(seg){var D=S.wallets.filter(isDebt);
  var row=function(w){var last=S.entries.filter(function(e){return e.wal===w.id||e.to===w.id}).map(function(e){return e.date}).sort().pop(),sd=sideOf(w);
    return '<button class="orow" data-wal="'+w.id+'"><span><span style="font-weight:700">'+w.e+' '+esc(w.name)+'</span><small>'+esc(w.kind)+(last?' · last entry '+fmtD(last):'')+'</small></span>'+(w.unset?'<span class="unset">Add from statement</span>':sd==='settled'?'<span class="stl">Settled</span>':'<b class="'+(sd==='to'?'in':'out')+'">'+inr(Math.abs(w.bal))+'</b>')+'</button>'};
  function list(sd){var ws=D.filter(function(w){return sideOf(w)===sd}),tot=ws.filter(function(w){return !w.unset}).reduce(function(a,w){return a+Math.abs(w.bal)},0),nu=ws.filter(function(w){return w.unset}).length;
    return '<section><h2>'+(sd==='to'?'Owed to you':'You owe')+'<span class="'+(sd==='to'?'in':'out')+'">'+inr(tot)+(nu?' + '+nu+' to add':'')+'</span></h2>'+(ws.length?'<div class="owed">'+ws.map(row).join('')+'</div>':'<p class="sub">'+(sd==='to'?'Nobody owes you right now.':'You don’t owe anyone right now.')+'</p>')+
      '<div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap"><button class="btn plain" data-add data-adddk="'+(sd==='to'?'lend':'borrow')+'">'+(sd==='to'?'＋ Lend money':'＋ Borrow money')+'</button><button class="btn plain" data-add data-adddk="'+(sd==='to'?'back':'repay')+'">'+(sd==='to'?'Got money back':'Repay')+'</button></div></section>'}
  var done=D.filter(function(w){return sideOf(w)==='settled'});
  return '<div class="hrow"><div><h1 class="h pt">Wallets</h1><p class="sub">Who owes you, and what you owe</p></div>'+seg+'<button class="btn plain" data-add data-adddk="lend">＋ Lend or borrow</button></div>'+
  '<div class="note" style="margin-bottom:16px"><small>How this works</small>Each person or loan has one running balance. If they owe you, they’re on the left; if you owe them, on the right; at zero, settled. Lending, borrowing and repaying are one entry each and never count as spending or income. EMIs stay as spending; a loan’s amount is checked against its statement at month-end.</div>'+
  '<div class="ogrid">'+list('to')+list('by')+'</div>'+
  (done.length?'<section style="margin-top:22px"><h2 style="font-size:18px;margin:0 0 8px">Settled <span class="sub" style="font-weight:600;font-size:14px">nothing owed either way</span></h2><div class="owed settled">'+done.map(row).join('')+'</div></section>':'')}
function fmtD(d){var p=dparts(d);return p.d+' '+MONL[p.m].slice(0,3)+' '+p.y}

/* accounts view: businesses only below; debts live under Owed */
var _accV=accountsView;accountsView=function(seg){return _accV(seg).replace(/<section class="wgrp" style="margin-top:22px"><h2>Loans, money lent and businesses<span>each is its own account<\/span><\/h2><div class="wals">([\s\S]*?)<\/div><\/section>$/,function(m0,inner){
  var cards=inner.match(/<button class="wal"[\s\S]*?<\/button>/g)||[];cards=cards.filter(function(c){var id=(c.match(/data-wal="(w\d+|n\d+)"/)||[])[1];return id&&W(id).g==='biz'});var unp=S.wallets.filter(function(w){return isPot(w)&&!w.home&&w.g!=='biz'});
  return (cards.length?'<section class="wgrp" style="margin-top:22px"><h2>Businesses<span>each is its own account</span></h2><div class="wals">'+cards.join('')+'</div></section>':'')+(unp.length?'<section class="wgrp" style="margin-top:22px"><h2>Not placed in an account yet<span>open the pot and pick its main account</span></h2><div class="wals">'+unp.map(function(w){return '<button class="wal" style="border-left-color:'+w.c+'" data-wal="'+w.id+'"><small><span>'+w.e+' '+esc(w.name)+'</span><span>No account</span></small><b class="'+(w.bal<0?'out':'')+'">'+inr(w.bal)+'</b></button>'}).join('')+'</div></section>':'')})};

/* closed accounts: out of every list, kept for history, can be reopened */
var _accV2=accountsView;accountsView=function(seg){var h=_accV2(seg),cl=PL_CFG.closed||[];if(!cl.length)return h;
  return h+'<section class="wgrp" style="margin-top:22px"><h2>Closed accounts<span>kept for your history</span></h2><div class="wals">'+cl.map(function(p){return '<div class="wal" style="border-left-color:#9AA6C4;cursor:default"><small><span>'+p.e+' '+esc(p.name)+'</span><span>Closed</span></small><button class="link" data-reopenacct="'+p.id+'" style="margin-top:6px;align-self:flex-start">Reopen</button></div>'}).join('')+'</div></section>'};
function fundLines(p){return (p.openings||[]).filter(function(l){return l.holding})}
function afvToggle(p){if(p.akind!=='broker'||!fundLines(p).length)return '';olCss();var f=!!(S.afv&&S.afv[p.id]==='fund');
  return '<div class="afv" role="group" aria-label="Show this account"><button type="button" data-afv="'+p.id+':pot" aria-pressed="'+!f+'">By pot</button><button type="button" data-afv="'+p.id+':fund" aria-pressed="'+f+'">By fund</button></div>'}
function fundParts(p,bal){var g={},order=[];(p.openings||[]).forEach(function(l){var k=(l.holding||'').toLowerCase();if(!(k in g)){g[k]={name:l.holding||'No fund named',amt:0,by:[]};order.push(k)}g[k].amt+=l.amt;var w=l.wid?W(l.wid):null;g[k].by.push((w&&w.name?w.name:'?')+' '+inr(l.amt))});
  var sum=0,h=order.map(function(k){var x=g[k];sum+=x.amt;return '<div class="part"><span><i style="background:var(--ink)"></i>'+esc(x.name)+'<em>'+esc(x.by.join(' · '))+'</em></span><b>'+inr(Math.round(x.amt*100)/100)+'</b></div>'}).join('');
  var rest=Math.round((bal-sum)*100)/100;if(Math.abs(rest)>=1)h+='<div class="part"><span><i style="background:#9AA6C4"></i>Added or taken out since the opening<em>not split by fund</em></span><b class="'+(rest<0?'out':'')+'">'+inr(rest)+'</b></div>';return h}

/* wallet page for a loan or a person: what's owed, and a statement check */
var _walQ=V.wallet;V.wallet=function(){var w=W(S.wid),h=_walQ();if(!isDebt(w))return h;var sd=sideOf(w);
  var card='<div class="card" style="margin-bottom:14px;border-left:6px solid #7C3AED"><h3>'+(w.unset?'Amount not set yet':sd==='to'?esc(w.name)+' owes you':sd==='by'?'You owe '+esc(w.name):'You and '+esc(w.name)+' are settled')+'</h3><div style="font-size:34px;font-weight:800;letter-spacing:-.03em" class="'+(sd==='to'?'in':sd==='by'?'out':'')+'">'+(w.unset?'—':inr(Math.abs(w.bal),true))+'</div>'+
   '<p class="sub" style="margin:4px 0 10px">One running balance. Lending or repaying moves it towards “owes you”; borrowing or getting money back moves it towards “you owe”. It switches sides by itself.</p>'+
   '<div style="display:flex;gap:8px;flex-wrap:wrap">'+['lend','back','borrow','repay'].map(function(k){var pri=(sd==='to'&&k==='back')||(sd==='by'&&k==='repay');return '<button class="btn'+(pri?'':' plain')+'" data-add data-adddk="'+k+'" data-adddebt="'+w.id+'">'+DK[k][0]+'</button>'}).join('')+
   (sd==='by'||w.unset?'<button class="btn plain" data-recond="'+w.id+'">Check against statement</button>':'')+'</div></div>';
  return h.replace('‹ All wallets','‹ Wallets').replace('<div class="period">',card+'<div class="period">')};
function reconDebt(wid,err){var w=W(wid),app=w.unset?0:Math.max(0,-w.bal);
  openSheet('<div class="sh"><h2 id="shTitle">Check '+esc(w.name)+'</h2><button class="x" data-close aria-label="Close">✕</button></div><div class="sb"><p class="sub" style="margin-bottom:12px">Take the outstanding amount from the loan statement.</p>'+
  '<label class="field"><span>Outstanding on the statement</span><div class="amt-in'+(err?' bad':'')+'"><span>₹</span><input id="rcIn" inputmode="decimal" placeholder="0" data-rcin="debt" data-app="'+app+'" data-autofocus></div>'+(err?'<span class="err">'+err+'</span>':'')+'</label>'+
  '<div class="rgap" id="rcGap"><div class="ln"><span>MBL PFin shows</span><b>'+inr(app,true)+'</b></div><div class="ln"><span>Statement</span><b>—</b></div></div>'+
  '<p class="sub">This adds one <b>Balance adjustment</b> on the loan. It isn’t spending or income.</p></div><div class="sf"><button class="btn plain" data-close>Cancel</button><button class="btn" data-radjd="'+wid+'">Add balance adjustment</button></div>')}

/* rows and detail for loans */
var _rowQ=rowHtml;rowHtml=function(e,ctx){if(!e.debt)return _rowQ(e,ctx);var d=debtOf(e),p=potOf(e),k=DK[e.debt];
  var sign=ctx?(ctx===p.id?((e.debt==='lend'||e.debt==='repay')?'−':'+'):''):'';
  return '<button class="row" data-entry="'+e.id+'"><span class="ic">'+(e.debt==='lend'||e.debt==='back'?'🤝':'🏦')+'</span><span class="w"><b>'+esc(e.desc)+'</b><small>'+esc(k[1])+' '+esc(d.name)+' · '+(e.debt==='lend'||e.debt==='repay'?'from ':'into ')+esc(p.name)+(e.pl&&e.pl!=='own'?' <span class="plt">'+esc(plShort(e.debt==='lend'||e.debt==='repay'?e.pl:e.topl))+'</span>':'')+' <span class="tag debt">'+k[2]+'</span></small>'+(e.note?'<span class="nt">“'+esc(e.note)+'”</span>':'')+'</span><span class="am tr">'+sign+num(e.amt)+'<small>Not spending</small></span></button>'};
var _detQ=detailBase;detailBase=function(id,confirm){_detQ(id,confirm);var e=S.entries.filter(function(x){return x.id===id})[0];if(!e||!e.debt)return;var sb=document.querySelector('#layer .sb');if(!sb)return;
  sb.innerHTML=sb.innerHTML.replace('>Transfer</span>','>'+DK[e.debt][2]+'</span>');var dl=sb.querySelector('.dl');if(dl)dl.insertAdjacentHTML('afterbegin','<dt>'+(e.debt==='lend'||e.debt==='back'?'Person':'Loan')+'</dt><dd>'+esc(debtOf(e).name)+'</dd>');
  if(!confirm)sb.insertAdjacentHTML('beforeend','<p class="sub" style="margin-top:10px">Moves money between '+esc(potOf(e).name)+' and what’s owed. It isn’t spending or income.</p>')};

/* entry form: a sixth type, Loan */
var _addTypesQ=addTypes;addTypes=function(){_addTypesQ();if(!CFG.invest){var tsx=document.querySelector('#layer .typeseg');if(tsx)tsx.querySelectorAll('[data-t=v],[data-t=r]').forEach(function(x){x.remove()})}var ts=document.querySelector('#layer .typeseg');if(ts&&!ts.querySelector('[data-t=d]'))ts.insertAdjacentHTML('beforeend','<button type="button" data-t="d" aria-pressed="'+(F.type==='d')+'">Loans</button>')};
function potOptions(sel){return S.wallets.filter(isPot).map(function(w){return '<option value="'+w.id+'" '+(sel===w.id?'selected':'')+'>'+w.e+' '+esc(w.name)+'</option>'}).join('')}
function drawLoan(err){err=err||{};var dk=F.dk||'lend',g=(dk==='lend'||dk==='back')?'lent':'owe';
  var ds=S.wallets.filter(isDebt);if(F.debt!=='new'&&!ds.some(function(w){return w.id===F.debt}))F.debt=ds.length?ds[0].id:'new';
  if(!F.wal||!isPot(W(F.wal)))F.wal=S.wallets.filter(isPot)[0].id;if(F._plt!=='d'&&!F.editing)F.pl=null;F._plt='d';if(!F.pl||F.pl==='own')F.pl=defPl(F.wal,'Bank');
  var out=dk==='lend'||dk==='repay',who='Who or which loan';
  openSheet('<div class="sh"><h2 id="shTitle">'+(F.editing?'Edit entry':'New entry')+'</h2><button class="x" data-close aria-label="Close">✕</button></div><div class="sb">'+
  '<div class="typeseg" role="group" aria-label="Type"><button type="button" data-t="e" aria-pressed="false">Expense</button><button type="button" data-t="i" aria-pressed="false">Income</button><button type="button" data-t="t" aria-pressed="false">Transfer</button>'+(CFG.invest?'<button type="button" data-t="v" aria-pressed="false">Invest</button><button type="button" data-t="r" aria-pressed="false">Redeem</button>':'')+'<button type="button" data-t="d" aria-pressed="true">Loans</button></div>'+
  '<div class="dkseg" role="group" aria-label="What happened">'+['lend','back','borrow','repay'].map(function(k){return '<button type="button" class="pill" data-dk="'+k+'" aria-pressed="'+(dk===k)+'">'+DK[k][0]+'</button>'}).join('')+'</div>'+
  '<label class="field"><span>Amount</span><div class="amt-in'+(err.amt?' bad':'')+'"><span>₹</span><input id="fAmt" inputmode="decimal" value="'+esc(F.amt||'')+'" placeholder="0"></div>'+(err.amt?'<span class="err">'+err.amt+'</span>':'')+'</label>'+
  '<div class="two"><label class="field"><span>'+who+'</span><select class="inp" id="fDebt">'+ds.map(function(w){return '<option value="'+w.id+'" '+(F.debt===w.id?'selected':'')+'>'+w.e+' '+esc(w.name)+' · '+netLine(w)+'</option>'}).join('')+'<option value="new" '+(F.debt==='new'?'selected':'')+'>＋ Someone new, or a new loan</option></select></label>'+
  '<label class="field" id="fNewWrap" style="'+(F.debt==='new'?'':'display:none')+'"><span>Name</span><input class="inp'+(err.newname?' bad':'')+'" id="fNew" value="'+esc(F.newname||'')+'" placeholder="'+(g==='lent'?'e.g. Ram':'e.g. HDFC personal loan')+'">'+(err.newname?'<span class="err">'+err.newname+'</span>':'')+'</label></div>'+
  '<div class="two"><label class="field"><span>'+(out?'From pot':'Into pot')+'</span><select class="inp" id="fWal">'+potOptions(F.wal)+'</select></label><label class="field"><span>'+(out?'From account':'Into account')+'</span><select class="inp" id="fPlD">'+acctOptions(F.wal,F.pl)+'</select></label></div>'+
  '<div class="two"><label class="field"><span>Date</span><input class="inp" type="date" id="fDate" value="'+F.date+'" max="'+TODAY+'"></label><label class="field"><span>Description <span style="font-weight:500;color:var(--grey)">(optional)</span></span><input class="inp" id="fDesc" value="'+esc(F.desc||'')+'" placeholder="'+esc(DK[dk][1])+' …"></label></div>'+
  '<label class="field"><span>Note <span style="font-weight:500;color:var(--grey)">(optional)</span></span><input class="inp" id="fNote" value="'+esc(F.note||'')+'" placeholder="Terms, when it’s due"></label>'+
  '<p class="sub">'+(dk==='lend'?'Leaves the pot and goes on the list of money owed to you. Not spending.':dk==='back'?'Comes back into the pot and comes off what they owe you. Not income.':dk==='borrow'?'Lands in the pot and goes on the list of what you owe. Not income.':'Leaves the pot and comes off what you owe. Not spending. Regular EMIs stay as spending under Loans and EMIs.')+'</p>'+
  '</div><div class="sf"><button class="btn plain" data-close>Cancel</button><button class="btn" id="fSave">'+(F.editing?'Save changes':'Log '+DK[dk][0].toLowerCase())+'</button></div>')}
function readLoan(){var g=function(id){var el=$('#'+id);return el?el.value:null};F.amt=g('fAmt');F.debt=g('fDebt')||F.debt;F.newname=g('fNew');F.wal=g('fWal')||F.wal;F.pl=g('fPlD')||F.pl;F.date=g('fDate')||TODAY;F.desc=g('fDesc');F.note=g('fNote')}
function saveLoan(){readLoan();var a=parseFloat(String(F.amt||'').replace(/[,₹\s]/g,'')),err={},dk=F.dk||'lend',g=(dk==='lend'||dk==='back')?'lent':'owe';
  if(!(a>0))err.amt='Enter an amount above ₹0.';if(F.debt==='new'&&!(F.newname||'').trim())err.newname='Add a name, for example Lakshman or HDFC personal loan.';
  if(Object.keys(err).length){drawLoan(err);return}
  var did=F.debt,added=null;if($('#fSave').disabled)return;if(did==='new'){var n=500+S.wallets.length;while(S.wallets.some(function(w){return w.id==='w'+n}))n++;did='w'+n;var cols=['#7C3AED','#0F766E','#B45309','#BE185D','#1D4ED8'];S.wallets.push({id:did,name:F.newname.trim(),e:/chit/i.test(F.newname)?'💎':(g==='lent'?'🤝':'🏦'),c:cols[S.wallets.length%5],g:g,kind:/chit/i.test(F.newname)?'Chit fund':'Person',bal:0,home:null,split:{own:0}});added=did}
  var d=W(did),out=dk==='lend'||dk==='repay',desc=(F.desc||'').trim()||(DK[dk][1]+' '+d.name);
  var e={type:'t',debt:dk,amt:a,desc:desc,date:F.date,wal:out?F.wal:did,to:out?did:F.wal,pl:out?F.pl:'own',topl:out?'own':F.pl,cat:'Transfer',kind:null,via:'Bank',note:(F.note||'').trim(),labels:[],rec:false,voice:false};
  var old=F.editing?S.entries.filter(function(x){return x.id===F.id})[0]:null,editing=F.editing;e.id=old?old.id:'n'+Date.now();
  commit(e,old,function(){place(e,old);render(true);
  var sd=sideOf(d);toast(DK[dk][1]+' '+d.name+': '+inr(a)+'. '+(d.unset?'Set the loan amount from its statement.':sd==='to'?d.name+' owes you '+inr(d.bal)+'.':sd==='by'?'Balance: you owe '+inr(-d.bal)+'.':'You and '+d.name+' are settled.'),editing?null:function(){undoCreate(e)})},function(){if(added)S.wallets=S.wallets.filter(function(w){return w.id!==added})});
}
var _drawQ=drawForm;drawForm=function(err){if(F&&F.type==='d'){drawLoan(err);return}_drawQ(err)};
var _readQ=readForm;readForm=function(){if(F&&F.type==='d'){readLoan();return}_readQ()};
var _saveQ=saveForm;saveForm=function(){if(F&&F.type==='d'){saveLoan();return}_saveQ()};
var _entQ=entryForm;entryForm=function(edit,preset){if(edit&&edit.debt){_entQ(edit,preset);F.type='d';F.dk=edit.debt;F.debt=debtOf(edit).id;F.wal=potOf(edit).id;F.pl=(edit.debt==='lend'||edit.debt==='repay')?edit.pl:edit.topl;drawForm();return}_entQ(edit,preset)};
document.addEventListener('change',function(ev){if(!F||F.type!=='d')return;var id=ev.target.id;
  if(id==='fDebt'){var nw=$('#fNewWrap');if(nw)nw.style.display=ev.target.value==='new'?'':'none';F.debt=ev.target.value}
  if(id==='fWal'){F.wal=ev.target.value;F.pl=defPl(F.wal,'Bank');var o=$('#fPlD');if(o)o.innerHTML=acctOptions(F.wal,F.pl)}});
document.addEventListener('click',function(ev){var b;
  if((b=ev.target.closest('[data-dk]'))&&F&&F.type==='d'){readLoan();F.dk=b.dataset.dk;drawLoan();return}
  if((b=ev.target.closest('[data-recond]'))){reconDebt(b.dataset.recond);return}
  if((b=ev.target.closest('[data-radjd]'))){var wid=b.dataset.radjd,w=W(wid),v=parseFloat(($('#rcIn').value||'').replace(/[,₹\s]/g,''));if(isNaN(v)){reconDebt(wid,'Type the outstanding amount from the statement first.');return}
    var target=-v,g=Math.round((target-w.bal)*100)/100;w.unset=false;
    if(g===0){Promise.resolve(API.markSet(w.id)).then(function(){API.reload()});closeSheet();render(true);toast(w.name+' matches the statement.');return}
    var e={type:'a',sg:g>0?1:-1,amt:Math.abs(g),desc:'Balance adjustment',cat:'Balance adjustment',date:TODAY,wal:wid,pl:'own',via:'Bank',kind:null,note:'Statement outstanding '+inr(v,true),labels:[],rec:false,voice:false,id:'n'+Date.now(),scope:'loan',stmt:v};
    S.entries.push(e);applyBal(e,1);persist(e);closeSheet();render(true);toast(w.name+' now matches the statement: '+inr(v,true)+' outstanding',function(){undoCreate(e)});return}
},true);
/* the Lend / Repay buttons open the form on the Loan type */
document.addEventListener('click',function(ev){var b=ev.target.closest('[data-adddk]');if(!b)return;setTimeout(function(){if(!F)return;F.type='d';F.dk=b.dataset.adddk;F.debt=b.dataset.adddebt||null;F.wal=null;F.pl=null;drawForm()},0)});
window.__pl.owed=function(){var o={};S.wallets.filter(isDebt).forEach(function(w){o[w.name]=owedAmt(w)});return o};

/* ---------- Close a loan or chit: whatever is left becomes one gain or cost entry ---------- */
(function(){function add(group,name,e){var g=CATS.filter(function(x){return x[0]===group})[0];if(!g){g=[group,[]];CATS.push(g)}if(!CATMAP[name]){g[1].push([name,e]);CATMAP[name]={e:e,g:group}}}
  add('Income','Chit gain','💎');add('Income','Loan forgiven','🤝');add('Loans and EMIs','Chit cost','💎');add('Loans and EMIs','Loan written off','🧾')})();
function closeSheet2(wid){var w=W(wid),left=Math.round(w.bal*100)/100,gain=left<0,chit=/chit/i.test(w.name);
  var cats=gain?['Chit gain','Loan forgiven']:['Chit cost','Loan written off'],def=gain?(chit?'Chit gain':'Loan forgiven'):(chit?'Chit cost':'Loan written off');
  openSheet('<div class="sh"><h2 id="shTitle">Close '+esc(w.name)+'</h2><button class="x" data-close aria-label="Close">✕</button></div><div class="sb">'+
  '<div class="rgap"><div class="ln"><span>'+(gain?'You received more than you paid':'You paid more than you got back')+'</span><b class="'+(gain?'in':'out')+'">'+inr(Math.abs(left),true)+'</b></div></div>'+
  '<p class="sub" style="margin-bottom:12px">'+(gain?'Closing records this as <b>income</b>: what '+esc(w.name)+' earned you.':'Closing records this as an <b>expense</b>: what '+esc(w.name)+' cost you.')+' '+esc(w.name)+' then moves to Settled. Only this one entry counts as income or spending; the instalments and payout never did.</p>'+
  '<div class="two"><label class="field"><span>Record it as</span><select class="inp" id="clCat">'+cats.map(function(c){return '<option '+(c===def?'selected':'')+'>'+c+'</option>'}).join('')+'</select></label><label class="field"><span>Date</span><input class="inp" type="date" id="clDate" value="'+TODAY+'" max="'+TODAY+'"></label></div>'+
  '<p class="sub">Only close it once it has really ended: the last instalment paid, or nothing more coming back.</p></div><div class="sf"><button class="btn plain" data-close>Cancel</button><button class="btn" data-doclose="'+wid+'">Close and record '+inr(Math.abs(left))+'</button></div>')}
var _walC=V.wallet;V.wallet=function(){var h=_walC(),w=W(S.wid);if(!isDebt(w)||w.unset||Math.abs(w.bal)<0.005)return h;
  return h.replace('<button class="btn plain" data-recond=','<button class="btn plain" data-close2="'+w.id+'">Close…</button><button class="btn plain" data-recond=').replace(/(data-adddk="repay" data-adddebt="w\d+">Repay<\/button>)(?![\s\S]*data-close2)/,'$1<button class="btn plain" data-close2="'+w.id+'">Close…</button>')};
var _rowC=rowHtml;rowHtml=function(e,ctx){var h=_rowC(e,ctx);if(e.closing)h=h.replace('</small>',' <span class="tag debt">Closed</span></small>');return h};
/* added last, so "via WhatsApp" follows every other badge */
var _rowW=rowHtml;rowHtml=function(e,ctx){var h=_rowW(e,ctx);return e.wa?h.replace('</small>','<span class="waby">via '+WA_TAG+'</span></small>'):h};
document.addEventListener('click',function(ev){var b;
  if((b=ev.target.closest('[data-close2]'))){closeSheet2(b.dataset.close2);return}
  if((b=ev.target.closest('[data-doclose]'))){var w=W(b.dataset.doclose),left=Math.round(w.bal*100)/100,cat=$('#clCat').value,d=$('#clDate').value||TODAY;
    var e={type:left<0?'i':'e',amt:Math.abs(left),desc:(left<0?'Gain on closing ':'Cost of closing ')+w.name,cat:cat,date:d,wal:w.id,pl:'own',via:'Bank',kind:left<0?null:'want',note:'Leftover when '+w.name+' was closed',labels:[],rec:false,voice:false,closing:true,id:'n'+Date.now()};
    S.entries.push(e);applyBal(e,1);persist(e);closeSheet();render(true);toast(w.name+' closed: '+(left<0?'gain ':'cost ')+inr(Math.abs(left))+' recorded',function(){undoCreate(e)});return}
});

var _walsSeg=V.wallets;V.wallets=function(){var h=_walsSeg(),d=__doc.createElement('div');d.innerHTML=h;var sg=d.querySelector('.wvseg'),hr=d.querySelector('.hrow');if(sg&&hr){sg.classList.add('wvrow');hr.after(sg)}return d.innerHTML};
/* ---------- boot, reload and teardown ---------- */
function fromPath(p){var m=p.match(/^\/tracker\/(dashboard|transactions|wallets|analytics|settings|pro)(?:\/([0-9a-f-]{36}))?/);if(!m)return null;if(m[1]==='wallets'&&m[2]){var w=S.wallets.filter(function(x){return x.uuid===m[2]})[0];return w?{v:'wallet',wid:w.id}:{v:'wallets'}}return {v:m[1]}}
window.addEventListener('popstate',onPop);function onPop(){var r=fromPath(location.pathname);if(r){API.silentUrl=true;go(r.v,r.wid?{wid:r.wid}:null);API.silentUrl=false}}
function refreshData(cfg){
  var keep={view:S.view,wid:S.wid,month:S.month,year:S.year,mode:S.mode,walletFilter:S.walletFilter,tx:S.tx,ana:S.ana,setSec:S.setSec,wsel:S.wsel,wview:S.wview,flowSel:S.flowSel};
  CFG=cfg;WALLETS0=cfg.wallets;REC0=cfg.rec;
  CATS.length=0;cfg.cats.forEach(function(g){CATS.push(g)});buildCatMap();
  PL_CFG=cfg.pl;PLACES.length=0;cfg.pl.places.forEach(function(p){PLACES.push(p)});buildPlMap();
  fresh();Object.keys(keep).forEach(function(k){if(keep[k]!==undefined)S[k]=keep[k]});
  if(S.view==='wallet'&&!S.wallets.some(function(w){return w.id===S.wid}))S.view='wallets';
  S.profile={name:cfg.profile.name||'',user:cfg.profile.user||''};
  render(true);
}
(function(){var r=fromPath(location.pathname);if(r){S.view=r.v;if(r.wid)S.wid=r.wid}})();

/* ===================== UI refinements: icons, colours, layout. No data or flow changes. ===================== */
var __refineOff=(function(){
/* MBL PFin icon set: 24px grid, 1.7 ink line, one theme-blue fill behind.
   Each entry: [label, fill shape(s), ink line(s)] */
var ICONS=(function(){
function r(x,y,w,h,k){return '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+(k==null?2:k)+'"/>'}
function c(x,y,R){return '<circle cx="'+x+'" cy="'+y+'" r="'+R+'"/>'}
function p(d){return '<path d="'+d+'"/>'}
return {
 scale:['Balance check',p('M3 13h7a3.5 3.5 0 0 1-7 0zM14 13h7a3.5 3.5 0 0 1-7 0z'),p('M12 4v16M7 20h10M5 7h14M6.5 7 3 13h7zM17.500 7 14 13h7zM3 13a3.500 3.500 0 0 0 7 0M14 13a3.500 3.500 0 0 0 7 0')],
 wallet:['Wallet',r(13,11,8,5,1.5),r(3,6,18,13,3)+p('M6 6l10-3v3')+r(14,11,7,5,1.5)+c(16.6,13.5,.4)],
 cash:['Cash',c(12,12,3),r(2.5,6.5,19,11)+c(12,12,3)+p('M5.5 9.5v5M18.5 9.5v5')],
 bank:['Bank',p('M3.5 9 12 4l8.5 5z'),p('M3.5 9 12 4l8.5 5zM6 11.5v6M10 11.5v6M14 11.5v6M18 11.5v6M3.5 20h17')],
 card:['Card',r(3,9,18,3,0),r(3,6,18,12,2.5)+p('M3 9h18M3 12h18M6.5 15h4')],
 coins:['Coins',c(9,9,5),c(9,9,5)+c(15.5,15,5)+p('M7.5 9h3M9 7.5v3')],
 pill:['Emergency',p('M5 8h14v11H5z'),r(3.5,7.5,17,12,2.5)+p('M9 7.5V5h6v2.5M12 11v5M9.5 13.5h5')],
 plane:['Travel',p('M4 13l16-7-5 13-3-5z'),p('M3.5 12.5 20 5l-6 15-3.5-6zM10.5 14 20 5')],
 build:['Construction',r(4,12,16,8,1),r(4,12,16,8,1)+p('M4 16h16M12 12v4M8 16v4M16 16v4M5 9l7-5 7 5')],
 gold:['Gold',p('M7 13h10l3 6H4z'),p('M8.5 7h7l2 5h-11zM5.5 14h13l2 5h-17z')],
 lend:['Lending',c(12,7,3.5),c(12,7,3.5)+p('M3 14h3l4 2h4a1.5 1.5 0 0 1 0 3h-4M14 18l6-3a1.6 1.6 0 0 1 1.3 2.8L15 21H3')],
 gym:['Fitness',r(5,8,3,8,1)+r(16,8,3,8,1),r(5,8,3,8,1)+r(16,8,3,8,1)+p('M8 12h8M2.5 10v4M21.5 10v4')],
 phone:['Phone',r(8.5,5,7,12,0),r(7,3,10,18,2.5)+p('M10.5 18h3')],
 briefcase:['Work',r(4,12,16,7,1),r(3,8,18,12,2.5)+p('M9 8V5h6v3M3 13h18M12 12v2')],
 salad:['Groceries',p('M5 11h14l-1.5 8h-11z'),p('M4 10h16l-2 10H6zM8 10l3-6M16 10l-3-6M10 13v4M14 13v4')],
 plate:['Eating out',c(13,12,4),c(13,12,6.5)+c(13,12,3)+p('M3 4v5a1.5 1.5 0 0 0 3 0V4M4.5 10.5V20')],
 scooter:['Delivery',r(3,7,7,6,1),r(3,7,7,6,1)+c(6,17,2.5)+c(18,17,2.5)+p('M8.5 17h7l1.5-7V6h-3M10 13h5.5')],
 cup:['Coffee',p('M5 11h12v3a6 6 0 0 1-12 0z'),p('M5 10h12v4a6 6 0 0 1-12 0zM17 12h1.5a2.5 2.5 0 0 1 0 5H17M8 3v3.5M12 3v3.5M4 21h14')],
 snack:['Travel food',p('M4 17 12 5l8 12z'),p('M3.5 18 12 5l8.5 13zM9 14h.1M13 12h.1M14 15h.1')],
 glass:['Party',p('M7 8h10a5 5 0 0 1-10 0z'),p('M6.5 4h11l-.5 4a5 5 0 0 1-10 0zM12 13v7M8 20h8')],
 drumstick:['Meat and fish',p('M4 12c3-5 9-5 13 0-4 5-10 5-13 0z'),p('M3.5 12c3.500-5.5 10-5.500 14 0-4 5.500-10.500 5.500-14 0zM17.500 12l3.500-4v8zM7.500 11h.1')],
 fuel:['Fuel',r(6,6,6,5,1),r(4,4,10,16,1.5)+r(6,6,6,5,1)+p('M3 20h12M14 9h3v8a1.5 1.5 0 0 0 3 0V9l-3-3')],
 car:['Car',p('M4 12h16v5H4z'),p('M3.5 17v-5l2-5h13l2 5v5zM3.5 12h17M7 17v2M17 17v2M7 14.5h1M16 14.5h1')],
 wrench:['Service',c(16,8,3.5),p('M20 6.500 17 9.500 14.500 7 17.500 4a5 5 0 0 0-6.500 6.500L4 17.500 6.500 20l7-7A5 5 0 0 0 20 6.500z')],
 auto:['Cabs and autos',p('M5 7h9l4 6H5z'),p('M4 17V8a2 2 0 0 1 2-2h8l6 8v3h-2M4 13h15M12 6v7M9 17h6')+c(7,17.500,2)+c(17,17.500,2)],
 parking:['Parking and tolls',r(4,4,16,16,3),r(3.5,3.500,17,17,3.500)+p('M9.500 17V7h3.500a3 3 0 0 1 0 6H9.500')],
 bulb:['Utilities',c(12,10,4),p('M9 16c0-2-3-3-3-6.500a6 6 0 0 1 12 0c0 3.500-3 4.500-3 6.500zM9.500 19h5M10.500 21.500h3')],
 home:['Home',r(9.5,13,5,7,.5),p('M3 11 12 4l9 7M5.500 9.500V20h13V9.500M9.500 20v-7h5v7')],
 bed:['Furniture',r(4,10,7,4,1),p('M3 19V6M3 15h18v4M21 15v-3a3 3 0 0 0-3-3h-7v6')+r(5,10,4,3,1)],
 wifi:['Internet',c(12,18,2.5),p('M3 9.500a13 13 0 0 1 18 0M6 13a8.500 8.500 0 0 1 12 0M9 16a4.500 4.500 0 0 1 6 0')+c(12,19,.7)],
 person:['Allowance',c(12,8,4),c(12,8,4)+p('M4.500 20a7.500 7.500 0 0 1 15 0')],
 health:['Healthcare',c(12,12,5),r(3.5,3.5,17,17,4)+p('M12 7.500v9M7.500 12h9')],
 gift:['Gifts',r(5,12,14,8,1),r(4,9,16,4,1)+p('M5.500 13v7h13v-7M12 9v11M12 9C9 9 7.500 7.500 8 6s3-1.500 4 3c1-4.500 3.500-4.500 4-3S15 9 12 9')],
 donate:['Donations',p('M12 19c-5-3.500-7-6-7-8.500a3.500 3.500 0 0 1 7-1 3.500 3.500 0 0 1 7 1c0 2.500-2 5-7 8.500z'),p('M12 17c-5-3.500-7-6-7-8.500a3.500 3.500 0 0 1 7-1 3.500 3.500 0 0 1 7 1c0 2.500-2 5-7 8.500zM5 21h14')],
 scissors:['Grooming',c(6,7,3)+c(6,17,3),c(6,7,3)+c(6,17,3)+p('M8.500 8.500 20 17M8.500 15.500 20 7')],
 shirt:['Clothes',p('M8 9h8v11H8z'),p('M8 4 3 7.500l2 4 2.500-1V20h9v-9.500l2.500 1 2-4L16 4c-1 3-7 3-8 0z')],
 pulse:['Health',p('M12 20c-6-4-9-7-9-11a4.500 4.500 0 0 1 9-1 4.500 4.500 0 0 1 9 1c0 4-3 7-9 11z'),p('M12 20c-6-4-9-7-9-11a4.500 4.500 0 0 1 9-1 4.500 4.500 0 0 1 9 1c0 4-3 7-9 11zM4 12h4l2-3 3 6 2-3h5')],
 run:['Hobbies',c(15,5,2.5),c(15,5,2)+p('M5 11l4-3 4 1-2 6 4 3v4M11 15l-3 3H4M13 9l2 4h4')],
 film:['Entertainment',r(3,9,18,4,0),r(3,9,18,11,2)+p('M3 9l17-5 1 4M8 7.500l3 1.500M13 6l3 1.500M3 13h18')],
 book:['Learning',p('M12 6c3-2 6-2 8-1v13c-2-1-5-1-8 1z'),p('M12 6c-2-2-5-2-8.500-1v13c3.500-1 6.500-1 8.500 1 2-2 5-2 8.500-1V5C17 4 14 4 12 6zM12 6v13')],
 emi:['EMI',c(16,16,5),r(3,4,14,14,2)+p('M3 9h14M7 2.500v3M13 2.500v3')+c(16,16,4.500)+p('M16 14v2l1.500 1')],
 receipt:['Interest and fees',p('M6 3h12v8H6z'),p('M5 3h14v18l-2.500-1.500L14 21l-2-1.500L10 21l-2.500-1.500L5 21zM8.500 8h7M8.500 12h7M8.500 16h4')],
 repay:['Repayment',c(14,12,6),c(14,12,6)+p('M2.500 12h10M9 8.500l3.500 3.500L9 15.500')],
 chit:['Chit fund',p('M7 5h10l4 5-9 10-9-10z'),p('M7 4h10l4 6-9 10-9-10zM3 10h18M9 10l3 10 3-10-3-6z')],
 land:['Land',p('M3 17c5-3 13-3 18 0v3H3z'),p('M3 18c5-3 13-3 18 0M12 15V6M12 9C9 9 7 7 7 4c3 0 5 2 5 5M12 11c3 0 5-2 5-5-3 0-5 2-5 5')],
 tractor:['Farm',c(7,16,4),c(7,16,4)+c(18,17,2.500)+p('M5 12V5h7l2 7h6v4M11 16h4.500M17 12V8')],
 invest:['Investments',p('M4 20v-5h4v5zM10 20v-8h4v8zM16 20V9h4v11z'),p('M3 20.500h18M4 12l6-5 4 3 6-6M15.500 4H20v4.500')],
 loss:['Loss',p('M16 20v-5h4v5z'),p('M3 20.500h18M4 6l6 6 4-3 6 7M15.500 16H20v-4.500')],
 candle:['Stocks',r(5,8,4,8,.5)+r(15,6,4,9,.5),r(5,8,4,8,.5)+r(15,6,4,9,.5)+p('M7 4v4M7 16v4M17 3v3M17 15v4')],
 piggy:['Savings',p('M5 12c0-3 3-5 7-5s7 2 7 5-3 5-7 5-7-2-7-5z'),p('M5 11c1-3 4-4.500 7-4.500 2 0 3.500.500 4.500 1.500L20 7v4l1.500 1v3l-2.500.500-1.500 2V20h-3v-2h-4v2H7.500v-3C5.500 15.500 4.500 13.500 5 11zM10 10h4M16 11.500h.1')],
 lock:['Deposit',r(5,11,14,9,2),r(5,11,14,9,2)+p('M8 11V8a4 4 0 0 1 8 0v3M12 14v3')],
 laptop:['Tools',r(5,5,14,9,1),r(5,5,14,11,1.500)+p('M2.500 19h19l-2.500-3H5z')],
 box:['Vendors',p('M12 12l8-4v9l-8 4z'),p('M4 8l8-4 8 4v9l-8 4-8-4zM4 8l8 4 8-4M12 12v9M8 6l8 4')],
 doc:['Paperwork',p('M14 3l5 5h-5z'),p('M5 3h9l5 5v13H5zM14 3v5h5M8.500 12h7M8.500 16h7')],
 refund:['Refund',c(12,13,3.500),p('M4 9h10a6 6 0 0 1 0 12H9M8 5 4 9l4 4')],
 pie:['Budget',p('M12 3a9 9 0 0 1 9 9h-9z'),c(12,12,9)+p('M12 3v9h9')],
 voice:['Voice',r(9,3,6,11,3),r(9,3,6,11,3)+p('M5 11a7 7 0 0 0 14 0M12 18v3M8.500 21h7')],
 note:['Summary',p('M14 14h6l-6 6z'),p('M4 4h16v10l-6 6H4zM14 20v-6h6M8 9h8M8 13h4')],
 repeat:['Repeats',c(12,12,3),p('M4 11V9a3 3 0 0 1 3-3h12M16 3l3 3-3 3M20 13v2a3 3 0 0 1-3 3H5M8 21l-3-3 3-3')],
 search:['Search',c(10.500,10.500,4),c(10.500,10.500,6.500)+p('M15.500 15.500 21 21')],
 download:['Download',r(4,17,16,3,1),p('M12 3v12M7 10.500l5 5 5-5M4 16v4h16v-4')],
 beach:['Trip',p('M4 11a8 8 0 0 1 16 0z'),p('M4 11a8 8 0 0 1 16 0zM12 11v9M5 21h14')],
 target:['Goal',c(12,12,3),c(12,12,9)+c(12,12,5)+c(12,12,1)],
 other:['Other',c(12,12,4),c(12,12,9)+p('M8 12h.1M12 12h.1M16 12h.1')]
};})();
var EMOJI={'⚖':'scale','🏛':'bank','💰':'wallet','👛':'wallet','💊':'pill','✈':'plane','🏦':'bank','🏗':'build','🪙':'gold','💵':'cash','🤝':'lend','🏋':'gym','📱':'phone','💼':'briefcase','🥗':'salad','🍽':'plate','🛵':'scooter','☕':'cup','🥪':'snack','🍷':'glass','🍗':'drumstick','⛽':'fuel','🚗':'car','🔧':'wrench','🛺':'auto','🅿':'parking','💡':'bulb','🏠':'home','🛏':'bed','📶':'wifi','👩':'person','🏥':'health','🎁':'gift','🛕':'donate','💈':'scissors','👕':'shirt','🩺':'pulse','🏃':'run','🎬':'film','📚':'book','📊':'emi','🧾':'receipt','💸':'repay','💎':'chit','🌾':'land','🚜':'tractor','📈':'invest','📉':'loss','💹':'candle','🐖':'piggy','🔒':'lock','💻':'laptop','📦':'box','📝':'doc','↩':'refund','🎤':'voice','✨':'note','🔁':'repeat','🔍':'search','⬇':'download','🏖':'beach','💳':'card','🎯':'target'};
function iconSvg(n){var i=ICONS[n]||ICONS.other;return '<svg class="mi" viewBox="0 0 24 24" aria-hidden="true"><g class="a">'+i[1]+'</g><g class="l">'+i[2]+'</g></svg>'}

/* ===================== v4: styling only. Every screen and flow is the prototype. ===================== */
/* one muted colour per wallet group */
var GCOL={everyday:'#3E5A8A',goals:'#3F7A66',projects:'#8A7234',invest:'#4F7C8A',biz:'#7A5C86',owe:'#9A5548',lent:'#8A5A70'};
function skin(){S.wallets.forEach(function(w){w.c=GCOL[w.g]||GCOL.everyday})}
WPAL=['#3E5A8A','#3F7A66','#9A5548','#7A5C86','#8A7234','#4F7C8A','#8A5A70','#66713F','#5B5F97','#A0673F','#47685A','#6E6A86','#87544B','#556B82'];
CATCOL.splice(0,CATCOL.length,'#3E5A8A','#B0645A','#3F7A66','#C08A2E','#7A5C86','#8A5A70','#4F7C8A','#8A7234');
var _render3=render;render=function(k){skin();_render3(k);$$('.wal').forEach(function(b){if(b.dataset.wal)b.style.setProperty('--wc',W(b.dataset.wal).c)})};
/* coming up: amounts in the same font as What changed, with a rupee mark */
var _coming=comingHtml;comingHtml=function(){return _coming().replace(/<span class="(in|out)" style="font-family:var\(--hand\)[^"]*">([+−])/g,'<span class="cu-amt $1">$2₹')};
/* everything is free: no Pro tab, plan page or plan settings */
$$('[data-go="pro"]').forEach(function(b){b.hidden=true;b.style.display='none'});
var _set3=V.settings;V.settings=function(){if(S.setSec==='plan')S.setSec='profile';return _set3().replace(/<button data-sec="plan"[^>]*>Plan<\/button>/,'').replace('categories and your plan.','and categories.')};
V.pro=function(){S.view='dashboard';return V.dashboard()};
/* dashboard: Need vs want sits under Pace, Last 6 months under What changed, and the ledger ends level with the right-hand column */
var _pace4=paceHtml;paceHtml=function(){return '<div class="pstack" data-under="Need vs want">'+_pace4()+'</div>'};
var _chg4=changesHtml;changesHtml=function(){return '<div class="pstack" data-under="Last 6 months">'+_chg4()+'</div>'};
var _dash4=V.dashboard;V.dashboard=function(){var l=ledger;ledger=function(a,b,n){return l(a,b,n===8?60:n)};try{return _dash4()}finally{ledger=l}};
function fitDash(){
  var side=$('#view .g.gside');if(!side||S.view!=='dashboard')return;
  var L=side.children[0],R=side.children[1],led=L&&L.querySelector('.led');if(!led||!R||!R.lastElementChild)return;
  var kids=[].slice.call(led.children);kids.forEach(function(k){k.style.display=''});led.style.height='';
  var two=L.offsetTop===R.offsetTop;
  /* note starts level with the top of the table, not with the "Recent entries" heading */
  R.style.paddingTop=two?(led.offsetTop-L.offsetTop)+'px':'';
  var target=R.lastElementChild.offsetTop+R.lastElementChild.offsetHeight-led.offsetTop;
  var rows=0;kids.forEach(function(k){
    if(k.classList.contains('row'))rows++;
    var over=two?k.offsetTop+k.offsetHeight>led.clientTop+target-2+(k.offsetParent===led?0:led.offsetTop):rows>8;
    if(over)k.style.display='none'});
  var shown=kids.filter(function(k){return k.style.display!=='none'});
  while(shown.length&&shown[shown.length-1].classList.contains('dh'))shown.pop().style.display='none';
  if(two)led.style.height=target+'px';
}
var dashRO=window.ResizeObserver&&new ResizeObserver(function(){requestAnimationFrame(fitDash)});
function layDash(){
  $$('#view .pstack').forEach(function(stack){
    $$('#view .g.gside .card').forEach(function(c){var h=c.querySelector('h3');if(h&&h.textContent.indexOf(stack.dataset.under)===0)stack.appendChild(c)});
    if(!stack.children.length)stack.remove()});
  var side=$('#view .g.gside');if(!side)return;
  if(dashRO){dashRO.disconnect();dashRO.observe(side.children[1]);[].forEach.call(side.children[1].children,function(c){dashRO.observe(c)})}
  requestAnimationFrame(fitDash);
}
var _render4=render;render=function(k){_render4(k);if(S.view==='dashboard')layDash()};

/* ---------- emoji → icon set ---------- */
Object.assign(EMOJI,{'🛒':'salad','🍜':'plate','🍔':'plate','⚡':'bulb','🏢':'briefcase','🛍':'shirt','💆':'scissors','👪':'person','🧍':'person'});
var ERE=new RegExp('('+Object.keys(EMOJI).join('|')+')\\uFE0F?','g');
function iconise(root){
  var w=__doc.createTreeWalker(root,NodeFilter.SHOW_TEXT),list=[],t;while((t=w.nextNode())){ERE.lastIndex=0;if(ERE.test(t.nodeValue))list.push(t)}
  list.forEach(function(t){var p=t.parentNode;if(!p)return;
    if(p.closest('option,optgroup,svg,title,textarea')){t.nodeValue=t.nodeValue.replace(ERE,'').replace(/^\s+/,'');return}
    var s=document.createElement('span');s.innerHTML=esc(t.nodeValue).replace(ERE,function(m,k){return iconSvg(EMOJI[k])});
    while(s.firstChild)p.insertBefore(s.firstChild,t);p.removeChild(t)});
}
/* money: a ₹ mark on every entry amount, and a little air after the minus sign */
function money3(root){
  var w=__doc.createTreeWalker(root,NodeFilter.SHOW_TEXT),t;
  while((t=w.nextNode())){var p=t.parentNode,v=t.nodeValue,o=v;
    if(p.matches('.row .am,.rec-row .amt'))v=v.replace(/^([+−]?)\u202F?(?=\d)/,'$1₹');
    v=v.replace(/−(?=[₹\d])/g,'−\u202F');
    if(v!==o)t.nodeValue=v}
}
var mo=new MutationObserver(function(){mo.disconnect();iconise($('#app'));money3($('#app'));watch()});
function watch(){mo.observe($('#app'),{childList:true,subtree:true,characterData:true})}

/* wallet cards: the badges are only the accounts, so they add up to the balance. Invested money goes on its own line. */
function splitInvested(){
  $$('#view .wal').forEach(function(card){
    var box=card.querySelector('.plc');if(!box||card.dataset.wal===INV_ID)return;
    var chips=[].slice.call(box.children),iv=chips.filter(function(c){return c.classList.contains('iv')});if(!iv.length)return;
    var tot=chips.filter(function(c){return /^Total/.test(c.textContent)})[0];
    var line=document.createElement('span');line.className='invline';
    line.innerHTML='<em>Also invested, held in Investments</em>'+iv.map(function(c){return '<span>'+esc(c.textContent)+'</span>'}).join('')+(tot?'<b>'+esc(tot.textContent.replace(/^Total\s*/,''))+' with investments</b>':'');
    iv.concat(tot?[tot]:[]).forEach(function(c){c.remove()});
    box.insertAdjacentElement('afterend',line)});
}
var _renderW=render;render=function(k){_renderW(k);if(S.view==='wallets')splitInvested()};
/* export: nothing is picked until you pick it */
var exPicked=false;
document.addEventListener('click',function(ev){
  if(ev.target.closest('[data-dl]')&&$('[data-exr]')&&!$('[data-exr][aria-pressed="true"]')){ev.stopPropagation();toast('Pick a date range first');return}
  if(ev.target.closest('[data-exr]')){exPicked=true;var n=$('.exrnote');if(n)n.textContent=n.dataset.full}
},true);
function tidy(){
  if(S.view==='settings'){var pills=$$('#view [data-exr]');if(pills.length&&!exPicked){
    pills.forEach(function(x){x.setAttribute('aria-pressed','false')});
    var csv=$('#view [data-dl="CSV"]');if(csv)csv.classList.add('plain');
    var n=$$('#view .card p.sub').filter(function(p){return /entries in this range/.test(p.textContent)})[0];
    if(n){n.classList.add('exrnote');n.dataset.full=n.textContent;n.textContent='Pick a date range to download · financial year runs 1 April to 31 March'}}}
  var d=$('#view .donut');if(d){var card=d.parentNode;if(!card.querySelector('.dnote')){
    var sum=$$('#view .donut ~ .legend span').reduce(function(t,x){return t+(+x.textContent.replace(/[^\d]/g,'')||0)},0);
    card.classList.add('donutcard');
    var note=document.createElement('p');note.className='dnote';note.textContent='Of ₹'+sum.toLocaleString('en-IN')+' everyday spending. One-offs are not in this circle.';card.appendChild(note)}}
}
var _renderT=render;render=function(k){_renderT(k);tidy()};

/* tooltips in our own style in place of the browser's grey ones (an emptied title shows nothing) */
var tt2=document.createElement('div');tt2.className='tt';tt2.setAttribute('role','tooltip');tt2.hidden=true;$('#app').parentNode.appendChild(tt2);
function tipOf(el){
  for(;el&&el.nodeType===1&&el.id!=='app';el=el.parentNode){
    var text=el.getAttribute('title'),st=el.namespaceURI==='http://www.w3.org/2000/svg'?el.querySelector(':scope > title'):null;
    if(!text&&st)text=st.textContent;
    if(text){el.setAttribute('data-tip',text);el.setAttribute('aria-label',text);el.setAttribute('title','');if(st)st.textContent=''}
    if(el.getAttribute('data-tip'))return el;
  }
  return null;
}
function hideTip(){tt2.hidden=true}
function showTip(el,x,y){tt2.textContent=el.getAttribute('data-tip');tt2.hidden=false;
  var w=tt2.offsetWidth,h=tt2.offsetHeight;
  tt2.style.left=Math.max(8,Math.min(x+14,innerWidth-w-10))+'px';
  tt2.style.top=Math.max(8,y+16+h>innerHeight-8?y-h-12:y+16)+'px'}
document.addEventListener('mousemove',function(ev){var el=ev.target.closest('#app')&&tipOf(ev.target);el?showTip(el,ev.clientX,ev.clientY):hideTip()});
document.addEventListener('focusin',function(ev){var el=ev.target.closest('#app')&&ev.target.matches(':focus-visible')&&tipOf(ev.target);if(el){var r=el.getBoundingClientRect();showTip(el,r.left,r.bottom)}});
['click','scroll','focusout'].forEach(function(n){document.addEventListener(n,hideTip,true)});
iconise($('#app'));money3($('#app'));watch();

return function(){mo.disconnect();if(dashRO)dashRO.disconnect();tt2.hidden=true};
})();
// a button that only changes what a page shows redraws it: stay where the reader was.
// Opening another page, wallet or settings section still starts at the top.
var _renderStay=render,shownPage='';
render=function(keep){var sc=$('#scroll'),y=sc.scrollTop,was=shownPage;_renderStay(keep);
  shownPage=[S.view,S.view==='wallet'?S.wid:'',S.view==='settings'?S.setSec:''].join('|');
  if(shownPage===was)sc.scrollTop=y};
render();
return {
  reload:refreshData,
  go:function(v,o){go(v,o)},
  state:function(){return S},
  destroy:function(){cancelVoice();__refineOff();window.removeEventListener('popstate',onPop);__listeners.forEach(function(l){__doc.removeEventListener(l[0],l[1],l[2])});__listeners.length=0;__styles.forEach(function(s){s.remove()});__styles.length=0}
};
}
