/* CLICKRETINA Poker engine — shared by server.js and the browser (practice mode) */
(function(root){
'use strict';

const V={
 nlh:{n:"Texas Hold'em (No-Limit)",f:"Texas Hold'em",t:"No-Limit",s:"NLH",hole:2,lim:'nl'},
 plh:{n:"Texas Hold'em (Pot-Limit)",f:"Texas Hold'em",t:"Pot-Limit",s:"PLH",hole:2,lim:'pl'},
 flh:{n:"Texas Hold'em (Fixed-Limit)",f:"Texas Hold'em",t:"Fixed-Limit",s:"FLH",hole:2,lim:'fl'},
 plo:{n:"PLO — Pot-Limit Omaha",f:"PLO",t:"Pot-Limit Omaha · 4 cards",s:"PLO",hole:4,lim:'pl',om:1},
 plo5:{n:"PLO-5 — 5 card Omaha",f:"PLO-5",t:"Pot-Limit Omaha · 5 cards",s:"PLO5",hole:5,lim:'pl',om:1},
 o8:{n:"Omaha Hi-Lo (8 or better)",f:"Omaha Hi-Lo",t:"Pot-Limit · split pot",s:"O8",hole:4,lim:'pl',om:1,lo:1},
 sd:{n:"Short Deck Hold'em (6+)",f:"Short Deck 6+",t:"No-Limit · flush beats full house",s:"6+",hole:2,lim:'nl',sd:1}
};
const MIX=['nlh','plo','flh','o8','sd','plo5'];
const HN=['High card','Pair','Two pair','Trips','Straight','Flush','Full house','Quads','Straight flush'];
const B5=759375;
const vOf=k=>V[k]||V.nlh;
function rnd(n){const a=new Uint32Array(1);crypto.getRandomValues(a);return a[0]%n}
function deck(sd){const d=[];for(let c=0;c<52;c++)if(!sd||(c>>2)>=4)d.push(c);for(let i=d.length-1;i>0;i--){const j=rnd(i+1);[d[i],d[j]]=[d[j],d[i]]}return d}
function rank5(c,sd){
 const r=c.map(x=>x>>2).sort((a,b)=>b-a),s0=c[0]&3,fl=c.every(x=>(x&3)===s0);
 const cnt={};for(const x of r)cnt[x]=(cnt[x]||0)+1;
 const g=Object.keys(cnt).map(Number).sort((a,b)=>cnt[b]-cnt[a]||b-a);
 let st=-1;
 if(g.length===5){if(r[0]-r[4]===4)st=r[0];else if(!sd&&r[0]===12&&r[1]===3&&r[4]===0)st=3;else if(sd&&r[0]===12&&r[1]===7&&r[4]===4)st=7}
 const c0=cnt[g[0]],c1=cnt[g[1]]||0;let cat;
 if(st>=0&&fl)cat=8;else if(c0===4)cat=7;else if(c0===3&&c1===2)cat=sd?5:6;else if(fl)cat=sd?6:5;else if(st>=0)cat=4;else if(c0===3)cat=3;else if(c0===2&&c1===2)cat=2;else if(c0===2)cat=1;else cat=0;
 const k=st>=0&&(cat===8||cat===4)?[st]:g;let sc=cat;for(let i=0;i<5;i++)sc=sc*15+(k[i]!==undefined?k[i]+1:0);return sc;
}
const CI={};
function ci(n,k){const key=n+'_'+k;if(CI[key])return CI[key];const o=[];const f=(i,cur)=>{if(cur.length===k){o.push(cur.slice());return}for(let j=i;j<=n-(k-cur.length);j++){cur.push(j);f(j+1,cur);cur.pop()}};f(0,[]);return CI[key]=o}
function best(hole,board,v){
 let bs=-1,bc=null;
 if(v.om){if(board.length<3)return{s:-1,c:[]};for(const h of ci(hole.length,2))for(const b of ci(board.length,3)){const cs=[hole[h[0]],hole[h[1]],board[b[0]],board[b[1]],board[b[2]]];const s=rank5(cs,v.sd);if(s>bs){bs=s;bc=cs}}}
 else{const all=hole.concat(board);if(all.length<5)return{s:-1,c:[]};for(const ix of ci(all.length,5)){const cs=ix.map(i=>all[i]);const s=rank5(cs,v.sd);if(s>bs){bs=s;bc=cs}}}
 return{s:bs,c:bc};
}
function low5(cs){const r=cs.map(x=>{const q=x>>2;return q===12?1:q+2});if(r.some(x=>x>8)||new Set(r).size<5)return -1;r.sort((a,b)=>b-a);return r.reduce((a,x)=>a*16+x,0)}
function bestLow(hole,board){let b=-1,bc=null;if(board.length<3)return{s:-1,c:[]};for(const h of ci(hole.length,2))for(const q of ci(board.length,3)){const cs=[hole[h[0]],hole[h[1]],board[q[0]],board[q[1]],board[q[2]]];const s=low5(cs);if(s>0&&(b<0||s<b)){b=s;bc=cs}}return{s:b,c:bc}}
function hname(sc,v){if(sc<0)return'';const cat=Math.floor(sc/B5);if(cat===8&&Math.floor(sc/50625)%15===13)return'Royal flush';if(v.sd&&(cat===5||cat===6))return cat===5?'Full house':'Flush';return HN[cat]}

const RN=['Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten','Jack','Queen','King','Ace'],RP=['Twos','Threes','Fours','Fives','Sixes','Sevens','Eights','Nines','Tens','Jacks','Queens','Kings','Aces'];
function hdesc(sc,v){if(sc<0)return'';const cat=Math.floor(sc/B5),k=[];let x=sc;for(let i=0;i<5;i++){k.unshift(x%15-1);x=Math.floor(x/15)}
 const nm=hname(sc,v),r0=RN[k[0]],p0=RP[k[0]],p1=RP[k[1]];
 if(nm==='Royal flush')return'Royal flush';
 if(cat===8)return`Straight flush, ${r0} high`;if(cat===7)return`Four of a kind, ${p0}`;
 if(nm==='Full house')return`Full house, ${p0} full of ${p1}`;if(nm==='Flush')return`Flush, ${r0} high`;
 if(cat===4)return`Straight, ${r0} high`;if(cat===3)return`Three of a kind, ${p0}`;if(cat===2)return`Two pair, ${p0} & ${p1}`;if(cat===1)return`Pair of ${p0}`;return`High card, ${r0}`}
function ldesc(s){if(s<0)return'';const d=[];while(s>0){d.unshift(s%16);s=Math.floor(s/16)}return'Low: '+d.map(x=>x===1?'A':x).join('-')}
function newGame(cfg){return{cfg,seats:Array(cfg.seats).fill(null),btn:-1,hand:null,handNo:0,led:{},log:[],seen:{},paused:true}}
function L(g,id,name){const e=g.led[id]||(g.led[id]={name:name||'Player',buy:0,cash:0});if(name)e.name=name;return e}
function log(g,t){g.log.push(t);if(g.log.length>60)g.log.splice(0,g.log.length-60)}
function nxt(g,from,pred){const n=g.seats.length;for(let k=1;k<=n;k++){const i=((from+k)%n+n)%n;if(pred(i))return i}return -1}
function sumBets(h){return h.ps.reduce((a,p)=>a+(p?p.bet:0),0)}
function put(s,p,a){a=Math.max(0,Math.min(a,s.stack));s.stack-=a;p.bet+=a;p.tot+=a;if(s.stack===0)p.ai=true;return a}
function prep(g){
 let ch=false;
 g.seats.forEach((s,i)=>{if(!s)return;
  if(s.leaving){L(g,s.pid,s.name).cash+=s.stack;g.seats[i]=null;ch=true;return}
  if(s.pend){s.stack+=s.pend;L(g,s.pid,s.name).buy+=s.pend;s.pend=0;ch=true}
  if(s.bot&&s.stack===0){s.stack=g.cfg.max;L(g,s.pid,s.name).buy+=g.cfg.max;ch=true}
 });
 return ch;
}
function startHand(g){
 prep(g);
 const n=g.seats.length,el=[];g.seats.forEach((s,i)=>{if(s&&!s.out&&s.stack>0)el.push(i)});
 if(el.length<2)return false;
 const cfg=g.cfg;g.handNo++;
 let vk=V[cfg.v]?cfg.v:'nlh';
 if(cfg.mix){g.mixN=(g.mixN||0)+1;vk=MIX[Math.floor((g.mixN-1)/el.length)%MIX.length]}
 const v=V[vk],ok=i=>el.includes(i);
 g.btn=nxt(g,g.btn,ok);
 let sbS,bbS;if(el.length===2){sbS=g.btn;bbS=nxt(g,g.btn,ok)}else{sbS=nxt(g,g.btn,ok);bbS=nxt(g,sbS,ok)}
 const sb=Math.max(1,Math.round(cfg.sb)),bb=Math.max(sb,Math.round(cfg.bb));
 const d=deck(v.sd);
 const h={id:g.handNo,v:vk,d,board:[],st:0,pot:0,cur:bb,minR:bb,rid:1,nb:1,sb,bb,ps:Array(n).fill(null),to:-1,dl:0,res:null,ac:0,sbS,bbS,last:''};
 for(let r=0;r<v.hole;r++)for(const i of el.slice().sort((a,b)=>((a-g.btn-1+n)%n)-((b-g.btn-1+n)%n))){if(!h.ps[i])h.ps[i]={hole:[],bet:0,tot:0,f:false,ai:false,acted:false,lr:-1,la:''};h.ps[i].hole.push(d.pop())}
 put(g.seats[sbS],h.ps[sbS],sb);h.ps[sbS].la='SB '+h.ps[sbS].bet;
 put(g.seats[bbS],h.ps[bbS],bb);h.ps[bbS].la='BB '+h.ps[bbS].bet;
 g.hand=h;
 log(g,`— Hand #${g.handNo} · ${v.s} · ${sb}/${bb} —`);
 const can=i=>h.ps[i]&&!h.ps[i].f&&!h.ps[i].ai;
 h.to=el.length===2?(can(sbS)?sbS:nxt(g,sbS,can)):nxt(g,bbS,can);
 h.dl=Date.now()+(cfg.timer||0)*1000;
 advance(g,null);
 return true;
}
function legal(g,i){
 const h=g.hand,p=h.ps[i],s=g.seats[i],v=vOf(h.v),bb=h.bb;
 const toCall=Math.max(0,h.cur-p.bet),stack=s.stack,call=Math.min(toCall,stack);
 let others=0;h.ps.forEach((q,k)=>{if(q&&k!==i&&!q.f&&!q.ai)others++});
 let canR=stack>toCall&&p.lr!==h.rid&&others>0;
 const allTo=p.bet+stack,potNow=h.pot+sumBets(h);let minTo,maxTo;
 if(v.lim==='fl'){const bs=h.st>=2?bb*2:bb;if(h.nb>=4)canR=false;minTo=maxTo=Math.min(h.cur+bs,allTo)}
 else{minTo=h.cur+Math.max(h.minR,bb);maxTo=allTo;if(v.lim==='pl')maxTo=Math.min(allTo,h.cur+potNow+toCall);if(minTo>maxTo)minTo=maxTo}
 return{toCall,call,canCheck:toCall===0,canR,minTo,maxTo,allTo,potNow,lim:v.lim};
}
function act(g,i,t,amt){
 const h=g.hand;if(!h||h.res||h.to!==i)return false;
 const p=h.ps[i],s=g.seats[i];if(!p||!s)return false;const Lg=legal(g,i);
 if(t==='check'&&!Lg.canCheck)return false;
 if(t==='raise'&&!Lg.canR)t='call';
 if(t==='call'&&Lg.canCheck)t='check';
 if(t==='fold'){p.f=true;p.la='Fold'}
 else if(t==='check'){p.la='Check'}
 else if(t==='call'){put(s,p,Lg.call);p.la=p.ai?'All-in '+p.bet:'Call '+p.bet}
 else if(t==='raise'){
  let to=Math.round(+amt||0);to=Math.max(Lg.minTo,Math.min(Lg.maxTo,to));
  put(s,p,to-p.bet);to=p.bet;const size=to-h.cur;
  if(size>=h.minR||(h.cur===0&&size>=h.bb)){if(Lg.lim!=='fl')h.minR=Math.max(size,h.bb);h.rid++;h.nb++}
  const was=h.cur;if(to>h.cur)h.cur=to;
  p.la=p.ai?'All-in '+to:(was===0?'Bet ':'Raise ')+to;
  h.ps.forEach((q,k)=>{if(q&&k!==i&&!q.f&&!q.ai)q.acted=false});
 }else return false;
 p.acted=true;p.lr=h.rid;h.ac++;h.lt=p.ai&&t!=='fold'&&t!=='check'?'allin':t;
 log(g,`${s.name}: ${p.la}`);h.last=`${s.name} — ${p.la}`;
 advance(g,i);return true;
}
function refund(g){
 const h=g.hand;let m1=-1,m2=0,who=-1;
 h.ps.forEach((p,k)=>{if(!p)return;if(p.bet>m1){m2=Math.max(m2,m1);m1=p.bet;who=k}else if(p.bet>m2)m2=p.bet});
 if(who>=0&&m1>m2){const d=m1-m2,p=h.ps[who];p.bet-=d;p.tot-=d;g.seats[who].stack+=d;if(d>0&&p.ai)p.ai=false}
}
function collect(h){h.ps.forEach(p=>{if(p){h.pot+=p.bet;p.bet=0}})}
function advance(g,from){
 const h=g.hand;if(!h||h.res)return;
 const live=[],act_=[];h.ps.forEach((p,k)=>{if(p&&!p.f){live.push(k);if(!p.ai)act_.push(k)}});
 if(live.length===1){refund(g);collect(h);settle(g,false);return}
 const need=k=>{const p=h.ps[k];return p&&!p.f&&!p.ai&&(!p.acted||p.bet<h.cur)};
 let done;
 if(act_.length===0)done=true;
 else if(act_.length===1&&h.ps[act_[0]].bet>=h.cur&&live.length>1)done=true;
 else done=act_.every(k=>!need(k));
 if(!done){const st=from===null?((h.to-1)+g.seats.length)%g.seats.length:from;h.to=nxt(g,st,need);h.dl=Date.now()+(g.cfg.timer||0)*1000;return}
 refund(g);collect(h);
 let can=0;h.ps.forEach(p=>{if(p&&!p.f&&!p.ai)can++});
 if(h.st===3){settle(g,true);return}
 if(can<=1){while(h.st<3)deal(h);settle(g,true);return}
 deal(h);
 h.cur=0;h.minR=h.bb;h.rid++;h.nb=0;
 h.ps.forEach(p=>{if(p){p.acted=false;p.lr=-1;if(!p.f&&!p.ai)p.la=''}});
 h.to=nxt(g,g.btn,k=>h.ps[k]&&!h.ps[k].f&&!h.ps[k].ai);h.dl=Date.now()+(g.cfg.timer||0)*1000;
}
function deal(h){h.st++;h.d.pop();const k=h.st===1?3:1;for(let i=0;i<k;i++)h.board.push(h.d.pop())}
function settle(g,sd){
 const h=g.hand,v=vOf(h.v),n=g.seats.length,win={},res={sd,pots:[],shown:[],hands:{},win};
 const ids=[];h.ps.forEach((p,k)=>{if(p)ids.push(k)});
 const live=ids.filter(k=>!h.ps[k].f);
 const order=a=>a.slice().sort((x,y)=>((x-g.btn-1+n)%n)-((y-g.btn-1+n)%n));
 const give=(k,a)=>{if(a<=0)return;g.seats[k].stack+=a;win[k]=(win[k]||0)+a};
 const split=(ws,a)=>{ws=order(ws);const e=Math.floor(a/ws.length);let r=a-e*ws.length;ws.forEach(k=>{give(k,e+(r>0?1:0));r--})};
 if(!sd){give(live[0],h.pot);res.pots.push({amt:h.pot,hi:[live[0]],lo:[]})}
 else{
  res.shown=live;
  live.forEach(k=>{res.hands[k]={hi:best(h.ps[k].hole,h.board,v),lo:v.lo?bestLow(h.ps[k].hole,h.board):null}});
  const lv=[...new Set(live.map(k=>h.ps[k].tot))].sort((a,b)=>a-b);let prev=0,dist=0;
  lv.forEach((Lv,li)=>{
   let amt=0;ids.forEach(k=>{const t=h.ps[k].tot;amt+=Math.max(0,Math.min(t,Lv)-prev)});
   if(li===lv.length-1)amt=h.pot-dist;
   const el=live.filter(k=>h.ps[k].tot>=Lv);prev=Lv;dist+=amt;if(amt<=0)return;
   const mx=Math.max(...el.map(k=>res.hands[k].hi.s)),hiW=el.filter(k=>res.hands[k].hi.s===mx);
   let loW=[],loA=0;
   if(v.lo){const ls=el.filter(k=>res.hands[k].lo.s>0);if(ls.length){const m=Math.min(...ls.map(k=>res.hands[k].lo.s));loW=ls.filter(k=>res.hands[k].lo.s===m);loA=Math.floor(amt/2)}}
   split(hiW,amt-loA);if(loA)split(loW,loA);
   res.pots.push({amt,hi:hiW,lo:loW});
  });
 }
 h.pot=0;h.res=res;h.to=-1;h.endAt=Date.now();
 const parts=Object.keys(win).map(k=>{const hs=res.hands[k];return`${g.seats[k].name} +${win[k]}${hs&&hs.hi.s>=0?' ('+hname(hs.hi.s,v)+')':''}`});
 h.last='Winner: '+parts.join(', ');log(g,h.last);
}
function botMove(g,i){
 const h=g.hand,p=h.ps[i],v=vOf(h.v),Lg=legal(g,i);
 let opp=0;h.ps.forEach((q,k)=>{if(q&&k!==i&&!q.f)opp++});
 const eq=equity(p.hole,h.board,v,opp,v.om?50:110);
 const pot=Lg.potNow,odds=Lg.toCall/((pot+Lg.toCall)||1),r=Math.random();
 if(Lg.canR&&(eq>0.7||(eq>0.52&&r<0.35)||r<0.05)){const to=h.cur+Math.round((pot+Lg.toCall)*(eq>0.8?0.85:0.55));return['raise',to]}
 if(Lg.canCheck)return['check'];
 if(eq>=odds*1.05||(Lg.call<=h.bb&&eq>0.22))return['call'];
 return['fold'];
}
function equity(hole,board,v,opp,it){
 if(opp<1)return 1;opp=Math.min(opp,5);
 const dead=new Set(hole.concat(board)),base=[];for(let c=0;c<52;c++)if(!dead.has(c)&&(!v.sd||(c>>2)>=4))base.push(c);
 let w=0;
 for(let t=0;t<it;t++){
  const d=base.slice();for(let i=d.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[d[i],d[j]]=[d[j],d[i]]}
  let x=0;const bd=board.concat(d.slice(x,x+5-board.length));x+=5-board.length;
  const me=best(hole,bd,v).s;let beat=false,tie=0;
  for(let o=0;o<opp&&!beat;o++){const oh=d.slice(x,x+hole.length);x+=hole.length;const os=best(oh,bd,v).s;if(os>me)beat=true;else if(os===me)tie++}
  if(!beat)w+=tie?1/(tie+1):1;
 }
 return w/it;
}
/* ---------- ROOM: one table, shared by server and offline practice ---------- */
const ITEMS=['balloon','rose','kiss','tomato','egg','gun','bomb','cheers','clap'];
const BOTN=['Raju','Pinky','Bunty','Chintu','Golu','Sweety','Monty','Babloo'];
const cleanName=s=>String(s||'').replace(/[^\p{L}\p{N} _.\-]/gu,'').trim().slice(0,14)||'Player';
function cleanCfg(c,base){
 c=c||{};base=base||{};const n=(x,d,lo,hi)=>{x=Math.round(+x);return Number.isFinite(x)&&x>=lo?Math.min(x,hi):d};
 const sb=n(c.sb,base.sb||5,1,1e7),bb=Math.max(sb,n(c.bb,base.bb||10,1,1e7)),min=n(c.min,base.min||bb*40,1,1e9),max=Math.max(min,n(c.max,base.max||bb*200,1,1e9));
 const seats=[2,6,8].includes(+c.seats)?+c.seats:(base.seats||6);
 return{v:V[c.v]?c.v:(base.v||'nlh'),seats,sb,bb,min,max,timer:n(c.timer,base.timer!=null?base.timer:30,0,300),mix:c.mix!==undefined?!!c.mix:!!base.mix,rate:Math.max(0,Math.min(1e6,+c.rate||0))};
}
class Room{
 constructor(code,cfg,owner){this.code=code;this.g=newGame(cleanCfg(cfg));this.owner=owner;this.conn=new Map();this.chat=[];this.dirty=true;this.botKey='';this.botAt=0;this.emit=()=>{};this.last=Date.now();this.cid=0}
 connect(pid,name){const c=this.conn.get(pid);if(c){c.n++;c.name=cleanName(name)}else this.conn.set(pid,{n:1,name:cleanName(name),lc:0,lt:0});this.rename(pid,cleanName(name));this.dirty=true;this.last=Date.now()}
 disconnect(pid){const c=this.conn.get(pid);if(!c)return;if(--c.n<=0)this.conn.delete(pid);this.dirty=true;this.last=Date.now()}
 rename(pid,name){const g=this.g;g.seats.forEach(s=>{if(s&&s.pid===pid)s.name=name});if(g.led[pid])g.led[pid].name=name}
 admin(){if(this.conn.has(this.owner))return this.owner;const s=this.g.seats.find(s=>s&&!s.bot&&this.conn.has(s.pid));if(s)return s.pid;const f=this.conn.keys().next();return f.done?this.owner:f.value}
 handle(pid,m){
  if(!m||typeof m!=='object')return;const g=this.g,c=this.conn.get(pid)||{name:'Player',lc:0,lt:0},name=c.name,si=g.seats.findIndex(s=>s&&s.pid===pid),adm=pid===this.admin(),now=Date.now();
  this.last=now;
  switch(m.t){
   case 'sit':{const seat=m.seat|0,amt=Math.round(+m.amt);if(si>=0||seat<0||seat>=g.seats.length||g.seats[seat]||!(amt>=g.cfg.min&&amt<=g.cfg.max))return;g.seats[seat]={pid,name,stack:amt,bot:false,out:false,pend:0};L(g,pid,name).buy+=amt;log(g,`${name} baithe ${amt} ke saath`);break}
   case 'buy':{if(si<0)return;const s=g.seats[si];let a=Math.round(+m.amt);a=Math.min(a,g.cfg.max-s.stack-(s.pend||0));if(!(a>0))return;
    if(g.hand&&!g.hand.res&&g.hand.ps[si]){s.pend=(s.pend||0)+a;log(g,`${s.name} add-on ${a} (next hand)`)}else{s.stack+=a;L(g,pid,s.name).buy+=a;log(g,`${s.name} add-on ${a}`)}break}
   case 'act':{if(si<0||!g.hand||g.hand.id!==m.h)return;if(!act(g,si,String(m.a),+m.amt))return;break}
   case 'out':{if(si<0)return;g.seats[si].out=!!m.v;break}
   case 'leave':{if(si<0)return;this.leaveSeat(si);break}
   case 'name':{const nm=cleanName(m.name);c.name=nm;this.rename(pid,nm);break}
   case 'chat':{const text=String(m.text||'').replace(/\s+/g,' ').trim().slice(0,160);if(!text||now-c.lc<600)return;c.lc=now;const msg={id:++this.cid,pid,name,seat:si,text,ts:now};this.chat.push(msg);if(this.chat.length>60)this.chat.shift();this.emit('chat',{m:msg});return}
   case 'throw':{const to=m.to|0;if(!ITEMS.includes(m.item)||to<0||to>=g.seats.length||!g.seats[to]||to===si||now-c.lt<1200)return;c.lt=now;this.emit('throw',{from:si,to,item:m.item,name,pid});return}
   case 'deal':{if(!adm)return;g.paused=false;break}
   case 'pause':{if(!adm)return;g.paused=true;break}
   case 'cfg':{if(!adm)return;g.cfg=cleanCfg(m.cfg,g.cfg);g.cfg.seats=g.seats.length;break}
   case 'kick':{if(!adm)return;const i=m.seat|0;if(g.seats[i]&&g.seats[i].pid!==pid)this.leaveSeat(i);break}
   case 'bot':{if(!adm)return;const i=m.seat|0;if(i<0||i>=g.seats.length||g.seats[i])return;const id='bot'+Date.now().toString(36)+i,bn=BOTN[i%BOTN.length]+' (bot)';g.seats[i]={pid:id,name:bn,stack:g.cfg.max,bot:true,out:false,pend:0};L(g,id,bn).buy+=g.cfg.max;break}
   default:return;
  }
  this.dirty=true;
 }
 leaveSeat(i){
  const g=this.g,s=g.seats[i],h=g.hand,p=h&&!h.res&&h.ps[i];if(!s)return;
  if(p){if(!p.f){if(h.to===i)act(g,i,'fold');else{p.f=true;p.la='Fold';advance(g,null)}}s.leaving=true;s.out=true;log(g,`${s.name} uthe (hand ke baad)`)}
  else{L(g,s.pid,s.name).cash+=s.stack;g.seats[i]=null;log(g,`${s.name} table se uthe`)}
  this.dirty=true;
 }
 tick(now){
  const g=this.g,h=g.hand;let ch=false;
  if((!h||h.res)&&!g.paused){const wait=!h?0:(h.res.sd?9000:3500);if(!h||now-h.endAt>wait){if(startHand(g))ch=true;else if(prep(g))ch=true}}
  else if(h&&!h.res&&h.to>=0){
   const s=g.seats[h.to],k=h.id+':'+h.ac+':'+h.to;
   if(s&&s.bot){if(this.botKey!==k){this.botKey=k;this.botAt=now+700+Math.random()*1200}else if(now>=this.botAt){this.botKey='';const[t,a]=botMove(g,h.to);act(g,h.to,t,a);ch=true}}
   else if(s){const off=!this.conn.has(s.pid),lim=g.cfg.timer>0?h.dl:Infinity,offLim=h.dl-(g.cfg.timer||0)*1000+12000;
    if(s.out||now>lim||(off&&now>offLim)){const i=h.to,Lg=legal(g,i);if(!s.out){log(g,`${s.name} ka time khatam`);if(!Lg.canCheck)s.out=true}act(g,i,Lg.canCheck?'check':'fold');ch=true}}
  }
  if(ch)this.dirty=true;return ch;
 }
 view(pid){
  const g=this.g,h=g.hand;
  const o={code:this.code,me:pid,admin:this.admin(),cfg:g.cfg,btn:g.btn,handNo:g.handNo,paused:g.paused,led:g.led,log:g.log.slice(-40),now:Date.now(),
   seats:g.seats.map(s=>s&&{pid:s.pid,name:s.name,stack:s.stack,bot:!!s.bot,out:!!s.out,pend:s.pend||0,leaving:!!s.leaving,off:!s.bot&&!this.conn.has(s.pid)}),hand:null};
  if(h){const x={};for(const k in h)if(k!=='d'&&k!=='ps')x[k]=h[k];
   x.ps=h.ps.map((p,i)=>{if(!p)return null;const mine=g.seats[i]&&g.seats[i].pid===pid,shown=h.res&&h.res.shown.includes(i);return Object.assign({},p,{hole:mine||shown?p.hole:p.hole.map(()=>null)})});
   o.hand=x}
  return o;
 }
}

const API={V,MIX,newGame,startHand,legal,act,botMove,best,bestLow,hname,hdesc,ldesc,rank5,sumBets,vOf,L,Room,ITEMS,cleanName,cleanCfg};
if(typeof module!=='undefined'&&module.exports)module.exports=API;else root.PokerEngine=API;
})(typeof window!=='undefined'?window:globalThis);
