import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const $=id=>document.getElementById(id);
const scene=new THREE.Scene();scene.background=new THREE.Color(0x101719);scene.fog=new THREE.Fog(0x101719,22,58);
const camera=new THREE.PerspectiveCamera(65,innerWidth/innerHeight,.1,120);
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.8));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;$('game').appendChild(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xb9d7d4,0x21120f,2));
const key=new THREE.DirectionalLight(0xffe6c6,3.2);key.position.set(-8,15,7);key.castShadow=true;key.shadow.mapSize.set(1024,1024);scene.add(key);
const fill=new THREE.PointLight(0x8cfcde,45,40);fill.position.set(7,5,-7);scene.add(fill);
const mats={ground:new THREE.MeshStandardMaterial({color:0x303b32,roughness:.92}),dark:new THREE.MeshStandardMaterial({color:0x151d1a,roughness:.8}),acid:new THREE.MeshStandardMaterial({color:0xc8ff39,emissive:0x355d08,emissiveIntensity:.7}),pink:new THREE.MeshStandardMaterial({color:0xff477e,emissive:0x68102a,emissiveIntensity:.5}),metal:new THREE.MeshStandardMaterial({color:0x56635b,metalness:.7,roughness:.35})};
const arenas={
 apple:{name:'APPLE PIT',floor:0x49221d,wall:0x8f342b,accent:0xff654b,sky:0x25110f},
 pear:{name:'PEAR ROTUNDA',floor:0x394525,wall:0x778b3b,accent:0xc8ff39,sky:0x182012},
 watermelon:{name:'MELON MIRE',floor:0x17483d,wall:0x286c50,accent:0xff477e,sky:0x081d1a},
 orange:{name:'CITRUS CORE',floor:0x5c3517,wall:0xc46b25,accent:0xffc247,sky:0x241409}};
