const express=require('express'),http=require('http'),{Server}=require('socket.io');
const app=express(),srv=http.createServer(app),io=new Server(srv);
app.use(express.static(__dirname+'/public'));
const SU=['S','H','D','C'],rooms={};let uid=0;
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const deck=(n,jk)=>{const d=[];for(let k=0;k<n;k++){for(const s of SU)for(let r=2;r<=14;r++)d.push({id:++uid,r,s});for(let j=0;j<jk;j++)d.push({id:++uid,j:1})}return d};
const nm=(R,id)=>R.players.find(p=>p.id===id).name;
const nxt=g=>{let k=g.order.indexOf(g.turn);do{k=(k+1)%g.order.length}while(g.fin.includes(g.order[k]));g.turn=g.order[k]};
const refill=g=>{if(!g.stock.length&&g.pile.length>1){const t=g.pile.pop();g.stock=shuffle(g.pile);g.pile=[t]}};
function over(R,l){const g=R.g;if(l&&!g.fin.includes(l))g.fin.push(l);g.rank=g.fin.slice();R.loser=g.rank[g.rank.length-1];R.phase='over'}

/* ---------- rummy set validation ---------- */
function*cb(a,k,s=0,c=[]){if(c.length===k){yield c.slice();return}for(let i=s;i<a.length;i++){c.push(a[i]);yield*cb(a,k,i+1,c);c.pop()}}
const seqOK=(cs,wf)=>{const n=cs.length,nat=cs.filter(c=>!wf(c));if(!nat.length)return true;
 if(nat.some(c=>c.s!==nat[0].s))return false;const rs=nat.map(c=>c.r);if(new Set(rs).size<rs.length)return false;
 for(let s=1;s<=15-n;s++)if(rs.every(r=>(r>=s&&r<=s+n-1)||(r===14&&s===1)))return true;return false};
const pure=cs=>!cs.some(c=>c.j)&&seqOK(cs,()=>false);
const spec=cs=>cs.every(c=>!c.j&&c.r===cs[0].r&&c.s===cs[0].s);
const trip=(cs,wf)=>{const n=cs.filter(c=>!wf(c));return new Set(n.map(c=>c.r)).size<=1&&new Set(n.map(c=>c.s)).size===n.length};
function hasPure(h){const ix=h.map((_,i)=>i);for(const a of cb(ix,3)){const x=a.map(i=>h[i]);if(pure(x)||spec(x))return 1}for(const a of cb(ix,4))if(pure(a.map(i=>h[i])))return 1;return 0}
function canWin(h,wf){if(h.length!==13)return 0;const ix=h.map((_,i)=>i),ok3=x=>seqOK(x,wf)||spec(x),pu=x=>pure(x)||spec(x);
 for(const a of cb(ix,4)){const A=a.map(i=>h[i]);if(!seqOK(A,wf))continue;const r1=ix.filter(i=>!a.includes(i));
  for(const b of cb(r1,3)){if(!trip(b.map(i=>h[i]),wf))continue;const r2=r1.filter(i=>!b.includes(i));
   for(const c of cb(r2.slice(1),2)){const C=[r2[0],...c].map(i=>h[i]),D=r2.filter(i=>i!==r2[0]&&!c.includes(i)).map(i=>h[i]);
    if(ok3(C)&&ok3(D)&&(pure(A)||pu(C)||pu(D)))return 1}}}return 0}
const chk=(R,g,i)=>{if(!g.rev[i]&&hasPure(g.hands[i])){g.rev[i]=1;g.msg=nm(R,i)+' unlocked the wild joker!'}};

/* ---------- ACE ---------- */
function startAce(R,mode){const order=R.players.map(p=>p.id),h={};order.forEach(i=>h[i]=[]);
 shuffle(deck(1,0)).forEach((c,i)=>h[order[i%order.length]].push(c));
 let st=order.find(i=>h[i].some(c=>c.s==='S'&&c.r===14));
 if(mode==='continue'&&R.loser&&h[R.loser]&&st!==R.loser){const lo=R.loser,k=h[st].findIndex(c=>c.s==='S'&&c.r===14),as=h[st].splice(k,1)[0];h[st].push(h[lo].pop());h[lo].push(as);st=lo}
 const g={type:'ace',hands:h,order,fin:[],first:1,msg:'The Ace of Spades starts the game'};aceStart(g,st);return g}
