'use strict';
const root = document.documentElement;
const langButton = document.querySelector('#language');
const figure = document.querySelector('figure');
const surface = document.querySelector('canvas');
const play = document.querySelector('#play');
const slider = document.querySelector('#time');
const frame = document.querySelector('output');
let playing = false;
function controls() {
  const zh = root.lang === 'zh';
  const action = playing ? (zh ? '暂停' : 'Pause') : (zh ? '播放' : 'Play');
  play.setAttribute('aria-label', action);
  play.title = action;
  play.firstElementChild.firstElementChild.setAttribute('d', playing ? 'M4 2h3v12H4z M10 2h3v12h-3z' : 'M4 2 14 8 4 14Z');
  surface.setAttribute('aria-label', zh ? '三条细胞运动轨迹示意图' : 'Illustration of three cell trajectories');
  slider.setAttribute('aria-label', zh ? '帧序号' : 'Frame');
}
function setLanguage(lang) {
  root.lang = lang === 'zh' ? 'zh' : 'en';
  langButton.lastElementChild.textContent = root.lang === 'zh' ? 'English' : '中文';
  document.title = root.lang === 'zh' ? '董玉芳 Yufang Dong · 生物医学人工智能' : 'Yufang Dong 董玉芳 · Biomedical AI';
  controls();
}
try { setLanguage(localStorage.getItem('language')); } catch { setLanguage('en'); }
langButton.hidden = false;
langButton.onclick = () => {
  setLanguage(root.lang === 'zh' ? 'en' : 'zh');
  try { localStorage.setItem('language', root.lang); } catch { /* storage may be disabled */ }
  highlight();
};
const links = [...document.querySelectorAll('.links a')];
function highlight() {
  const nearEnd = window.scrollY + innerHeight >= root.scrollHeight - 3;
  const current = nearEnd ? links[2] : links.filter(link => document.querySelector(link.hash).getBoundingClientRect().top <= 115).pop();
  for (const link of links) {
    if (link === current) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
}
window.addEventListener('scroll', highlight, {passive: true});
window.addEventListener('resize', highlight);

// An illustrative, deterministic field. Pre-render the cell textures once.
const ctx = surface.getContext('2d');
const tau = Math.PI * 2;
let seed = 41;
function random() {
  seed = seed * 16807 % 2147483647;
  return seed / 2147483647;
}
function disk(c, x, y, r, color, alpha) {
  c.globalAlpha = alpha;
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, tau);
  c.fill();
  c.globalAlpha = 1;
}
function membrane(c, phase, radius, variation) {
  c.beginPath();
  for (let k = 0; k < 200; k++) {
    const a = k * tau / 200;
    const r = radius * (1 + variation * (.10*Math.sin(3*a+phase) + .07*Math.sin(5*a-phase) + .028*Math.cos(9*a)));
    c.lineTo(r*Math.cos(a), .87*r*Math.sin(a));
  }
  c.closePath();
}
function paintCell([ink, tint, core], phase) {
  const tile = document.createElement('canvas');
  tile.width = tile.height = 500;
  const c = tile.getContext('2d');
  c.translate(250, 250);
  c.scale(2, 2);
  membrane(c, phase, 96, 1);
  const wash = c.createRadialGradient(-10, 10, 24, 0, 0, 102);
  wash.addColorStop(0, tint);
  wash.addColorStop(.6, '#ffffff');
  wash.addColorStop(1, tint);
  c.fillStyle = wash;
  c.fill();
  c.lineWidth = 2;
  c.strokeStyle = ink;
  c.stroke();
  c.save();
  c.clip();
  for (let i = 0; i < 25; i++) {
    c.globalAlpha = .07;
    c.lineWidth = .65 + random()*2;
    membrane(c, phase + random()*.8, 82 + random()*15, 1);
    c.stroke();
  }
  for (let i = 0; i < 2900; i++) {
    const a = random()*tau, r = 105*Math.sqrt(random());
    disk(c, r*Math.cos(a), r*.9*Math.sin(a), .18+random()**6*2.5, ink, .08+random()*.37);
  }
  for (let i = 0; i < 19; i++) {
    const a = random()*tau, r = 43+random()*31;
    c.beginPath();
    c.ellipse(r*Math.cos(a), .83*r*Math.sin(a), 1+random()*4, 2+random()*6, a, 0, tau);
    c.lineWidth = .9; c.globalAlpha = .45; c.stroke();
  }
  c.restore();
  c.translate(-6, 4);
  membrane(c, -phase, 41, .5);
  c.fillStyle = core;
  c.fill();
  c.clip();
  for (let i = 0; i < 740; i++) {
    disk(c, random()*88-44, random()*78-39, random()*2, random()>.45 ? tint : '#03202d', random()*.46);
  }
  disk(c, 8, -6, 11, '#122039', .38);
  disk(c, -16, 9, 6, '#122039', .32);
  disk(c, 17, 12, 3, tint, .72);
  return tile;
}
const tracks = [
  {colors:['#107e77','#91dfcd','#10665f'], radius:70, path:[[74,195],[125,181],[103,71],[197,110],[270,140],[280,52],[399,107]]},
  {colors:['#c45532','#ffc09b','#ae4428'], radius:49, path:[[70,299],[183,312],[136,170],[251,218],[337,261],[386,166],[438,230]]},
  {colors:['#68559e','#d1bff4','#58458a'], radius:58, path:[[137,384],[184,381],[175,297],[244,318],[308,337],[294,390],[411,330]]}
];
for (const [i, track] of tracks.entries()) track.tile = paintCell(track.colors, i*2.6);
function point(points, t) {
  const offset = t < .5 ? 0 : 3, u = 2*t - offset/3, v = 1-u;
  return [0,1].map(d => [v**3, 3*v*v*u, 3*v*u*u, u**3].reduce((s,w,i) => s+w*points[offset+i][d], 0));
}
const field = document.createElement('canvas');
field.width = surface.width; field.height = surface.height;
const bg = field.getContext('2d');
bg.scale(2,2);
for (let i = 0; i < 820; i++) {
  const a = random()*tau, d = Math.sqrt(random());
  disk(bg, 250+238*d*Math.cos(a), 216+212*d*Math.sin(a), .35+random()**8*3, tracks[i%3].colors[0], .06+random()*.22);
}
for (const [x,y,r,i] of [[67,119,28,2],[218,49,21,1],[454,136,22,0],[393,284,24,2],[240,400,18,0],[80,373,17,1],[261,164,12,0],[42,250,14,2]]) {
  bg.globalAlpha = .18;
  bg.drawImage(tracks[i].tile,x-r,y-r,r*2,r*2);
}
ctx.scale(2,2);
function draw() {
  const t = +slider.value / 100;
  frame.value = slider.value.padStart(3,'0');
  ctx.clearRect(0,0,500,440);
  ctx.drawImage(field,0,0,500,440);
  for (const {colors, path, tile, radius} of tracks) {
    const [x,y] = point(path,t);
    for (let k = 0; k < t-.13; k += .17) {
      const [a,b] = point(path,k);
      const r = radius*(.39+.44*k);
      ctx.globalAlpha = .12 + .13*k;
      ctx.drawImage(tile,a-r,b-r,r*2,r*2);
    }
    ctx.globalAlpha = .86;
    ctx.beginPath();
    for (let i = 0; i <= 120; i++) ctx.lineTo(...point(path, t*i/120));
    ctx.strokeStyle = colors[0]; ctx.lineWidth = 1.8;
    ctx.setLineDash([5,4]); ctx.stroke(); ctx.setLineDash([]);
    for (let k = 0; k < t-.08; k += .17) disk(ctx, ...point(path,k), 3.5, colors[0], .98);
    ctx.globalAlpha = 1;
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(t*2.3 + radius);
    const r = radius * 1.25;
    ctx.drawImage(tile,-r,-r,r*2,r*2);
    ctx.restore();
  }
}
let animation;
function stop() {
  cancelAnimationFrame(animation);
  playing = false;
  controls();
}
slider.oninput = () => { stop(); draw(); };
play.onclick = () => {
  if (playing) return stop();
  playing = true;
  controls();
  const start = performance.now() - (+slider.value >= 80 ? 0 : +slider.value * 65);
  function tick(now) {
    slider.value = Math.floor((now-start)/65);
    draw();
    if (+slider.value === 100) stop();
    else animation = requestAnimationFrame(tick);
  }
  animation = requestAnimationFrame(tick);
};
draw();
figure.hidden = false;
highlight();
