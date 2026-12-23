'use strict';

const canvas = document.getElementById('world');
const ctx = canvas.getContext('2d');
const $ = id => document.getElementById(id);
const map = [
  '1111111111111111',
  '1000000000000001',
  '1000110000010001',
  '1000000000010001',
  '1010001100000001',
  '1000000000110001',
  '1000100000000001',
  '1000100110000101',
  '1000000000000101',
  '1011000011000001',
  '1000000000000001',
  '1111111111111111'
];
const spawns = [[13.5, 1.5], [12.5, 4.5], [9.5, 8.5], [3.5, 9.5], [7.5, 3.5], [13.5, 10.5]];
const FOV = Math.PI / 3;
const keys = new Set();
const player = { x: 2.5, y: 2.5, angle: 0, health: 100, ammo: 12 };
let enemies = [], wave = 0, playing = false, shooting = false, reloadUntil = 0;
let lastShot = 0, flashUntil = 0, damageUntil = 0, messageUntil = 0, nextWaveAt = 0;
let lastTime = 0, moveX = 0, moveY = 0, movePointer = null, lookPointer = null, lookLast = 0;
let depth = [];

function resize() {
  const ratio = innerWidth / innerHeight;
  canvas.width = Math.min(640, Math.max(320, Math.round(320 * ratio)));
  canvas.height = Math.round(canvas.width / ratio);
}
window.addEventListener('resize', resize);
resize();

