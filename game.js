import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const $=id=>document.getElementById(id);
const scene=new THREE.Scene();scene.background=new THREE.Color(0x1b1712);scene.fog=new THREE.Fog(0x1b1712,24,65);
const camera=new THREE.PerspectiveCamera(67,innerWidth/innerHeight,.1,120);
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;$('world').appendChild(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xc9d9c8,0x21100c,1.7));
const sun=new THREE.DirectionalLight(0xffdfb8,2.7);sun.position.set(-9,16,8);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);scene.add(sun);
const fill=new THREE.PointLight(0x9cff73,35,38);fill.position.set(6,5,-8);scene.add(fill);
const arenas={apple:{name:'APPLE PIT',floor:0x49221c,wall:0x823329,accent:0xff6047,sky:0x1b100f},pear:{name:'PEAR ROTUNDA',floor:0x394525,wall:0x778b3b,accent:0xc8ff39,sky:0x151d10},melon:{name:'MELON MIRE',floor:0x17483d,wall:0x286c50,accent:0xff477e,sky:0x091b19},orange:{name:'CITRUS CORE',floor:0x5c3517,wall:0xc46b25,accent:0xffc247,sky:0x211308}};
const skins={moss:0x879a54,pale:0xc5bca4,rust:0x98513b,toxic:0x78b944,violet:0x72528a,blue:0x4777a8};
const weapons=[
 {name:'SEEDBURST',mag:24,rate:.17,damage:13,speed:30,color:0xc8ff39,reload:1.15},
 {name:'POMEGRANATE CANNON',mag:5,rate:.8,damage:42,speed:17,color:0xff477e,reload:1.8, splash:3.2},
 {name:'SOUR SPRAYER',mag:70,rate:.065,damage:4,speed:22,color:0x57e6bf,reload:1.5},
 {name:'PIP-SNIPER',mag:8,rate:.55,damage:30,speed:45,color:0xffc247,reload:1.5}
];
let arena='apple',mode='ffa',player=null,bots=[],shots=[],pickups=[],decor=[],active=false,paused=false,clock=new THREE.Clock(),yaw=0,pitch=.25,score=0,frags=0,round=1,stamina=100,weaponIndex=0,ammo=weapons.map(w=>w.mag),reloadTimer=0,spawnTimer=0,mouseFire=false,touchFire=false,net=null;
const keys={};let touchMove={x:0,y:0},lookTouch=null;
const isTouch=('ontouchstart'in window)||navigator.maxTouchPoints>0;if(isTouch)document.body.classList.add('touch');
function material(color,rough=.7,metal=0,em=0){return new THREE.MeshStandardMaterial({color,roughness:rough,metalness:metal,emissive:color,emissiveIntensity:em});}
function wormModel(color,scale=1){
 const g=new THREE.Group(),segments=[];
 // Functional placeholder rig: linked body segments; final art pass replaces these with detailed organic meshes.
 for(let i=0;i<10;i++){let r=.32-i*.014;const m=new THREE.Mesh(new THREE.SphereGeometry(r,16,12),material(color,.37));m.position.set(0,.42,i*.27);m.scale.set(1,1,.95);m.castShadow=true;g.add(m);segments.push(m);}
 const eye=material(0xe9e5d1,.2),black=material(0x101212,.15);
 for(const x of [-.14,.14]){let e=new THREE.Mesh(new THREE.SphereGeometry(.065,10,8),eye);e.position.set(x,.54,-.22);g.add(e);let p=new THREE.Mesh(new THREE.SphereGeometry(.03,8,6),black);p.position.set(x,.54,-.28);g.add(p);}
 g.userData.segments=segments;g.scale.setScalar(scale);return g;
}
function clearArena(){for(const o of [...decor,...shots.map(s=>s.mesh),...pickups.map(p=>p.mesh),...bots.map(b=>b.mesh)])scene.remove(o);decor=[];shots=[];pickups=[];bots=[];}
function buildArena(key){
 clearArena();arena=key;const a=arenas[key];scene.background.setHex(a.sky);scene.fog.color.setHex(a.sky);$('arenaTag').textContent=a.name;
 const floor=new THREE.Mesh(new THREE.CylinderGeometry(21,21,.8,64),material(a.floor,.95));floor.position.y=-.45;floor.receiveShadow=true;scene.add(floor);decor.push(floor);
 const wall=new THREE.Mesh(new THREE.CylinderGeometry(21,21,6,64,1,true),new THREE.MeshStandardMaterial({color:a.wall,roughness:.92,side:THREE.BackSide}));wall.position.y=2.3;scene.add(wall);decor.push(wall);
 const rim=new THREE.Mesh(new THREE.TorusGeometry(20.5,.4,12,80),material(a.accent,.55));rim.rotation.x=Math.PI/2;rim.position.y=.2;scene.add(rim);decor.push(rim);
 // Arena cover chunks and fruit-like growths, intentionally simple until the art pass.
 for(let i=0;i<26;i++){let t=i/26*Math.PI*2,r=19.5;let m=new THREE.Mesh(new THREE.SphereGeometry(.6+Math.random()*.7,12,10),material(i%2?a.wall:a.accent,.88));m.position.set(Math.cos(t)*r,1+Math.random()*1.8,Math.sin(t)*r);m.scale.set(.75,1.7,.75);m.castShadow=true;scene.add(m);decor.push(m);}
 for(let i=0;i<22;i++){let t=Math.random()*Math.PI*2,r=4+Math.random()*13;let m=new THREE.Mesh(new THREE.DodecahedronGeometry(.5+Math.random()*.8,1),material(i%4===0?a.accent:0x26312a,.95));m.position.set(Math.cos(t)*r,.05,Math.sin(t)*r);m.scale.y=.35;m.castShadow=true;m.receiveShadow=true;scene.add(m);decor.push(m);}
 const core=new THREE.Mesh(new THREE.SphereGeometry(2.2,24,18),material(a.wall,.42));core.position.set(0,1.2,0);core.scale.set(1,1.05,1);core.castShadow=true;scene.add(core);decor.push(core);
 const glow=new THREE.PointLight(a.accent,35,23);glow.position.set(0,4,0);scene.add(glow);decor.push(glow);
}
function actor(name,skin,isBot=false){const mesh=wormModel(skins[skin]||skins.moss,isBot?.9:1);scene.add(mesh);return {name,skin,isBot,mesh,pos:new THREE.Vector3(),yaw:Math.random()*6.28,hp:100,alive:true,fire:Math.random(),ai:Math.random()*8,weapon:0,score:0,respawn:0,hit:0};}
function spawnBot(i){let b=actor(['MUCUS MAX','SIR SLIMES','GLOOP DOG','WIGGLE.EXE','LORD LARVA','SQUELCH','NOODLE','GRUB HUB','THE SQUIRM'][i%9],Object.keys(skins)[i%6],true);b.pos.set((Math.random()-.5)*27,.2,(Math.random()-.5)*27);b.mesh.position.copy(b.pos);bots.push(b);}
function spawnPickup(){if(pickups.length>=5)return;let wi=1+Math.floor(Math.random()*3),m=new THREE.Mesh(new THREE.OctahedronGeometry(.38,1),material(weapons[wi].color,.25,.1,1.2));let p={mesh:m,weapon:wi,spin:Math.random()*5};p.pos=new THREE.Vector3((Math.random()-.5)*30,.8,(Math.random()-.5)*30);m.position.copy(p.pos);scene.add(m);pickups.push(p);}
function start(){
 $('mainMenu').classList.add('hidden');$('pauseMenu').classList.add('hidden');$('result').classList.add('hidden');$('hud').classList.remove('hidden');$('board').classList.remove('hidden');
 mode=$('mode').value;buildArena($('arena').value);player=actor('YOU',$('skin').value);player.pos.set(0,.2,12);player.mesh.position.copy(player.pos);
 score=0;frags=0;round=1;stamina=100;weaponIndex=0;ammo=weapons.map(w=>w.mag);reloadTimer=0;
 for(let i=0;i<Number($('bots').value);i++)spawnBot(i);active=true;paused=false;spawnTimer=2;clock.start();hud();document.body.requestPointerLock?.();
}
function endMatch(won=false){active=false;$('hud').classList.add('hidden');$('board').classList.add('hidden');$('result').classList.remove('hidden');$('resultTitle').textContent=won?'PIT CHAMPION':'MATCH OVER';$('resultText').textContent=`${frags} eliminations · ${score} points · ${arenas[arena].name}`;document.exitPointerLock?.();}
function pause(){if(!active)return;paused=!paused;$('pauseMenu').classList.toggle('hidden',!paused);if(paused)document.exitPointerLock?.();else document.body.requestPointerLock?.();}
function clamp(p){let r=Math.hypot(p.x,p.z);if(r>18.6){p.x*=18.6/r;p.z*=18.6/r;}p.y=.2;}
function hud(){$('hpNum').textContent=Math.max(0,Math.ceil(player?.hp||0));$('hpBar').style.width=Math.max(0,player?.hp||0)+'%';$('stNum').textContent=Math.ceil(stamina);$('stBar').style.width=stamina+'%';$('weapon').textContent=weapons[weaponIndex].name;$('ammo').textContent=ammo[weaponIndex]+' / '+weapons[weaponIndex].mag;$('frag').textContent=frags+' ELIMINATIONS';$('points').textContent=score+' SCORE';$('roundInfo').textContent=mode==='survival'?`ROUND ${round} · ${bots.filter(b=>b.alive).length} LEFT`:'FREE-FOR-ALL';}
function announce(t){$('killfeed').textContent=t;}
function reload(){if(reloadTimer>0||ammo[weaponIndex]===weapons[weaponIndex].mag)return;reloadTimer=weapons[weaponIndex].reload;announce('RELOADING…');}
function pickup(){let best=-1,d=2.2;pickups.forEach((p,i)=>{let q=p.pos.distanceTo(player.pos);if(q<d){d=q;best=i;}});if(best>=0){weaponIndex=pickups[best].weapon;ammo[weaponIndex]=weapons[weaponIndex].mag;scene.remove(pickups[best].mesh);pickups.splice(best,1);announce('PICKED UP '+weapons[weaponIndex].name);hud();}}
function fire(a,angle){let wi=a===player?weaponIndex:a.weapon,w=weapons[wi];if(a.fire>0)return;if(a===player&&ammo[wi]<=0){reload();return;}a.fire=w.rate;if(a===player)ammo[wi]--;
 const dir=new THREE.Vector3(Math.sin(angle),.015,-Math.cos(angle));const pos=a.pos.clone().add(new THREE.Vector3(0,.7,0)).addScaledVector(dir,.75);const mesh=new THREE.Mesh(new THREE.SphereGeometry(wi===1?.25:wi===3?.09:.13,12,10),material(w.color,.25,.1,.7));mesh.position.copy(pos);scene.add(mesh);shots.push({mesh,pos,vel:dir.multiplyScalar(w.speed),owner:a,damage:w.damage,life:2.4,splash:w.splash||0});
}
function damage(target,dmg,attacker){if(!target.alive)return;target.hp-=dmg;target.hit=.16;if(target===player)hud();if(target.hp<=0){target.alive=false;target.mesh.visible=false;if(attacker===player){frags++;score+=100;announce('ELIMINATED '+target.name+'  +100');}else if(target===player){announce('YOU GOT WORMED');setTimeout(()=>endMatch(false),550);}
 if(target!==player){if(mode==='survival'){target.respawn=99999;}else target.respawn=3;}}
}
function updateBot(b,dt){if(!b.alive){if(b.respawn<999&&b.respawn>0){b.respawn-=dt;if(b.respawn<=0){b.alive=true;b.hp=100;b.mesh.visible=true;b.pos.set((Math.random()-.5)*28,.2,(Math.random()-.5)*28);}}return;}
 const dx=player.pos.x-b.pos.x,dz=player.pos.z-b.pos.z,d=Math.hypot(dx,dz),want=Math.atan2(dx,-dz);let diff=Math.atan2(Math.sin(want-b.yaw),Math.cos(want-b.yaw));b.yaw+=THREE.MathUtils.clamp(diff,-dt*2.1,dt*2.1);
 let lateral=Math.sin(clock.elapsedTime*1.6+b.ai)*.45;let speed=d>8?3.5:2.1;let v=new THREE.Vector3(Math.sin(b.yaw)+Math.cos(b.yaw)*lateral,0,-Math.cos(b.yaw)+Math.sin(b.yaw)*lateral).normalize();b.pos.addScaledVector(v,speed*dt);clamp(b.pos);
 if(d<18&&Math.abs(diff)<.45&&Math.random()<dt*1.7){b.weapon=Math.random()<.14?1:0;fire(b,b.yaw);}
 b.mesh.position.copy(b.pos);b.mesh.rotation.y=b.yaw;animateWorm(b,dt);
}
function animateWorm(a,dt){a.mesh.userData.segments.forEach((s,i)=>{s.position.x=Math.sin(clock.elapsedTime*7-i*.65+a.ai)*.13*(i/9);s.position.y=.42+Math.sin(clock.elapsedTime*9-i*.7+a.ai)*.035;});}
function update(dt){
 if(!active||paused||!player)return;player.fire=Math.max(0,player.fire-dt);if(reloadTimer>0){reloadTimer-=dt;if(reloadTimer<=0){ammo[weaponIndex]=weapons[weaponIndex].mag;announce('RELOADED');}}
 let f=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0)-touchMove.y,s=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+touchMove.x;
 let sprint=(keys.ShiftLeft||keys.ShiftRight)&&stamina>0,speed=sprint?8:5.1;if(sprint&&Math.abs(f)+Math.abs(s)>0)stamina=Math.max(0,stamina-24*dt);else stamina=Math.min(100,stamina+13*dt);
 let fw=new THREE.Vector3(Math.sin(yaw),0,-Math.cos(yaw)),right=new THREE.Vector3(Math.cos(yaw),0,Math.sin(yaw));player.pos.addScaledVector(fw,f*speed*dt);player.pos.addScaledVector(right,s*speed*dt);clamp(player.pos);player.mesh.position.copy(player.pos);player.mesh.rotation.y=yaw;animateWorm(player,dt);
 bots.forEach(b=>{b.fire=Math.max(0,b.fire-dt);updateBot(b,dt);});
 if(mouseFire||touchFire||keys.Space)fire(player,yaw);
 for(let i=shots.length-1;i>=0;i--){let p=shots[i];p.life-=dt;p.pos.addScaledVector(p.vel,dt);p.mesh.position.copy(p.pos);let targets=p.owner===player?bots.filter(b=>b.alive):[player],hit=false;
  for(let t of targets){if(t.alive&&t.pos.distanceTo(p.pos)<.78){if(p.splash){for(let q of targets)if(q.pos.distanceTo(p.pos)<p.splash)damage(q,p.damage,p.owner);}else damage(t,p.damage,p.owner);hit=true;break;}}
  if(p.life<=0||hit||Math.hypot(p.pos.x,p.pos.z)>22){scene.remove(p.mesh);shots.splice(i,1);}
 }
 pickups.forEach(p=>{p.spin+=dt;p.mesh.rotation.y+=dt*1.7;p.mesh.position.y=.8+Math.sin(p.spin*2)*.12;});
 spawnTimer-=dt;if(spawnTimer<=0){spawnPickup();spawnTimer=mode==='survival'?4:7;}
 if(mode==='survival'&&bots.every(b=>!b.alive&&b.respawn>90000)){round++;for(let i=0;i<Math.min(3+round,10);i++)spawnBot(i);announce('ROUND '+round+' — MORE GRUBS!');}
 let target=player.pos.clone().add(new THREE.Vector3(0,1,0)),dist=6.7,h=Math.cos(pitch)*dist;
 let desired=target.clone().add(new THREE.Vector3(-Math.sin(yaw)*h,2+Math.sin(pitch)*dist,Math.cos(yaw)*h));camera.position.lerp(desired,1-Math.pow(.001,dt));camera.lookAt(target);
 $('board').innerHTML='<b>LIVE PIT</b><br>'+[['YOU',score],...bots.map(b=>[b.name,b.score])].sort((a,b)=>b[1]-a[1]).map((v,i)=>`${i+1}. ${v[0]} <span style="color:#c8ff39;float:right">${v[1]}</span>`).join('<br>');
 hud();
}
addEventListener('keydown',e=>{keys[e.code]=true;if(e.code==='Escape'&&active)pause();if(e.code==='KeyE')pickup();if(e.code==='KeyR')reload();if(e.code.startsWith('Digit')){let n=Number(e.code.slice(5))-1;if(n>=0&&n<4){weaponIndex=n;hud();}}});
addEventListener('keyup',e=>keys[e.code]=false);
document.addEventListener('mousemove',e=>{if(document.pointerLockElement===document.body&&active&&!paused){yaw-=e.movementX*.0028;pitch=THREE.MathUtils.clamp(pitch-e.movementY*.002,-.2,.95);}});
renderer.domElement.addEventListener('click',()=>{if(active&&!paused&&!isTouch)document.body.requestPointerLock?.();});
renderer.domElement.addEventListener('mousedown',e=>{if(e.button===0)mouseFire=true;});addEventListener('mouseup',()=>mouseFire=false);
const stick=$('stick'),nub=$('nub');stick.addEventListener('pointerdown',e=>{stick.setPointerCapture(e.pointerId);touchMove.sx=e.clientX;touchMove.sy=e.clientY;});stick.addEventListener('pointermove',e=>{if(touchMove.sx!==undefined){let dx=e.clientX-touchMove.sx,dy=e.clientY-touchMove.sy,l=Math.hypot(dx,dy),v=Math.min(1,l/48);touchMove.x=dx/(l||1)*v;touchMove.y=dy/(l||1)*v;nub.style.transform=`translate(${touchMove.x*35}px,${touchMove.y*35}px)`;}});stick.addEventListener('pointerup',()=>{touchMove={x:0,y:0};nub.style.transform='';});
$('fire').addEventListener('pointerdown',e=>{touchFire=true;$('fire').setPointerCapture(e.pointerId);});$('fire').addEventListener('pointerup',()=>touchFire=false);$('reloadTouch').onclick=reload;
renderer.domElement.addEventListener('pointerdown',e=>{if(isTouch&&e.clientX>innerWidth*.4)lookTouch={x:e.clientX,y:e.clientY};});renderer.domElement.addEventListener('pointermove',e=>{if(lookTouch){yaw-=(e.clientX-lookTouch.x)*.008;pitch=THREE.MathUtils.clamp(pitch-(e.clientY-lookTouch.y)*.003,-.2,.95);lookTouch={x:e.clientX,y:e.clientY};}});renderer.domElement.addEventListener('pointerup',()=>lookTouch=null);
$('start').onclick=start;$('resume').onclick=pause;$('quit').onclick=()=>{active=false;$('hud').classList.add('hidden');$('pauseMenu').classList.add('hidden');$('board').classList.add('hidden');$('mainMenu').classList.remove('hidden');document.exitPointerLock?.();};$('rematch').onclick=start;$('menuBtn').onclick=()=>$('quit').click();$('controlsBtn').onclick=()=>$('controlsHelp').classList.toggle('hidden');
function loop(){requestAnimationFrame(loop);let dt=Math.min(clock.getDelta(),.04);update(dt);renderer.render(scene,camera);}loop();
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
