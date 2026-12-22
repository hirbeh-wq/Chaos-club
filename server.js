const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const crypto = require("crypto");

const app = express();
const server = http.createServer(app);
const io = new Server(server);
app.use(express.static("public"));

const rooms = new Map();
const MAX_PLAYERS = 12;
const ARENA = { w: 900, h: 560 };
const COLORS = ["#ff4d8d","#42d9ff","#ffe05d","#a78bfa","#68e1a1","#ff9852","#f472b6","#7dd3fc","#c4f05c","#fb7185","#c084fc","#2dd4bf"];

function code() { return crypto.randomBytes(3).toString("hex").toUpperCase(); }
function roomFor(id) { for (const r of rooms.values()) if (r.players.has(id)) return r; }
function publicRooms() { return [...rooms.values()].filter(r => !r.private && r.players.size < MAX_PLAYERS && !r.started); }
function snapshot(r) {
  return { code:r.code, started:r.started, round:r.round, players:[...r.players.values()].map(p => ({id:p.id,name:p.name,x:p.x,y:p.y,color:p.color,alive:p.alive,score:p.score})), arena:ARENA };
}
function emitRoom(r) { io.to(r.code).emit("state", snapshot(r)); }
function makeRoom(isPrivate=false) {
  let c; do { c=code(); } while(rooms.has(c));
  const r={code:c,private:isPrivate,players:new Map(),started:false,round:0,interval:null,hazard:0};
  rooms.set(c,r); return r;
}
function addPlayer(r,socket,name) {
  if(r.players.size>=MAX_PLAYERS) return false;
  const idx=r.players.size;
  r.players.set(socket.id,{id:socket.id,name:String(name||"Player").slice(0,16),x:100+Math.random()*700,y:100+Math.random()*360,color:COLORS[idx%COLORS.length],alive:true,score:0,lastMove:Date.now()});
  socket.join(r.code); socket.data.room=r.code; emitRoom(r); return true;
}
function startGame(r) {
  if(r.started || r.players.size<2) return;
  r.started=true; r.round=1; r.hazard=0;
  for(const p of r.players.values()){p.alive=true;p.x=100+Math.random()*700;p.y=100+Math.random()*360;}
  emitRoom(r);
  r.interval=setInterval(()=>{
    if(!r.started) return;
    r.hazard=(r.hazard+1)%4;
    // Shrinking safe zone; players outside take damage/eliminate.
    const margin=Math.min(190,25+r.round*22);
    for(const p of r.players.values()){
      if(!p.alive) continue;
      const safe=p.x>margin && p.x<ARENA.w-margin && p.y>margin && p.y<ARENA.h-margin;
      if(!safe && Math.random()<0.45) {p.alive=false; io.to(r.code).emit("toast",`${p.name} got swallowed by the chaos!`);}
    }
    const alive=[...r.players.values()].filter(p=>p.alive);
    if(alive.length<=1 || r.round>=5){
      r.started=false; clearInterval(r.interval); r.interval=null;
      if(alive[0]) alive[0].score+=100;
      io.to(r.code).emit("roundEnd",{winner:alive[0]?.name||null,round:r.round});
    } else { r.round++; }
    emitRoom(r);
  },12000);
}
io.on("connection", socket=>{
  socket.emit("hello",{maxPlayers:MAX_PLAYERS});
  socket.on("createRoom",({name,privateRoom},cb={})=>{
    const r=makeRoom(!!privateRoom); addPlayer(r,socket,name); cb({ok:true,code:r.code}); emitRoom(r);
  });
  socket.on("joinRoom",({name,code:c},cb={})=>{
    const r=rooms.get(String(c||"").toUpperCase());
    if(!r) return cb({ok:false,error:"Room not found."});
    if(r.started) return cb({ok:false,error:"Game already running."});
    if(!addPlayer(r,socket,name)) return cb({ok:false,error:"Room is full."});
    cb({ok:true,code:r.code}); emitRoom(r);
  });
  socket.on("quickPlay",({name},cb={})=>{
    let r=publicRooms()[0]; if(!r) r=makeRoom(false);
    addPlayer(r,socket,name); cb({ok:true,code:r.code}); emitRoom(r);
  });
  socket.on("startGame",()=>{
    const r=roomFor(socket.id); if(r) startGame(r);
  });
  socket.on("move",({dx,dy})=>{
    const r=roomFor(socket.id); if(!r||!r.started) return;
    const p=r.players.get(socket.id); if(!p||!p.alive) return;
    const speed=5;
    p.x=Math.max(12,Math.min(ARENA.w-12,p.x+Math.max(-1,Math.min(1,dx))*speed));
    p.y=Math.max(12,Math.min(ARENA.h-12,p.y+Math.max(-1,Math.min(1,dy))*speed));
    p.lastMove=Date.now();
    emitRoom(r);
  });
  socket.on("disconnect",()=>{
    const r=roomFor(socket.id); if(!r) return;
    r.players.delete(socket.id); emitRoom(r);
    if(r.players.size===0){if(r.interval)clearInterval(r.interval);rooms.delete(r.code);}
  });
});
const port=process.env.PORT||3000;
server.listen(port,()=>console.log(`CHAOS CLUB running on http://localhost:${port}`));