function wall(x, y) {
  const row = map[Math.floor(y)];
  return !row || row[Math.floor(x)] !== '0';
}
function canMove(x, y) {
  const r = .18;
  return !wall(x - r, y - r) && !wall(x + r, y - r) && !wall(x - r, y + r) && !wall(x + r, y + r);
}
function move(entity, dx, dy) {
  if (canMove(entity.x + dx, entity.y)) entity.x += dx;
  if (canMove(entity.x, entity.y + dy)) entity.y += dy;
}
function ray(angle, max = 24) {
  const dx = Math.cos(angle), dy = Math.sin(angle);
  let x = Math.floor(player.x), y = Math.floor(player.y);
  const deltaX = Math.abs(1 / (dx || 1e-10)), deltaY = Math.abs(1 / (dy || 1e-10));
  const sx = dx < 0 ? -1 : 1, sy = dy < 0 ? -1 : 1;
  let sideX = (dx < 0 ? player.x - x : x + 1 - player.x) * deltaX;
  let sideY = (dy < 0 ? player.y - y : y + 1 - player.y) * deltaY;
  let distance = 0, side = 0;
  while (distance < max) {
    if (sideX < sideY) { distance = sideX; sideX += deltaX; x += sx; side = 0; }
    else { distance = sideY; sideY += deltaY; y += sy; side = 1; }
    if (wall(x, y)) break;
  }
  return { distance: Math.min(distance, max), side, x, y };
}
function say(text, duration = 1800) {
  $('message').textContent = text;
  messageUntil = performance.now() + duration;
}
function hud() {
  $('health').textContent = Math.ceil(player.health);
  $('health-bar').style.width = `${Math.max(0, player.health)}%`;
  $('ammo').textContent = player.ammo;
  $('wave').textContent = String(wave).padStart(2, '0');
  $('remaining').textContent = `${enemies.length} MINACCE`;
}
function startWave() {
  wave++;
  const count = Math.min(3 + wave, 12);
  enemies = Array.from({ length: count }, (_, i) => {
    const candidates = spawns.filter(p => Math.hypot(p[0] - player.x, p[1] - player.y) > 3);
    const spawn = candidates[i % candidates.length];
    return { x: spawn[0] + (i % 2) * .16, y: spawn[1] + (i % 3) * .12, health: 2 + Math.floor((wave - 1) / 3), attack: 0, hurt: 0 };
  });
  if (wave > 1) player.health = Math.min(100, player.health + 20);
  say(`ONDATA ${String(wave).padStart(2, '0')}`);
  hud();
}
function startGame() {
  Object.assign(player, { x: 2.5, y: 2.5, angle: 0, health: 100, ammo: 12 });
  wave = 0; enemies = []; nextWaveAt = 0; reloadUntil = 0; lastShot = 0;
  keys.clear(); shooting = false; moveX = 0; moveY = 0;
  playing = true;
  $('overlay').hidden = true;
  $('hud').hidden = false;
  startWave();
}
function reload(now) {
  if (!playing || reloadUntil || player.ammo === 12) return;
  reloadUntil = now + 1100;
  say('RICARICA...', 1100);
}
function shoot(now) {
  if (!playing || reloadUntil || now - lastShot < 260) return;
  if (!player.ammo) { reload(now); return; }
  lastShot = now; flashUntil = now + 80; player.ammo--;
  const target = enemies.map(enemy => {
    const dx = enemy.x - player.x, dy = enemy.y - player.y;
    const distance = Math.hypot(dx, dy);
    const angle = Math.atan2(Math.sin(Math.atan2(dy, dx) - player.angle), Math.cos(Math.atan2(dy, dx) - player.angle));
    return { enemy, distance, angle };
  }).filter(item => Math.abs(item.angle) < Math.atan2(.32, item.distance) && item.distance < ray(player.angle + item.angle).distance)
    .sort((a, b) => a.distance - b.distance)[0];
  if (target) {
    target.enemy.health--;
    target.enemy.hurt = now + 140;
    if (target.enemy.health <= 0) {
      enemies = enemies.filter(enemy => enemy !== target.enemy);
      if (!enemies.length) { nextWaveAt = now + 2500; say('AREA SICURA  •  +20 INTEGRITÀ', 2400); }
    }
  }
  hud();
}
function endGame() {
  playing = false;
  shooting = false;
  $('hud').hidden = true;
  $('overlay').hidden = false;
  if (document.pointerLockElement === canvas) document.exitPointerLock();
  $('overlay').querySelector('.eyebrow').textContent = '◈  FINE DELLA CORSA';
  $('overlay').querySelector('h1').innerHTML = 'LA FRONTIERA<br><b>RESISTE.</b>';
  $('overlay').querySelector('.tagline').textContent = `SEI ARRIVATO ALL'ONDATA ${wave}.`;
  $('start').innerHTML = 'RIPROVA <span>→</span>';
}
function update(now, dt) {
  if (!playing) return;
  if (messageUntil && now > messageUntil) { $('message').textContent = ''; messageUntil = 0; }
  if (reloadUntil && now >= reloadUntil) { player.ammo = 12; reloadUntil = 0; hud(); }
  if (nextWaveAt && now >= nextWaveAt) { nextWaveAt = 0; startWave(); }
  if (shooting || keys.has(' ')) shoot(now);
  const forward = (keys.has('w') ? 1 : 0) - (keys.has('s') ? 1 : 0) - moveY;
  const strafe = (keys.has('d') ? 1 : 0) - (keys.has('a') ? 1 : 0) + moveX;
  const magnitude = Math.max(1, Math.hypot(forward, strafe));
  const speed = 2.5 * dt / magnitude;
  move(player, (Math.cos(player.angle) * forward - Math.sin(player.angle) * strafe) * speed,
    (Math.sin(player.angle) * forward + Math.cos(player.angle) * strafe) * speed);
  player.angle += ((keys.has('arrowright') ? 1 : 0) - (keys.has('arrowleft') ? 1 : 0)) * dt * 2;
  for (const enemy of enemies) {
    const dx = player.x - enemy.x, dy = player.y - enemy.y, distance = Math.hypot(dx, dy);
    if (distance > .8) move(enemy, dx / distance * dt * (.55 + Math.min(wave, 8) * .045), dy / distance * dt * (.55 + Math.min(wave, 8) * .045));
    else if (now > enemy.attack) {
      enemy.attack = now + 950;
      player.health = Math.max(0, player.health - 8);
      damageUntil = now + 180;
      hud();
      if (!player.health) { endGame(); break; }
    }
  }
}
function render(now) {
  const w = canvas.width, h = canvas.height, horizon = h * .49;
  const sky = ctx.createLinearGradient(0, 0, 0, horizon);
  sky.addColorStop(0, '#38515a'); sky.addColorStop(1, '#d7a268');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, w, horizon);
  ctx.fillStyle = '#e5bd7c'; ctx.beginPath(); ctx.arc(w * .77, horizon * .38, h * .075, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5d6052'; ctx.beginPath(); ctx.moveTo(0, horizon);
  for (let x = 0; x <= w + 20; x += 20) ctx.lineTo(x, horizon - (Math.sin(x * .027 + player.angle * 1.4) + 1) * h * .035 - (Math.sin(x * .063) + 1) * h * .025);
  ctx.lineTo(w, horizon); ctx.fill();
  const ground = ctx.createLinearGradient(0, horizon, 0, h);
  ground.addColorStop(0, '#a67e56'); ground.addColorStop(1, '#514433');
  ctx.fillStyle = ground; ctx.fillRect(0, horizon, w, h - horizon);
  const strip = 2;
  depth = [];
  for (let x = 0; x < w; x += strip) {
    const offset = Math.atan((2 * x / w - 1) * Math.tan(FOV / 2));
    const hit = ray(player.angle + offset);
    const distance = Math.max(.05, hit.distance * Math.cos(offset));
    depth[Math.floor(x / strip)] = distance;
    const height = Math.min(h * 3, h / distance);
    const shade = Math.max(.25, 1 - distance / 16) * (hit.side ? .72 : 1);
    const variation = (hit.x + hit.y) % 3 * 7;
    ctx.fillStyle = `rgb(${Math.floor((151 + variation) * shade)},${Math.floor((113 + variation) * shade)},${Math.floor((75 + variation) * shade)})`;
    ctx.fillRect(x, horizon - height / 2, strip + 1, height);
    ctx.fillStyle = `rgba(36,30,24,${.2 * shade})`;
    ctx.fillRect(x, horizon - height / 2 + height * .12, strip + 1, Math.max(1, height * .025));
    ctx.fillRect(x, horizon + height * .24, strip + 1, Math.max(1, height * .025));
  }
  const visible = enemies.map(enemy => {
    const dx = enemy.x - player.x, dy = enemy.y - player.y;
    const dist = Math.hypot(dx, dy);
    const angle = Math.atan2(Math.sin(Math.atan2(dy, dx) - player.angle), Math.cos(Math.atan2(dy, dx) - player.angle));
    const corrected = dist * Math.cos(angle);
    return { enemy, dist, angle, corrected };
  }).filter(item => Math.abs(item.angle) < FOV && item.corrected > .1).sort((a, b) => b.dist - a.dist);
  for (const item of visible) {
    const center = w / 2 + Math.tan(item.angle) / Math.tan(FOV / 2) * w / 2;
    const size = Math.min(h * 3, h / item.corrected);
    const left = center - size * .26, top = horizon - size * .42, width = size * .52;
    ctx.save();
    ctx.beginPath();
    for (let x = Math.max(0, Math.floor(left / strip) * strip); x < Math.min(w, left + width); x += strip) {
      if (item.corrected < depth[Math.floor(x / strip)]) ctx.rect(x, 0, strip + 1, h);
    }
    ctx.clip();
    ctx.translate(left, top); ctx.scale(width, size);
    ctx.fillStyle = 'rgba(20,18,16,.35)'; ctx.beginPath(); ctx.ellipse(.5, .91, .48, .07, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#211e1a'; ctx.lineWidth = .055; ctx.lineJoin = 'round';
    ctx.fillStyle = '#343a35'; ctx.beginPath(); ctx.moveTo(.23, .53); ctx.lineTo(.77, .53); ctx.lineTo(.84, .88); ctx.lineTo(.59, .89); ctx.lineTo(.5, .68); ctx.lineTo(.4, .89); ctx.lineTo(.16, .89); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = now < item.enemy.hurt ? '#fff1c1' : '#9d4c30'; ctx.beginPath(); ctx.moveTo(.25, .25); ctx.lineTo(.75, .25); ctx.lineTo(.94, .59); ctx.lineTo(.7, .65); ctx.lineTo(.61, .49); ctx.lineTo(.39, .49); ctx.lineTo(.3, .65); ctx.lineTo(.06, .59); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#cfac7e'; ctx.beginPath(); ctx.arc(.5, .17, .15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#282a25'; ctx.fillRect(.34, .12, .32, .09); ctx.fillStyle = '#e5b253'; ctx.fillRect(.38, .15, .08, .025); ctx.fillRect(.54, .15, .08, .025);
    ctx.fillStyle = '#34312b'; ctx.fillRect(.3, .35, .4, .08); ctx.fillStyle = '#d7ab55'; ctx.fillRect(.46, .35, .08, .08);
    ctx.restore();
  }
  if (playing) {
    const recoil = now < flashUntil ? h * .035 : 0;
    ctx.fillStyle = '#272c29'; ctx.strokeStyle = '#171a18'; ctx.lineWidth = Math.max(2, h * .012);
    ctx.beginPath(); ctx.moveTo(w * .59, h); ctx.lineTo(w * .62, h * .82 + recoil); ctx.lineTo(w * .67, h * .76 + recoil); ctx.lineTo(w * .72, h * .76 + recoil); ctx.lineTo(w * .77, h * .84 + recoil); ctx.lineTo(w * .8, h); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#6e705d'; ctx.fillRect(w * .665, h * .76 + recoil, w * .06, h * .10);
    if (now < flashUntil) { ctx.fillStyle = '#ffe3a0'; ctx.beginPath(); ctx.arc(w * .695, h * .73, h * .055, 0, Math.PI * 2); ctx.fill(); }
    if (now < damageUntil) { ctx.fillStyle = 'rgba(186,36,23,.3)'; ctx.fillRect(0, 0, w, h); }
  }
}
function frame(now) {
  const dt = lastTime ? Math.min((now - lastTime) / 1000, .05) : 0;
  lastTime = now;
  update(now, dt); render(now);
  requestAnimationFrame(frame);
}

$('start').addEventListener('click', startGame);
$('reload').addEventListener('click', () => reload(performance.now()));
$('fire').addEventListener('pointerdown', event => { event.preventDefault(); shooting = true; $('fire').setPointerCapture(event.pointerId); shoot(performance.now()); });
for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) $('fire').addEventListener(name, () => { shooting = false; });
$('move').addEventListener('pointerdown', event => { event.preventDefault(); movePointer = event.pointerId; $('move').setPointerCapture(event.pointerId); });
$('move').addEventListener('pointermove', event => {
  if (event.pointerId !== movePointer) return;
  const rect = $('move').getBoundingClientRect();
  let x = (event.clientX - rect.left - rect.width / 2) / (rect.width * .35);
  let y = (event.clientY - rect.top - rect.height / 2) / (rect.height * .35);
  const length = Math.max(1, Math.hypot(x, y)); x /= length; y /= length;
  moveX = x; moveY = y;
  $('move').querySelector('.stick').style.transform = `translate(${x * rect.width * .3}px, ${y * rect.height * .3}px)`;
});
for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) $('move').addEventListener(name, event => {
  if (event.pointerId !== movePointer) return;
  movePointer = null; moveX = 0; moveY = 0; $('move').querySelector('.stick').style.transform = '';
});
$('look').addEventListener('pointerdown', event => {
  if (!playing) return;
  if (event.pointerType === 'mouse') { if (canvas.requestPointerLock) canvas.requestPointerLock(); return; }
  lookPointer = event.pointerId; lookLast = event.clientX; $('look').setPointerCapture(event.pointerId);
});
$('look').addEventListener('pointermove', event => {
  if (event.pointerId !== lookPointer) return;
  player.angle += (event.clientX - lookLast) * .008; lookLast = event.clientX;
});
for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) $('look').addEventListener(name, event => { if (event.pointerId === lookPointer) lookPointer = null; });
document.addEventListener('mousemove', event => { if (playing && document.pointerLockElement === canvas) player.angle += event.movementX * .003; });
document.addEventListener('mousedown', event => { if (playing && document.pointerLockElement === canvas && event.button === 0) shooting = true; });
document.addEventListener('mouseup', () => { shooting = false; });
document.addEventListener('keydown', event => {
  const key = event.key.toLowerCase();
  if ([' ', 'arrowleft', 'arrowright', 'arrowup', 'arrowdown'].includes(key)) event.preventDefault();
  keys.add(key);
  if (key === 'r') reload(performance.now());
});
document.addEventListener('keyup', event => keys.delete(event.key.toLowerCase()));
window.addEventListener('blur', () => { keys.clear(); shooting = false; moveX = 0; moveY = 0; });
document.addEventListener('visibilitychange', () => { if (document.hidden) { keys.clear(); shooting = false; moveX = 0; moveY = 0; } });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(error => console.error('Service worker:', error));
requestAnimationFrame(frame);