let arenaKey='apple',player,active=false,paused=false,clock=new THREE.Clock(),entities=[],projectiles=[],pickups=[],bots=[],remotePlayers={},score=0,kills=0,health=100,energy=100,weapon=0,fireCooldown=0,spawnTimer=0,net=null,roomCode='';
const weapons=[
 {name:'PEA POPPER',rate:.23,speed:25,damage:16,color:0xb8ff42,ammo:Infinity},
 {name:'MELON MORTAR',rate:.75,speed:15,damage:38,color:0xff527e,ammo:8},
 {name:'SOUR SPRAYER',rate:.09,speed:19,damage:5,color:0x54e8d0,ammo:100}
];
const skinColors={moss:0x8eaa55,maggot:0xc9c3a8,ember:0xb94f35,toxic:0x79d63d,royal:0x7452a8,berry:0x4777b9};
const geo={sphere:new THREE.SphereGeometry(1,18,14),small:new THREE.SphereGeometry(.12,8,6)};
function mat(color,rough=.6,metal=0,em=0){return new THREE.MeshStandardMaterial({color,roughness:rough,metalness:metal,emissive:color,emissiveIntensity:em});}
function clearWorld(){for(const o of [...entities,...projectiles,...pickups,...bots])scene.remove(o.group||o);entities=[];projectiles=[];pickups=[];bots=[];}
function wormMesh(color=0x8eaa55,scale=1){
 const g=new THREE.Group(),segments=[];
 for(let i=0;i<7;i++){const m=new THREE.Mesh(new THREE.SphereGeometry(.34-i*.019,18,14),mat(color,.42));m.position.set(0,.55, i*.38);m.scale.set(1,1,.95);m.castShadow=true;g.add(m);segments.push(m);}
 const head=segments[0];head.position.z=-.1;
 const eyeMat=mat(0xf2f1d9,.25),pupil=mat(0x101515,.2);
 for(const x of [-.16,.16]){let e=new THREE.Mesh(new THREE.SphereGeometry(.075,10,8),eyeMat);e.position.set(x,.67,-.27);g.add(e);let p=new THREE.Mesh(new THREE.SphereGeometry(.035,8,6),pupil);p.position.set(x,.67,-.33);g.add(p);}
 const mouth=new THREE.Mesh(new THREE.TorusGeometry(.09,.018,6,12,Math.PI),mat(0x351b19));mouth.position.set(0,.48,-.39);mouth.rotation.x=Math.PI;g.add(mouth);
 g.userData.segments=segments;g.scale.setScalar(scale);return g;
}
function buildArena(keyName){
 clearWorld();arenaKey=keyName;const a=arenas[keyName];scene.background=new THREE.Color(a.sky);scene.fog.color.setHex(a.sky);$('arenaName').textContent=a.name;
 const floor=new THREE.Mesh(new THREE.CylinderGeometry(21,21,.8,64),mat(a.floor,.9));floor.position.y=-.45;floor.receiveShadow=true;scene.add(floor);entities.push(floor);
 const ring=new THREE.Mesh(new THREE.TorusGeometry(20.3,.42,12,80),mat(a.wall,.6,.1));ring.rotation.x=Math.PI/2;ring.position.y=.12;scene.add(ring);entities.push(ring);
 const wall=new THREE.Mesh(new THREE.CylinderGeometry(21,21,5,64,1,true),new THREE.MeshStandardMaterial({color:a.wall,roughness:.85,side:THREE.BackSide}));wall.position.y=2;scene.add(wall);entities.push(wall);
 // Procedural fruit-flesh ridges and arena growths
 for(let i=0;i<22;i++){let ang=i/22*Math.PI*2,r=19.8;let b=new THREE.Mesh(new THREE.SphereGeometry(.5+Math.random()*.6,12,10),mat(i%2?a.accent:a.wall,.9));b.position.set(Math.cos(ang)*r,1+Math.random()*2,Math.sin(ang)*r);b.scale.set(.7,1.7,.7);b.castShadow=true;scene.add(b);entities.push(b);}
 for(let i=0;i<18;i++){let ang=Math.random()*Math.PI*2,r=4+Math.random()*13;let rock=new THREE.Mesh(new THREE.DodecahedronGeometry(.4+Math.random()*.9,1),mat(i%3===0?a.accent:0x26312a,.95));rock.position.set(Math.cos(ang)*r,.15,Math.sin(ang)*r);rock.scale.y=.35;rock.castShadow=true;rock.receiveShadow=true;scene.add(rock);entities.push(rock);}
 // fleshy fruit core centerpiece
 const core=new THREE.Mesh(new THREE.SphereGeometry(2.2,32,24),mat(a.wall,.38));core.position.set(0,1.5,0);core.scale.set(1,1.1,1);core.castShadow=true;scene.add(core);entities.push(core);
 const glow=new THREE.PointLight(a.accent,35,22);glow.position.set(0,4,0);scene.add(glow);entities.push(glow);
 // floating spores
 for(let i=0;i<90;i++){let s=new THREE.Mesh(geo.small,mat(i%2?a.accent:0x9cae83,.3,0,.8));s.position.set((Math.random()-.5)*38,Math.random()*8,(Math.random()-.5)*38);scene.add(s);entities.push(s);}
}
function makeActor(isBot=false,name='YOU',skin='moss'){
 const group=wormMesh(skinColors[skin]||0x8eaa55,isBot?.9:1);scene.add(group);
 return {group,pos:new THREE.Vector3((Math.random()-.5)*20,.2,(Math.random()-.5)*20),vel:new THREE.Vector3(),yaw:0,hp:100,maxHp:100,alive:true,isBot,name,skin,fire:Math.random(),ai:Math.random()*5,score:0,weapon:0,hit:0};
}
function addPickup(x,z,type){const color=type===1?0xff477e:type===2?0x54e8d0:0xc8ff39;let mesh=new THREE.Mesh(new THREE.OctahedronGeometry(.42,1),mat(color,.22,.2,1.2));mesh.position.set(x,.8,z);scene.add(mesh);pickups.push({mesh,type,spin:Math.random()*6});}
function spawnBot(i){const skins=Object.keys(skinColors);let b=makeActor(true,['MUCUS MAX','SIR SLIMES','GLOOP DOG','WIGGLE.exe','THE GRUB','LORD LARVA','SQUELCH','NOODLE'][i%8],skins[i%skins.length]);b.pos.set((Math.random()-.5)*25,.2,(Math.random()-.5)*25);b.group.position.copy(b.pos);bots.push(b);}
function startGame(){
 $('menu').classList.add('hidden');$('pause').classList.add('hidden');$('end').classList.add('hidden');$('hud').classList.remove('hidden');$('lobby').classList.remove('hidden');$('scoreboard').classList.remove('hidden');
 buildArena($('arenaSelect').value);player=makeActor(false,'YOU',$('skinSelect').value);player.pos.set(0,.2,11);player.group.position.copy(player.pos);health=100;energy=100;score=0;kills=0;weapon=0;projectiles=[];spawnTimer=0;
 for(let i=0;i<Number($('botSelect').value);i++)spawnBot(i);active=true;paused=false;clock.start();updateHud();document.body.requestPointerLock?.();
}
function endGame(){active=false;$('hud').classList.add('hidden');$('lobby').classList.add('hidden');$('scoreboard').classList.add('hidden');$('end').classList.remove('hidden');$('endTitle').textContent=kills>=5?'PIT LEGEND':'MATCH OVER';$('endStats').textContent=`${kills} takedowns · ${score} points · ${arenas[arenaKey].name}`;document.exitPointerLock?.();}
function pauseGame(){if(!active)return;paused=!paused;$('pause').classList.toggle('hidden',!paused);if(paused)document.exitPointerLock?.();else document.body.requestPointerLock?.();}
function clampArena(p){let r=Math.hypot(p.x,p.z);if(r>18.8){p.x*=18.8/r;p.z*=18.8/r;}p.y=.2;}
const keys={};addEventListener('keydown',e=>{keys[e.code]=true;if(e.code==='Escape'&&active)pauseGame();if(e.code==='Digit1')weapon=0;if(e.code==='Digit2')weapon=1;if(e.code==='Digit3')weapon=2;if(e.code==='KeyE')tryPickup();});
addEventListener('keyup',e=>keys[e.code]=false);
let mouseDown=false,mouseX=0,mouseY=0;
renderer.domElement.addEventListener('click',()=>{if(active&&!paused&&!isTouch)document.body.requestPointerLock?.();});
document.addEventListener('pointerlockchange',()=>{});
document.addEventListener('mousemove',e=>{if(document.pointerLockElement===document.body&&active&&!paused){player.yaw-=e.movementX*.0028;cameraPitch=THREE.MathUtils.clamp(cameraPitch-e.movementY*.002,-.25,1.0);}});
let cameraPitch=.28,isTouch=('ontouchstart'in window)||navigator.maxTouchPoints>0; if(isTouch)document.body.classList.add('touch');
renderer.domElement.addEventListener('mousedown',e=>{if(e.button===0)mouseDown=true;});addEventListener('mouseup',()=>mouseDown=false);
let moveTouch={x:0,y:0},lookTouch=null,fireTouch=false;
const stick=$('stick'),nub=$('stickNub');stick.addEventListener('pointerdown',e=>{stick.setPointerCapture(e.pointerId);moveTouch.startX=e.clientX;moveTouch.startY=e.clientY;});
stick.addEventListener('pointermove',e=>{if(moveTouch.startX!==undefined){let dx=e.clientX-moveTouch.startX,dy=e.clientY-moveTouch.startY,l=Math.hypot(dx,dy),s=Math.min(1,l/48);moveTouch.x=dx/(l||1)*s;moveTouch.y=dy/(l||1)*s;nub.style.transform=`translate(${moveTouch.x*35}px,${moveTouch.y*35}px)`;}});
stick.addEventListener('pointerup',()=>{moveTouch={x:0,y:0};nub.style.transform='';});
$('fireTouch').addEventListener('pointerdown',e=>{fireTouch=true;$('fireTouch').setPointerCapture(e.pointerId);});$('fireTouch').addEventListener('pointerup',()=>fireTouch=false);
renderer.domElement.addEventListener('pointerdown',e=>{if(isTouch&&e.clientX>innerWidth*.4){lookTouch={x:e.clientX,y:e.clientY};}});renderer.domElement.addEventListener('pointermove',e=>{if(lookTouch){player.yaw-=(e.clientX-lookTouch.x)*.009;cameraPitch=THREE.MathUtils.clamp(cameraPitch-(e.clientY-lookTouch.y)*.004,-.2,.9);lookTouch={x:e.clientX,y:e.clientY};}});renderer.domElement.addEventListener('pointerup',()=>lookTouch=null);
function tryPickup(){if(!player)return;let best=null,dist=2;for(let p of pickups){let d=p.mesh.position.distanceTo(player.pos);if(d<dist){dist=d;best=p;}}if(best){weapon=best.type;$('feed').innerHTML='WEAPON ACQUIRED';scene.remove(best.mesh);pickups.splice(pickups.indexOf(best),1);}}
function shoot(actor,targetYaw,fromPlayer=false){
 const w=weapons[actor.weapon||0];if(actor.fire>0)return;actor.fire=w.rate;
 const dir=new THREE.Vector3(Math.sin(targetYaw),.03,-Math.cos(targetYaw));const start=actor.pos.clone().add(new THREE.Vector3(0,.75,0)).addScaledVector(dir,.8);
 const mesh=new THREE.Mesh(new THREE.SphereGeometry(actor.weapon===1?.26:.13,12,10),mat(w.color,.25,.1,.7));mesh.position.copy(start);scene.add(mesh);
 projectiles.push({mesh,pos:start,vel:dir.multiplyScalar(w.speed),damage:w.damage,owner:actor,life:2.5,color:w.color});
}
function botThink(b,dt){
 if(!b.alive)return;let dx=player.pos.x-b.pos.x,dz=player.pos.z-b.pos.z,d=Math.hypot(dx,dz);let desired=Math.atan2(dx,-dz);let diff=Math.atan2(Math.sin(desired-b.yaw),Math.cos(desired-b.yaw));b.yaw+=THREE.MathUtils.clamp(diff,-dt*2,dt*2);
 let strafe=Math.sin(clock.elapsedTime*1.7+b.ai)*.35;let speed=d>8?3.5:2.1;let dir=new THREE.Vector3(Math.sin(b.yaw)+Math.cos(b.yaw)*strafe,0,-Math.cos(b.yaw)+Math.sin(b.yaw)*strafe).normalize();b.pos.addScaledVector(dir,speed*dt);clampArena(b.pos);
 if(d<18&&Math.abs(diff)<.45&&Math.random()<dt*1.7){b.weapon=Math.random()<.2?1:0;shoot(b,b.yaw);}
}
function damageActor(a,dmg,attacker){a.hp-=dmg;a.hit=.18;if(a===player){health=a.hp;updateHud();}if(a.hp<=0){a.alive=false;a.group.visible=false;if(attacker===player){kills++;score+=100;feed(`${a.name} · +100`);}if(a===player){setTimeout(endGame,500);}else{setTimeout(()=>{a.hp=100;a.alive=true;a.group.visible=true;a.pos.set((Math.random()-.5)*26,.2,(Math.random()-.5)*26);},1800);}}}
function feed(t){$('feed').textContent=t;}
function updateHud(){$('healthBar').style.width=Math.max(0,health)+'%';$('healthText').textContent=Math.max(0,Math.ceil(health));$('energyBar').style.width=energy+'%';$('weaponName').textContent=weapons[weapon].name;$('ammo').textContent=weapon===0?'∞':weapon===1?'8 ROUNDS':'100 CHARGES';$('score').textContent=score+' PTS';$('kills').textContent=kills+' TAKEDOWNS';}
function update(dt){
 if(!active||paused||!player)return;fireCooldown=Math.max(0,fireCooldown-dt);player.fire=Math.max(0,player.fire-dt);
 const forward=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0)-moveTouch.y;
 const side=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+moveTouch.x;
 const sprint=keys.ShiftLeft||keys.ShiftRight;let speed=sprint&&energy>0?8:5.2;if(sprint&&Math.abs(forward)+Math.abs(side)>0)energy=Math.max(0,energy-22*dt);else energy=Math.min(100,energy+12*dt);
 let f=new THREE.Vector3(Math.sin(player.yaw),0,-Math.cos(player.yaw)),r=new THREE.Vector3(Math.cos(player.yaw),0,Math.sin(player.yaw));
 player.pos.addScaledVector(f,forward*speed*dt);player.pos.addScaledVector(r,side*speed*dt);clampArena(player.pos);player.group.position.copy(player.pos);player.group.rotation.y=player.yaw;
 player.group.userData.segments.forEach((s,i)=>{s.position.x=Math.sin(clock.elapsedTime*7-i*.8)*.13*(i/6);s.position.y=.55+Math.sin(clock.elapsedTime*9-i*.65)*.055;});
 bots.forEach(b=>{b.fire=Math.max(0,b.fire-dt);botThink(b,dt);b.group.position.copy(b.pos);b.group.rotation.y=b.yaw;b.group.userData.segments.forEach((s,i)=>{s.position.x=Math.sin(clock.elapsedTime*6-i*.8+b.ai)*.1*(i/6);});});
 player.weapon=weapon;if(mouseDown||fireTouch||keys.Space)shoot(player,player.yaw,true);
 for(let i=projectiles.length-1;i>=0;i--){let p=projectiles[i];p.life-=dt;p.pos.addScaledVector(p.vel,dt);p.mesh.position.copy(p.pos);let hit=false;
  const targets=p.owner===player?bots.filter(b=>b.alive):[player];for(let t of targets){if(t.pos.distanceTo(p.pos)<.85){damageActor(t,p.damage,p.owner);hit=true;break;}}
  if(p.life<=0||hit||Math.hypot(p.pos.x,p.pos.z)>22){scene.remove(p.mesh);projectiles.splice(i,1);}
 }
 for(let p of pickups){p.spin+=dt;p.mesh.rotation.y+=dt*1.8;p.mesh.position.y=.8+Math.sin(p.spin*2)*.12;}
 spawnTimer-=dt;if(spawnTimer<=0&&pickups.length<4){addPickup((Math.random()-.5)*28,(Math.random()-.5)*28,1+Math.floor(Math.random()*2));spawnTimer=5;}
 const camTarget=player.pos.clone().add(new THREE.Vector3(0,1.1,0));const dist=6.5;const horiz=Math.cos(cameraPitch)*dist;const desired=camTarget.clone().add(new THREE.Vector3(-Math.sin(player.yaw)*horiz,2+Math.sin(cameraPitch)*dist,Math.cos(player.yaw)*horiz));camera.position.lerp(desired,1-Math.pow(.001,dt));camera.lookAt(camTarget);
 $('scoreboard').innerHTML='<b>LIVE PIT</b><br>'+[['YOU',score],...bots.map(b=>[b.name,b.score])].sort((a,b)=>b[1]-a[1]).map((v,i)=>`${i+1}. ${v[0]} <span style="color:#c8ff39;float:right">${v[1]}</span>`).join('<br>');
 updateHud();
}
function loop(){requestAnimationFrame(loop);let dt=Math.min(clock.getDelta(),.04);if(active&&!paused)update(dt);renderer.render(scene,camera);}loop();
$('playBtn').onclick=startGame;$('resumeBtn').onclick=pauseGame;$('againBtn').onclick=startGame;$('howBtn').onclick=()=>$('howto').classList.toggle('hidden');
$('joinBtn').onclick=()=>{roomCode=$('roomInput').value.trim().toUpperCase();if(!roomCode){feed('ENTER A ROOM CODE');return;}connectOnline(roomCode);};
function connectOnline(code){
 // Lightweight relay: host this project with server.js, then set the server address below.
 const address=prompt('WebSocket-Serveradresse (z.B. ws://localhost:2567):','ws://localhost:2567');if(!address)return;
 try{net=new WebSocket(address);net.onopen=()=>{net.send(JSON.stringify({type:'join',room:code,name:'WORM-'+Math.floor(Math.random()*99)}));$('netStatus').textContent='ONLINE · '+code;};net.onmessage=e=>{let m;try{m=JSON.parse(e.data)}catch{return}if(m.type==='welcome'){net.id=m.id;}if(m.type==='state'){for(const p of m.players){if(p.id===net.id)continue;let r=remotePlayers[p.id];if(!r){r=makeActor(true,p.name,'toxic');remotePlayers[p.id]=r;}r.pos.set(p.x,.2,p.z);r.yaw=p.yaw;r.group.position.copy(r.pos);r.group.rotation.y=r.yaw;}}};net.onclose=()=>{$('netStatus').textContent='OFFLINE · BOTS';};net.onerror=()=>feed('ONLINE SERVER UNAVAILABLE');}catch{feed('COULD NOT CONNECT');}
}
setInterval(()=>{if(net?.readyState===1&&player&&active)net.send(JSON.stringify({type:'state',x:player.pos.x,z:player.pos.z,yaw:player.yaw,score,name:'YOU'}));},80);
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
