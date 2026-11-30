// Optional tiny WebSocket relay for online rooms. Run with: npm install && npm start
const WebSocket=require('ws'),server=new WebSocket.Server({port:2567});
const rooms=new Map();let nextId=1;
server.on('connection',ws=>{ws.id=String(nextId++);ws.room=null;ws.player=null;
 ws.on('message',raw=>{let m;try{m=JSON.parse(raw)}catch{return}
  if(m.type==='join'){ws.room=String(m.room||'PUBLIC').slice(0,12);ws.player={id:ws.id,name:String(m.name||'WORM').slice(0,16),x:0,z:0,yaw:0,score:0};if(!rooms.has(ws.room))rooms.set(ws.room,new Set());rooms.get(ws.room).add(ws);ws.send(JSON.stringify({type:'welcome',id:ws.id}));}
  if(m.type==='state'&&ws.player){for(const k of ['x','z','yaw','score'])if(Number.isFinite(m[k]))ws.player[k]=m[k];}
 });
 ws.on('close',()=>{if(ws.room&&rooms.has(ws.room)){rooms.get(ws.room).delete(ws);if(!rooms.get(ws.room).size)rooms.delete(ws.room);}});
});
setInterval(()=>{for(const [room,clients] of rooms){const players=[...clients].filter(c=>c.player).map(c=>c.player);const packet=JSON.stringify({type:'state',players});for(const c of clients)if(c.readyState===WebSocket.OPEN)c.send(packet);}},80);
console.log('WORM WARS relay listening on ws://localhost:2567');