function aceStart(g,ld){const n=g.order.length,k=g.order.indexOf(ld);g.queue=[];for(let j=0;j<n;j++){const id=g.order[(k+j)%n];if(g.hands[id].length)g.queue.push(id)}g.plays=[];g.led=null;g.turn=g.queue[0]}
function aceEnd(R){const g=R.g,fol=g.plays.filter(p=>!p.pen),hi=fol.reduce((a,b)=>b.c.r>a.c.r?b:a),pen=g.plays.some(p=>p.pen);
 if(pen){g.hands[hi.pid].push(...g.plays.map(p=>p.c));g.msg=nm(R,hi.pid)+' takes '+g.plays.length+' cards!'}else g.msg='Round cleared – '+nm(R,hi.pid)+' leads';
 g.last=g.plays;g.plays.forEach(p=>{if(!g.hands[p.pid].length&&!g.fin.includes(p.pid))g.fin.push(p.pid)});
 const act=g.order.filter(i=>g.hands[i].length);if(act.length<=1)return over(R,act[0]);
 let ld=hi.pid,k=g.order.indexOf(ld);while(!g.hands[ld].length){k=(k+1)%g.order.length;ld=g.order[k]}aceStart(g,ld)}

const ACT={
ace(R,pid,a){const g=R.g;if(g.turn!==pid)return'Not your turn';const h=g.hands[pid],i=h.findIndex(c=>c.id===a.id);if(i<0)return;const c=h[i];
 if(g.first&&!(c.s==='S'&&c.r===14))return'Start with the Ace of Spades';
 if(g.led&&c.s!==g.led&&h.some(x=>x.s===g.led))return'You must follow the suit';
 g.first=0;h.splice(i,1);const pen=!!g.led&&c.s!==g.led;g.led=g.led||c.s;g.plays.push({pid,c,pen});g.queue.shift();
 if(pen||!g.queue.length)aceEnd(R);else g.turn=g.queue[0]},
rummy(R,pid,a){const g=R.g;if(g.turn!==pid)return'Not your turn';const h=g.hands[pid],wf=x=>x.j||x.r===g.wild;
 const done=()=>{g.rev[pid]=1;g.fin.push(pid);g.msg=nm(R,pid)+' completed their hand!';const act=g.order.filter(x=>!g.fin.includes(x));if(act.length<=1)return over(R,act[0]);g.ph='draw';nxt(g)};
 const bad='These cards do not make 4+3+3+3 with an original set';
 if(a.t==='draw'){if(g.ph!=='draw')return'Discard a card first';let c;if(a.from==='pile')c=g.pile.pop();else{refill(g);c=g.stock.pop()}if(!c)return'Nothing to draw';h.push(c);g.ph='disc';g.msg='';return}
 if(a.t==='declare'&&g.ph==='draw'){if(!canWin(h,wf))return bad;return done()}
 if(g.ph!=='disc')return'Draw a card first';const i=h.findIndex(c=>c.id===a.id);if(i<0)return;const c=h.splice(i,1)[0];
 if(a.t==='declare'&&!canWin(h,wf)){h.push(c);return bad}
 g.pile.push(c);g.msg='';chk(R,g,pid);if(canWin(h,wf))return done();g.ph='draw';nxt(g)},
five(R,pid,a){const g=R.g;if(g.turn!==pid)return'Not your turn';const h=g.hands[pid],T=g.top,ok=c=>c.j||c.s===T.s||c.r===T.r;
 if(a.t==='draw'){if(h.some(ok))return'You have a playable card';refill(g);const c=g.stock.pop();if(c)h.push(c);g.msg=nm(R,pid)+' drew a card';return nxt(g)}
 const i=h.findIndex(c=>c.id===a.id);if(i<0)return;const c=h[i];if(!ok(c))return'Match the suit or the value';
 let s=c.s,r=c.r;if(c.j){s=a.s;r=+a.r;if(!SU.includes(s)||!(r>=2&&r<=14)||(s!==T.s&&r!==T.r))return'Joker must match the suit or value on top'}
 h.splice(i,1);g.pile.push(c);g.top={s,r};g.msg='';if(!h.length)g.fin.push(pid);
 const act=g.order.filter(x=>!g.fin.includes(x));if(act.length<=1)return over(R,act[0]);nxt(g)}};

function startRummy(R){const order=R.players.map(p=>p.id),d=shuffle(deck(3,2)),h={};order.forEach(i=>h[i]=d.splice(0,13));
 const nj=d.filter(c=>!c.j),wc=nj[Math.random()*nj.length|0],wild=wc.r,pile=[d.pop()];
 const g={type:'rummy',hands:h,order,stock:d,pile,wild,wc:{s:wc.s,r:wc.r},rev:{},fin:[],turn:order[0],ph:'draw',msg:''};order.forEach(i=>chk(R,g,i));return g}
