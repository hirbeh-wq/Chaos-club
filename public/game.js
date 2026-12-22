const socket=io();const $=id=>document.getElementById(id);let myId=null,roomCode=null,state=null,keys={},lastMove=0,toastTimer;
const canvas=$("arena"),ctx=canvas.getContext("2d");
socket.on("connect",()=>myId=socket.id);
socket.on("state",s=>{state=s;render();});
socket.on("toast",msg=>{const t=$("toast");t.textContent=msg;t.style.opacity=1;clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.style.opacity=0,2200);});
socket.on("roundEnd",r=>{$("winner").textContent=r.winner?`🏆 ${r.winner} WINS!`:"NO SURVIVORS";$("resultText").textContent=`Round ${r.round} complete. The arena has spoken.`;$("result").classList.remove("hidden");});
function playerName(){return $("name").value.trim()||"PLAYER";}
function enter(res){if(!res.ok){alert(res.error);return;}roomCode=res.code;$("lobby").classList.add("hidden");$("result").classList.add("hidden");$("game").classList.remove("hidden");$("roomLabel").textContent=`ROOM ${roomCode}`;}
$("quick").onclick=()=>socket.emit("quickPlay",{name:playerName()},enter);
$("create").onclick=()=>socket.emit("createRoom",{name:playerName(),privateRoom:true},enter);
$("join").onclick=()=>socket.emit("joinRoom",{name:playerName(),code:$("roomCode").value},enter);
$("start").onclick=()=>socket.emit("startGame");$("again").onclick=()=>location.reload();
window.addEventListener("keydown",e=>{const k=e.key.toLowerCase();if(["arrowup","arrowdown","arrowleft","arrowright"," "].includes(k))e.preventDefault();keys[k]=true;});
window.addEventListener("keyup",e=>keys[e.key.toLowerCase()]=false);
const dirKeys={up:"w",down:"s",left:"a",right:"d"};
document.querySelectorAll("[data-dir]").forEach(btn=>{
 const dir=btn.dataset.dir,key=dirKeys[dir];
 const on=e=>{e.preventDefault();keys[key]=true;btn.classList.add("active");};
 const off=e=>{e.preventDefault();keys[key]=false;btn.classList.remove("active");};
 btn.addEventListener("pointerdown",on);btn.addEventListener("pointerup",off);btn.addEventListener("pointercancel",off);btn.addEventListener("pointerleave",off);
});
function movement(){if(!state?.started)return;let dx=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0);let dy=(keys.s||keys.arrowdown?1:0)-(keys.w||keys.arrowup?1:0);if((dx||dy)&&Date.now()-lastMove>35){socket.emit("move",{dx,dy});lastMove=Date.now();}}
setInterval(movement,20);
function render(){if(!state)return;$("status").textContent=state.started?`Round ${state.round} · SURVIVE`:`${state.players.length} player(s) · ${state.players.length<2?"Need 2 to start":"Ready to launch"}`;$("start").disabled=state.started||state.players.length<2;$("roster").innerHTML=state.players.map(p=>`<li style="color:${p.color}">${p.name}${p.alive?"":" — OUT"}${p.id===myId?" (YOU)":""}</li>`).join("");draw();}
function draw(){const w=canvas.width,h=canvas.height;ctx.clearRect(0,0,w,h);ctx.fillStyle="#14111d";ctx.fillRect(0,0,w,h);ctx.strokeStyle="#292034";for(let x=0;x<w;x+=40){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,h);ctx.stroke();}for(let y=0;y<h;y+=40){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke();}const margin=state.started?Math.min(190,25+(state.round||1)*22):25;ctx.fillStyle="rgba(242,61,137,.10)";ctx.fillRect(0,0,w,margin);ctx.fillRect(0,h-margin,w,margin);ctx.fillRect(0,margin,margin,h-2*margin);ctx.fillRect(w-margin,margin,margin,h-2*margin);ctx.strokeStyle="#d65cf4";ctx.setLineDash([10,8]);ctx.lineWidth=3;ctx.strokeRect(margin,margin,w-2*margin,h-2*margin);ctx.setLineDash([]);for(const p of state.players){if(!p.alive)continue;ctx.shadowColor=p.color;ctx.shadowBlur=18;ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(p.x,p.y,13,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;ctx.fillStyle="#fff";ctx.font="bold 12px Space Grotesk";ctx.textAlign="center";ctx.fillText(p.name+(p.id===myId?" ★":""),p.x,p.y-21);}if(!state.started){ctx.fillStyle="#fff";ctx.textAlign="center";ctx.font="bold 24px Space Grotesk";ctx.fillText(state.players.length<2?"WAITING FOR MORE CHAOS":"PRESS START CHAOS",w/2,h/2);}}
