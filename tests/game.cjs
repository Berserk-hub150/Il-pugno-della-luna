// Run with Node 20+. This exercises game logic, not the browser's ICE transport.
const fs=require('node:fs');
const vm=require('node:vm');
const assert=require('node:assert/strict');
const html=fs.readFileSync(require.resolve('../index.html'),'utf8');
const script=new vm.Script(html.split('<script>')[1].split('</script>')[0]);
assert.doesNotMatch(html,/speechSynthesis|SpeechSynthesisUtterance|voiceOn|\bsay\(/);
const noop=()=>{};
function element(){
 const blank=new Proxy({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
  createLinearGradient:()=>({addColorStop:noop}),createRadialGradient:()=>({addColorStop:noop})},
  {get:(target,key)=>target[key]??noop});
 return {getContext:()=>blank,style:{},classList:{toggle:noop},focus:noop,addEventListener:noop,
  showModal(){this.open=true;},close(){this.open=false;}};
}
function game(RTCPeerConnection,localStorage){
 const el={},events={};
 const g={addEventListener:(k,fn)=>events[k]=fn,requestAnimationFrame:noop,performance,console,
  setTimeout,clearTimeout,innerWidth:1152,innerHeight:648,navigator:{},document:{
   getElementById:id=>el[id]??=element(),createElement:element,addEventListener:noop},
  el,events,atob,btoa,RTCPeerConnection,localStorage};
 g.window=g;script.runInNewContext(g);
 g.steps=n=>{while(n-->0)g.__dbg.step();};
 g.key=code=>{g.__dbg.KP.add(code);g.steps(1);};
 g.duel=(i=0,j=3)=>{
  const {startMatch,DEFS}=g.__dbg;
  startMatch(DEFS[i],DEFS[j],{mode:'2p',p1src:{lay:'p1'},p2src:{lay:'p2'}});
  g.steps(128);assert.equal(g.__F.phase,'fight');
 };
 return g;
}
function combat(){
 const g=game(),f=g.__F;
 g.key('ArrowDown');g.key('ArrowDown');g.key('Enter');
 assert.equal(g.__G.selMode,'2p');
 g.key('KeyF');g.key('KeyK');g.steps(250);
 assert.equal(g.__G.scene,'fight');
 g.duel();
 g.key('Escape');g.key('ArrowDown');g.key('Enter');
 assert.ok(f.paused&&f.moveList);
 g.key('Enter');assert.ok(f.paused&&!f.moveList);
 g.key('Escape');assert.equal(f.paused,false);
 f.hitstop=10;g.key('KeyF');g.steps(10);
 assert.equal(f.p[0].mv.n,'jab');
 g.key('KeyI');assert.equal(f.p[1].mv.slot,'proj');
 g.duel();g.key('KeyD');g.steps(1);g.key('KeyD');
 assert.equal(f.p[0].state,'dash');
 g.steps(5);g.key('KeyG');assert.equal(f.p[0].state,'attack');
 g.duel(0,4);f.timer=1;g.steps(151);assert.equal(f.result,-1);
 g.steps(110);assert.equal(f.round,2);assert.equal(f.timeUp,false);
 g.steps(78);f.p[0].hp=900;f.p[1].hp=950;f.timer=1;g.steps(151);assert.equal(f.result,0);
 for(let i=0;i<7;i++){
  for(const key of ['KeyF','KeyG','KeyH','KeyR']){
   g.duel(i,(i+1)%7);f.p[0].meter=100;g.key(key);assert.equal(f.p[0].state,'attack');
   g.steps(160);
   assert.ok(f.p.every(p=>Number.isFinite(p.x+p.y+p.hp)&&p.hp>=0));
  }
 }
 console.log('PASS local play, pause, hit buffering, dash, timeout and all seven fighters');
}
async function multiplayer(){
 // Ordered queues with asymmetric latency and stalls, using the actual lobby UI handlers.
 const wires=[[],[]],peers=[];
 class Peer{
  constructor(){this.side=peers.length;peers.push(this);this.iceGatheringState='complete';}
  createDataChannel(label){return this.channel={label,send:data=>wires[this.side].push(data)};}
  createOffer(){return {type:'offer',sdp:'v=0\r\nm=application 9 UDP/DTLS/SCTP webrtc-datachannel\r\na=candidate:example'};}
  createAnswer(){return {...this.createOffer(),type:'answer'};}
  setLocalDescription(d){this.localDescription=d;}
  setRemoteDescription(d){
   assert.equal(d.type,this.side?'offer':'answer');
   if(!this.side){
    peers[1].ondatachannel({channel:peers[1].createDataChannel('pugno-2')});
    peers.forEach(p=>p.channel.onopen());
   }
  }
  close(){this.closed=true;}
 }
 const a=game(Peer),b=game(Peer);a.__G.unlocked=true;
 for(const g of [a,b]){
  for(let i=0;i<3;i++)g.key('ArrowDown');
  g.key('Enter');assert.equal(g.__G.scene,'lobby');
 }
 await a.el.host.onclick();b.el.join.onclick();b.el.inCode.value='invalid';
 await b.el.connect.onclick();assert.equal(peers.length,1);
 b.el.inCode.value=a.el.outCode.value;await b.el.connect.onclick();
 a.el.inCode.value=b.el.outCode.value;await a.el.connect.onclick();
 assert.equal(a.__G.scene,'select');assert.equal(b.__G.scene,'select');
 const states=[new Map(),new Map()];
 let checks=0;
 function step(t){
  [a,b].forEach((g,i)=>{
   const q=wires[1-i];
   if(t%79>4&&t%(i+2)===0)while(q.length)peers[i].channel.onmessage({data:q.shift()});
   g.steps(1);
   const G=g.__G,F=g.__F;
   assert.notEqual(G.scene,'lobby');
   const state=JSON.stringify([G.scene,G.cur,G.done,F.phase,F.paused,F.timer,F.wins,F.round,
    F.p.map(p=>[p.x,p.y,p.hp,p.state,p.meter,p.mf]),F.proj.map(p=>[p.x,p.y,p.life])]);
   if(states[1-i].has(G.fr)){
    assert.equal(state,states[1-i].get(G.fr));checks++;
   }
   states[i].set(G.fr,state);states[i].delete(G.fr-30);
  });
 }
 let t=0;
 function run(n){for(let i=0;i<n;i++)step(++t);}
 a.__dbg.KP.add('ArrowLeft');b.__dbg.KP.add('ArrowRight');run(20);
 assert.equal(String(a.__G.cur),'5,4');
 a.__dbg.KP.add('Enter');b.__dbg.KP.add('Enter');run(480);
 assert.equal(a.__F.phase,'fight');
 b.__dbg.KP.add('Escape');run(25);assert.ok(a.__F.paused&&b.__F.paused);
 for(let j=0;j<3;j++){b.__dbg.KP.add('ArrowDown');run(15);}
 b.__dbg.KP.add('Enter');run(20);assert.ok(a.__G.crt&&!b.__G.crt);
 b.__dbg.KP.add('Escape');run(20);assert.ok(!a.__F.paused&&!b.__F.paused);
 const hp=b.__F.p[1].hp;
 for(let i=0;i<1500;i++){
  if(i%40===0)a.__dbg.KP.add('KeyC');
  if(i%75===0)b.__dbg.KP.add('KeyX');
  run(1);
 }
 assert.ok(b.__F.p[1].hp<hp||b.__F.round>1);
 assert.ok(checks>1500);
 run(18000);
 assert.equal(a.__G.scene,'select');assert.equal(b.__G.scene,'select');
 peers[0].channel.onclose();assert.equal(a.__G.scene,'lobby');assert.ok(peers[0].closed);
 peers[1].channel.onmessage({data:'[]'});assert.equal(b.__G.scene,'lobby');
 console.log('PASS invite exchange, synchronized selection, combat, pause, rematch and disconnect ('+checks+' comparisons)');
}
function shop(){
 const data={};
 const storage={getItem:k=>data[k],setItem:(k,v)=>data[k]=v};
 let g=game(null,storage);
 const read=()=>JSON.parse(data.pugno_shop_v1);
 g.__G.menuSel=4;g.key('Enter');assert.equal(g.__G.scene,'shop');
 g.key('ArrowDown');g.key('Enter');assert.equal(data.pugno_shop_v1,undefined);
 g.key('Enter');assert.deepEqual(read(),{coins:0,owned:[0,1],skin:1});
 g.key('ArrowDown');g.key('Enter');assert.equal(read().skin,1);
 g=game(null,storage);g.duel();
 assert.equal(g.__F.p[0].def.styleId,1);
 assert.equal(g.__F.p[0].def.hp,g.__dbg.DEFS[0].hp);
 g.__F.phase='ko';g.__F.pt=259;g.__F.result=0;g.__F.wins=[2,0];g.steps(15);
 assert.equal(read().coins,35);
 console.log('PASS preview, confirmation, purchase, balance, reload, equipment and single reward');
}
combat();shop();multiplayer().catch(e=>{console.error(e);process.exit(1);});