function startFive(R){const order=R.players.map(p=>p.id),d=shuffle(deck(Math.ceil(order.length/5),2)),h={};order.forEach(i=>h[i]=d.splice(0,5));
 const o=d.splice(d.findIndex(c=>!c.j),1)[0];return{type:'five',hands:h,order,stock:d,pile:[o],top:{s:o.s,r:o.r},fin:[],turn:order[0],msg:''}}

function view(R,me){const g=R.g,v={code:R.code,host:R.host,game:R.game,phase:R.phase,me,chat:R.chat,players:R.players.map(p=>({id:p.id,name:p.name,on:p.on}))};
 if(g){const sp=g.fin.includes(me)||R.phase==='over';
  v.g={type:g.type,turn:g.turn,fin:g.fin,order:g.order,msg:g.msg,rank:g.rank,counts:{},hand:g.hands[me]||[],hands:sp?g.hands:null};
  g.order.forEach(i=>v.g.counts[i]=g.hands[i].length);
  if(g.type==='ace')Object.assign(v.g,{led:g.led,plays:g.plays.length?g.plays:(g.last||[])});
  else{v.g.stock=g.stock.length;v.g.top=g.type==='five'?g.top:g.pile[g.pile.length-1];
   if(g.type==='rummy'){v.g.ph=g.ph;v.g.wc=(g.rev[me]||R.phase==='over')?g.wc:null}}}
 return v}

io.on('connection',s=>{let R,p;
 const push=r=>r.players.forEach(x=>x.sid&&io.to(x.sid).emit('state',view(r,x.id)));
 const bind=(r,x)=>{R=r;p=x;x.sid=s.id;x.on=1;s.join(r.code);push(r)};
 const nameOf=n=>String(n||'Player').slice(0,14);
 s.on('create',(d,cb)=>{if(!['ace','rummy','five'].includes(d.game))return;let c;
  do c=Array.from({length:4},()=>'ABCDEFGHJKLMNPQRSTUVWXYZ'[Math.random()*24|0]).join('');while(rooms[c]);
  const r=rooms[c]={code:c,game:d.game,players:[],chat:[],phase:'lobby',n:1},x={id:'p1',name:nameOf(d.name),tok:d.token};
  r.players.push(x);r.host=x.id;bind(r,x);cb&&cb({})});
 s.on('join',(d,cb)=>{cb=cb||(()=>{});const r=rooms[String(d.code||'').toUpperCase()];if(!r)return cb({err:'Room not found'});
  const ex=r.players.find(x=>x.tok===d.token);if(ex){bind(r,ex);return cb({})}
  if(r.phase!=='lobby')return cb({err:'Game already started'});if(r.players.length>=8)return cb({err:'Room is full (8 max)'});
  const x={id:'p'+(++r.n),name:nameOf(d.name),tok:d.token};r.players.push(x);bind(r,x);cb({})});
 s.on('chat',t=>{if(!R)return;R.chat.push({n:p.name,t:String(t).slice(0,200)});R.chat=R.chat.slice(-60);push(R)});
 s.on('start',m=>{if(!R||R.host!==p.id||R.phase==='play')return;R.players=R.players.filter(x=>x.on);
  if(R.players.length<2)return s.emit('err','Need at least 2 players');
  R.g=({ace:startAce,rummy:startRummy,five:startFive})[R.game](R,m&&m.mode);R.phase='play';push(R)});
 s.on('lobby',()=>{if(!R||R.host!==p.id)return;R.phase='lobby';R.g=null;push(R)});
 s.on('act',a=>{if(!R||R.phase!=='play')return;const e=ACT[R.g.type](R,p.id,a||{});if(e)s.emit('err',e);push(R)});
 s.on('leave',()=>{if(!R)return;const r=R;if(r.phase==='play'){p.on=0;p.sid=null}else{r.players=r.players.filter(x=>x!==p);if(r.host===p.id&&r.players[0])r.host=r.players[0].id}
  s.leave(r.code);R=p=null;if(!r.players.length)delete rooms[r.code];else push(r)});
 s.on('disconnect',()=>{if(!R)return;const r=R;p.on=0;p.sid=null;push(r);
  setTimeout(()=>{if(rooms[r.code]&&!r.players.some(x=>x.on))delete rooms[r.code]},6e5)})});
srv.listen(process.env.PORT||3000,()=>console.log('House of Cards running'));
