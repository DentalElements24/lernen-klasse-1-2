// Minispiele als Belohnung. Jedes Spiel: run(box, done) startet es in box und ruft done(punkte) am Ende auf.
// run gibt eine Stopp-Funktion zurück (wird beim Verlassen der Seite aufgerufen).
(function(){
const R = (a,b) => a + Math.random()*(b-a);
const W = 360, H = 480;

function makeCanvas(box){
  const cv = document.createElement("canvas"), dpr = Math.min(2, window.devicePixelRatio || 1);
  cv.width = W*dpr; cv.height = H*dpr;
  cv.style.cssText = "display:block;width:100%;max-width:min(440px,calc((100dvh - 200px)*0.75));margin:0 auto;border-radius:16px;touch-action:none;background:#fff";
  box.appendChild(cv); const ctx = cv.getContext("2d"); ctx.scale(dpr, dpr);
  const pos = e => { const r = cv.getBoundingClientRect(); return {x:(e.clientX-r.left)*W/r.width, y:(e.clientY-r.top)*H/r.height}; };
  return {cv, ctx, pos};
}
function loop(step){
  let last = performance.now(), on = true;
  const f = t => { if (!on) return; const dt = Math.min(0.05, (t-last)/1000); last = t; step(dt); requestAnimationFrame(f); };
  requestAnimationFrame(f); return () => on = false;
}
function hud(ctx, left, right){
  ctx.fillStyle = "rgba(255,255,255,.85)"; ctx.fillRect(0,0,W,40);
  ctx.fillStyle = "#22252b"; ctx.font = "bold 20px Segoe UI, system-ui, sans-serif"; ctx.textBaseline = "middle";
  ctx.textAlign = "left"; ctx.fillText(left, 12, 20); ctx.textAlign = "right"; ctx.fillText(right, W-12, 20);
}
const emo = (ctx, e, x, y, size) => { ctx.font = `${size}px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(e, x, y); };

// ---------- 1. Ballons platzen ----------
function ballons(box, done){
  const {cv, ctx, pos} = makeCanvas(box);
  const COL = ["#ff5a5a","#ffb020","#3fb950","#2f6fde","#a855f7","#ff7ac6"];
  let t = 60, score = 0, spawn = 0, list = [], pops = [], over = false;
  cv.addEventListener("pointerdown", e => { if (over) return; const p = pos(e);
    for (let i = list.length-1; i >= 0; i--){ const b = list[i]; if ((p.x-b.x)**2/(b.r**2) + (p.y-b.y)**2/((b.r*1.2)**2) < 1.2){
      score += b.gold ? 5 : 1; pops.push({x:b.x, y:b.y, t:0, c:b.c, txt: b.gold ? "+5" : "+1"}); list.splice(i,1); break; } } });
  const stop = loop(dt => {
    if (!over){ t -= dt; if (t <= 0){ over = true; stop(); done(score); return; } }
    spawn -= dt; if (spawn <= 0){ spawn = Math.max(0.35, 0.8 - (60-t)/120); const gold = Math.random() < .08;
      list.push({x:R(30,W-30), y:H+40, r: gold ? 24 : R(24,34), vy: R(60,100) + (60-t)*2.5, c: gold ? "#f2c94c" : COL[Math.floor(Math.random()*COL.length)], gold, w:R(0,6)}); }
    for (const b of list){ b.y -= b.vy*dt; b.w += dt*2; }
    list = list.filter(b => b.y > -60);
    const g = ctx.createLinearGradient(0,0,0,H); g.addColorStop(0,"#bfe3ff"); g.addColorStop(1,"#eaf6ff"); ctx.fillStyle = g; ctx.fillRect(0,0,W,H);
    for (const b of list){ const x = b.x + Math.sin(b.w)*6;
      ctx.strokeStyle = "#888"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x, b.y+b.r*1.2); ctx.quadraticCurveTo(x+8, b.y+b.r*1.9, x, b.y+b.r*2.6); ctx.stroke();
      ctx.fillStyle = b.c; ctx.beginPath(); ctx.ellipse(x, b.y, b.r, b.r*1.2, 0, 0, 7); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,.45)"; ctx.beginPath(); ctx.ellipse(x-b.r*.35, b.y-b.r*.45, b.r*.22, b.r*.35, -.5, 0, 7); ctx.fill();
      if (b.gold) emo(ctx, "⭐", x, b.y, 22); }
    for (const p of pops){ p.t += dt; ctx.globalAlpha = Math.max(0, 1-p.t*2); ctx.fillStyle = p.c; ctx.font = "bold 22px Segoe UI, sans-serif"; ctx.textAlign = "center"; ctx.fillText(p.txt, p.x, p.y - p.t*60); ctx.globalAlpha = 1; }
    pops = pops.filter(p => p.t < .5);
    hud(ctx, `🎈 ${score}`, `⏱ ${Math.ceil(Math.max(0,t))}`);
  });
  return stop;
}

// ---------- 2. Tier-Memory ----------
function memory(box, done){
  const E = ["🐶","🐱","🦊","🐸","🐵","🦁","🐼","🐯","🐷","🐰","🦉","🐢"].sort(() => Math.random()-.5).slice(0,8);
  const cards = [...E, ...E].sort(() => Math.random()-.5);
  let open = [], found = 0, moves = 0, lock = false;
  box.insertAdjacentHTML("beforeend", `<div style="text-align:center;font-size:20px;font-weight:700;margin-bottom:10px" id="memhud">Züge: 0</div>
    <div id="mem" style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;max-width:440px;margin:0 auto">${cards.map((c,i) =>
    `<button data-i="${i}" style="aspect-ratio:1;font-size:40px;border:0;border-radius:14px;background:#2f6fde;color:#fff;cursor:pointer">❓</button>`).join("")}</div>`);
  const grid = box.querySelector("#mem"), hudEl = box.querySelector("#memhud");
  grid.onclick = e => { const b = e.target.closest("[data-i]"); if (!b || lock || b.dataset.done || open.includes(b)) return;
    b.textContent = cards[b.dataset.i]; b.style.background = "#fff3dc"; open.push(b);
    if (open.length === 2){ moves++; hudEl.textContent = "Züge: " + moves; lock = true;
      const [a, c] = open;
      if (cards[a.dataset.i] === cards[c.dataset.i]){ a.dataset.done = c.dataset.done = 1; a.style.background = c.style.background = "#d8f5e1"; open = []; lock = false; found++;
        if (found === 8) setTimeout(() => done(Math.max(1, 30 - moves)), 600); }
      else setTimeout(() => { for (const x of open){ x.textContent = "❓"; x.style.background = "#2f6fde"; } open = []; lock = false; }, 800); } };
  return () => {};
}

// ---------- 3. Raupe ----------
function raupe(box, done){
  const {cv, ctx} = makeCanvas(box);
  const C = 30, COLS = W/C, ROWS = (H-40)/C;
  let body = [{x:5,y:7},{x:4,y:7},{x:3,y:7}], dir = {x:1,y:0}, nextDir = dir, apple = null, score = 0, acc = 0, speed = .2, over = false;
  const place = () => { do { apple = {x:Math.floor(Math.random()*COLS), y:Math.floor(Math.random()*ROWS)}; } while (body.some(b => b.x===apple.x && b.y===apple.y)); };
  place();
  const turn = d => { if (d.x !== -dir.x || d.y !== -dir.y) nextDir = d; };
  const DIRS = {ArrowUp:{x:0,y:-1}, ArrowDown:{x:0,y:1}, ArrowLeft:{x:-1,y:0}, ArrowRight:{x:1,y:0}};
  const key = e => { if (DIRS[e.key]){ e.preventDefault(); turn(DIRS[e.key]); } };
  addEventListener("keydown", key);
  let sx = 0, sy = 0;
  cv.addEventListener("pointerdown", e => { sx = e.clientX; sy = e.clientY; });
  cv.addEventListener("pointerup", e => { const dx = e.clientX-sx, dy = e.clientY-sy; if (Math.max(Math.abs(dx),Math.abs(dy)) < 20) return;
    turn(Math.abs(dx) > Math.abs(dy) ? {x:Math.sign(dx), y:0} : {x:0, y:Math.sign(dy)}); });
  box.insertAdjacentHTML("beforeend", `<div style="display:grid;grid-template-columns:repeat(3,72px);gap:6px;justify-content:center;margin-top:10px">
    <span></span><button data-d="ArrowUp">⬆️</button><span></span><button data-d="ArrowLeft">⬅️</button><button data-d="ArrowDown">⬇️</button><button data-d="ArrowRight">➡️</button></div>`);
  box.querySelectorAll("[data-d]").forEach(b => { b.style.cssText = "font-size:30px;height:64px;border-radius:14px;border:2px solid #f0e2cc;background:#fff;cursor:pointer"; b.onpointerdown = e => { e.preventDefault(); turn(DIRS[b.dataset.d]); }; });
  const stop = loop(dt => {
    if (over) return;
    acc += dt;
    if (acc >= speed){ acc = 0; dir = nextDir;
      const h = {x: body[0].x + dir.x, y: body[0].y + dir.y};
      if (h.x < 0 || h.y < 0 || h.x >= COLS || h.y >= ROWS || body.some(b => b.x===h.x && b.y===h.y)){ over = true; stop(); removeEventListener("keydown", key); setTimeout(() => done(score), 500); }
      else { body.unshift(h); if (h.x===apple.x && h.y===apple.y){ score++; speed = Math.max(.1, speed - .006); place(); } else body.pop(); } }
    ctx.fillStyle = "#e8f7e4"; ctx.fillRect(0,0,W,H);
    for (let x=0;x<COLS;x++) for (let y=0;y<ROWS;y++) if ((x+y)%2){ ctx.fillStyle = "#dcf1d6"; ctx.fillRect(x*C, 40+y*C, C, C); }
    emo(ctx, "🍎", apple.x*C+C/2, 40+apple.y*C+C/2+1, 24);
    body.forEach((b,i) => { ctx.fillStyle = i ? (i%2 ? "#5cc96b" : "#4ab85a") : "#2f9e44"; ctx.beginPath(); ctx.arc(b.x*C+C/2, 40+b.y*C+C/2, C/2-1, 0, 7); ctx.fill(); });
    const hd = body[0]; ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(hd.x*C+C/2-5+dir.x*4, 40+hd.y*C+C/2-4+dir.y*4, 4, 0, 7); ctx.arc(hd.x*C+C/2+5+dir.x*4, 40+hd.y*C+C/2-4+dir.y*4, 4, 0, 7); ctx.fill();
    hud(ctx, `🍎 ${score}`, over ? "Aua!" : "Wische oder Pfeile");
  });
  return () => { stop(); removeEventListener("keydown", key); };
}

// ---------- 4. Raketenflug ----------
function rakete(box, done){
  const {cv, ctx, pos} = makeCanvas(box);
  let x = W/2, target = W/2, t = 60, lives = 3, score = 0, items = [], spawn = 0, hit = 0, over = false;
  const stars = Array.from({length:50}, () => ({x:R(0,W), y:R(0,H), s:R(.5,2)}));
  const move = e => { target = pos(e).x; };
  cv.addEventListener("pointerdown", move); cv.addEventListener("pointermove", e => { if (e.buttons || e.pointerType !== "mouse") move(e); else target = pos(e).x; });
  const keys = {}; const kd = e => { keys[e.key] = e.type === "keydown"; }; addEventListener("keydown", kd); addEventListener("keyup", kd);
  const stop = loop(dt => {
    if (!over){ t -= dt; if (t <= 0 || lives <= 0){ over = true; stop(); removeEventListener("keydown", kd); removeEventListener("keyup", kd); setTimeout(() => done(score), 400); } }
    if (keys.ArrowLeft) target = x - 30; if (keys.ArrowRight) target = x + 30;
    target = Math.max(24, Math.min(W-24, target)); x += (target - x) * Math.min(1, dt*10);
    spawn -= dt; if (spawn <= 0){ spawn = Math.max(.35, .9 - (60-t)/100); const star = Math.random() < .45; items.push({x:R(20,W-20), y:-20, v:R(130,190)+(60-t)*3, star, r: star ? 16 : R(16,26)}); }
    for (const it of items) it.y += it.v*dt;
    for (const it of items) if (!it.gone && Math.abs(it.x-x) < it.r+16 && Math.abs(it.y-(H-60)) < it.r+22){ it.gone = true; if (it.star) score++; else { lives--; hit = .4; } }
    items = items.filter(it => !it.gone && it.y < H+30);
    hit = Math.max(0, hit-dt);
    ctx.fillStyle = "#0d1b3e"; ctx.fillRect(0,0,W,H);
    ctx.fillStyle = "#fff"; for (const s of stars){ s.y += s.s*40*dt; if (s.y > H) s.y = 0; ctx.fillRect(s.x, s.y, s.s, s.s); }
    for (const it of items){ if (it.star) emo(ctx, "⭐", it.x, it.y, 28); else { ctx.fillStyle = "#8a7a6b"; ctx.beginPath(); ctx.arc(it.x, it.y, it.r, 0, 7); ctx.fill(); ctx.fillStyle = "#6e6156"; ctx.beginPath(); ctx.arc(it.x-it.r*.3, it.y-it.r*.2, it.r*.3, 0, 7); ctx.fill(); } }
    if (!(hit > 0 && Math.floor(hit*20)%2)) emo(ctx, "🚀", x, H-60, 44);
    hud(ctx, `⭐ ${score}   ${"❤️".repeat(Math.max(0,lives))}`, `⏱ ${Math.ceil(Math.max(0,t))}`);
  });
  return () => { stop(); removeEventListener("keydown", kd); removeEventListener("keyup", kd); };
}

window.SPIELE = [
  {id:"ballons", ic:"🎈", name:"Ballons platzen", need:1, info:"Tippe so viele Ballons an wie möglich. Goldene geben 5 Punkte.", run:ballons},
  {id:"memory", ic:"🃏", name:"Tier-Memory", need:3, info:"Finde alle Tierpaare mit möglichst wenigen Zügen.", run:memory},
  {id:"raupe", ic:"🐛", name:"Hungrige Raupe", need:6, info:"Lenke die Raupe zu den Äpfeln. Nicht gegen den Rand oder dich selbst!", run:raupe},
  {id:"rakete", ic:"🚀", name:"Raketenflug", need:10, info:"Sammle Sterne und weiche den Steinen aus. Du hast 3 Leben.", run:rakete}
];
})();
