{
const $ = id => document.getElementById(id);
const fmt = n => Math.round(n).toLocaleString('tr-TR') + ' TL';
const dec2 = n => n.toLocaleString('tr-TR', {minimumFractionDigits: 2, maximumFractionDigits: 2});
const erf = x => { const s = Math.sign(x); x = Math.abs(x); const t = 1 / (1 + 0.3275911 * x); return s * (1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x)); };
const ncdf = z => 0.5 * (1 + erf(z / Math.SQRT2));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

const NAMES = {a: 'Ön rulman', b: 'Arka rulman', f: 'Fan'};
let comps, speed, hours, phase, vib, lastDec, logItems, sel, rms = 0, fanAngle = 0;

function reset() {
  comps = {a: {d: 0.02, fault: false}, b: {d: 0.02, fault: false}, f: {d: 0.02, fault: false}};
  speed = 1; hours = 8; phase = 0; vib = []; lastDec = ''; logItems = []; sel = 'a';
  $('bFast').classList.remove('on');
  document.querySelectorAll('.faults button').forEach(b => b.classList.remove('on'));
  renderLog();
}

const status = d => d < 0.45 ? {k: 'green', w: 'Sağlıklı'} : d < 0.75 ? {k: 'orange', w: 'Dikkat'} : {k: 'red', w: 'Kritik'};
const rulOf = d => { const med = 90 * (1 - d) ** 1.6, sig = 0.15 * med + 1; return {med, sig, lo: Math.max(0, med - 1.645 * sig), hi: med + 1.645 * sig}; };
const tempOf = d => 38 + 24 * d * d;
const clock = () => `Gün ${Math.floor(hours / 24) + 1}, ${String(hours % 24).padStart(2, '0')}:00`;

function cssColor(n) { const el = document.createElement('i'); el.style.color = `var(${n})`; document.body.appendChild(el); const c = getComputedStyle(el).color; el.remove(); return c; }

function drawSignal() {
  const c = $('cv'), r = c.getBoundingClientRect(), k = window.devicePixelRatio || 1;
  if (c.width !== Math.round(r.width * k) || c.height !== Math.round(r.height * k)) { c.width = Math.round(r.width * k); c.height = Math.round(r.height * k); }
  const x = c.getContext('2d'), W = r.width, H = r.height; x.setTransform(k, 0, 0, k, 0, 0); x.clearRect(0, 0, W, H);
  x.strokeStyle = cssColor('--line'); x.lineWidth = 1; x.beginPath(); x.moveTo(0, H / 2); x.lineTo(W, H / 2); x.stroke();
  x.strokeStyle = cssColor('--blue'); x.lineWidth = 1.6; x.beginPath();
  vib.forEach((v, i) => { const px = i / 599 * W, py = H / 2 - clamp(v, -5, 5) / 5 * (H / 2 - 4); i ? x.lineTo(px, py) : x.moveTo(px, py); });
  x.stroke();
}

function step() {
  for (let s = 0; s < speed; s++) { hours += 1; for (const c of Object.values(comps)) if (c.fault) c.d = Math.min(0.97, c.d + 0.0016); }
  const dBear = Math.max(comps.a.d, comps.b.d), dFan = comps.f.d;
  const amp = 0.25 + 2.2 * dBear ** 1.5;
  let sq = 0;
  for (let i = 0; i < 30; i++) {
    phase += 0.35;
    let v = amp * Math.sin(phase) + 0.35 * amp * Math.sin(phase * 2.7) + 1.8 * dFan ** 1.3 * Math.sin(phase * 0.25) + (Math.random() - 0.5) * 0.18;
    if (dBear > 0.2 && i % 9 === 0) v += (Math.random() > 0.5 ? 1 : -1) * amp * 1.8 * dBear;
    vib.push(v); sq += v * v;
  }
  if (vib.length > 600) vib.splice(0, vib.length - 600);
  rms = Math.sqrt(sq / 30);
  const score = 1 / (1 + Math.exp(-(rms - 0.75) / 0.12));

  const p = {plan: +$('iPlan').value || 0, fail: +$('iFail').value || 0, hour: +$('iHour').value || 0, down: +$('iDown').value || 0, L: Math.max(1, +$('iLead').value || 1)};
  const worstKey = Object.keys(comps).reduce((m, k) => comps[k].d > comps[m].d ? k : m, 'a');
  const R = rulOf(comps[worstKey].d), wn = NAMES[worstKey].toLowerCase();
  const pL = ncdf((p.L - R.med) / R.sig), pL10 = ncdf((p.L + 10 - R.med) / R.sig);
  const wait = pL * (p.fail + p.down * p.hour);

  let key, title, why;
  if (R.med <= p.L || pL >= 0.3) { key = 'red'; title = 'Planlı durdur ve değiştir'; why = `${NAMES[worstKey]}: tedarik süresi (${p.L} gün) içinde arıza olasılığı %${Math.round(pL * 100)}. Beklenen kayıp, planlı değişim maliyetini aşıyor.`; }
  else if (pL10 >= 0.15 || score > 0.7) { key = 'orange'; title = 'Parça siparişi ver'; why = `${NAMES[worstKey]} bozulmaya başladı ve kalan ömrü tedarik süresine yaklaşıyor. Yedek parçayı şimdi sipariş etmek parça yokluğu riskini azaltır.`; }
  else { key = 'blue'; title = 'İzlemeye devam'; why = score > 0.5 ? 'Titreşim artıyor ama kalan ömür yeterli; izlemeye devam.' : 'Tüm parçalar sağlıklı; titreşim normal aralıkta.'; }

  // dijital ikiz
  for (const k of ['a', 'b', 'f']) {
    const st = status(comps[k].d), g = $('c' + k.toUpperCase());
    g.classList.toggle('crit', st.k === 'red');
    if (k === 'f') $('sF').style.stroke = `var(--${st.k === 'green' ? 'line' : st.k})`;
    else { $('s' + k.toUpperCase()).style.fill = `var(--${st.k})`; $('h' + k.toUpperCase()).setAttribute('opacity', clamp((tempOf(comps[k].d) - 42) / 18, 0, 1).toFixed(2)); }
    const t = $('t' + k.toUpperCase()); t.textContent = `${NAMES[k]} · ${st.w}`; t.style.fill = `var(--${st.k})`;
  }
  const sc = comps[sel], ss = status(sc.d), sr = rulOf(sc.d);
  $('detail').textContent = `Seçili parça: ${NAMES[sel]} · Sağlık %${Math.round((1 - sc.d) * 100)} · Durum: ${ss.w}` + (sel === 'f' ? '' : ` · Sıcaklık ${Math.round(tempOf(sc.d))} °C`) + ` · Kalan ömür ${Math.round(sr.lo)}–${Math.round(sr.hi)} gün`;

  // panel
  $('clock').textContent = clock();
  $('kRms').textContent = dec2(rms) + ' g';
  $('kTemp').textContent = Math.round(tempOf(Math.max(comps.a.d, comps.b.d)) + (Math.random() - 0.5) * 0.6) + ' °C';
  $('kScore').textContent = dec2(score);
  const m = $('mScore'); m.style.width = (score * 100).toFixed(0) + '%'; m.style.background = score > 0.7 ? 'var(--red)' : score > 0.5 ? 'var(--orange)' : 'var(--blue)';
  const box = $('dec'); box.style.background = `var(--${key}Bg)`; box.style.borderColor = `var(--${key})`;
  $('dTitle').textContent = title; $('dTitle').style.color = `var(--${key})`; $('dWhy').textContent = why;
  $('mWait').textContent = fmt(wait); $('mPlan').textContent = fmt(p.plan);
  $('rText').textContent = `${NAMES[worstKey]}: ${Math.round(R.lo)}–${Math.round(R.hi)} gün`;
  const pct = v => Math.min(100, v / 90 * 100);
  $('rBand').style.left = pct(R.lo) + '%'; $('rBand').style.width = Math.max(1, pct(R.hi) - pct(R.lo)) + '%'; $('rLead').style.left = pct(p.L) + '%';

  if (key !== lastDec) {
    if (lastDec) {
      const msg = {blue: 'Durum normale döndü. İzleme sürüyor.', orange: `${NAMES[worstKey]} için artan titreşim tespit edildi. Yedek parça sipariş edin (tedarik ${p.L} gün).`, red: `Kritik: ${wn} arıza riski yüksek. İlk planlı duruşta parçayı değiştirin.`}[key];
      logItems.unshift({t: clock(), m: msg, s: key === 'blue' ? '' : 'Kaynak: bakım kılavuzu, ilgili parça bölümü (temsili)'});
      renderLog();
    }
    lastDec = key;
  }
  drawSignal();
}

function renderLog() {
  const ul = $('log'); ul.innerHTML = '';
  if (!logItems.length) { const li = document.createElement('li'); li.className = 'empty'; li.textContent = 'Henüz bildirim yok. Makinenin altındaki düğmelerle bir arıza ekleyin.'; ul.appendChild(li); return; }
  for (const it of logItems.slice(0, 20)) {
    const li = document.createElement('li'), t = document.createElement('time'), d = document.createElement('div');
    t.textContent = it.t; d.textContent = it.m; li.append(t, d);
    if (it.s) { const s = document.createElement('small'); s.textContent = it.s; li.append(s); }
    ul.appendChild(li);
  }
}

// animasyon: fan dönüşü, titreme, LED
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let blink = 0;
function frame() {
  if (!reduce) {
    const a = clamp((rms - 0.25) * 2.2, 0, 6);
    $('machine').setAttribute('transform', `translate(${((Math.random() - 0.5) * a).toFixed(2)},${((Math.random() - 0.5) * a).toFixed(2)})`);
    fanAngle = (fanAngle + 14) % 360;
    const w = comps.f.d * 6, ox = (Math.cos(fanAngle * Math.PI / 180) * w).toFixed(2), oy = (Math.sin(fanAngle * Math.PI / 180) * w).toFixed(2);
    $('fan').setAttribute('transform', `translate(${ox},${oy}) rotate(${fanAngle} 830 220)`);
  }
  blink = (blink + 1) % 40; $('led').setAttribute('opacity', blink < 20 ? '1' : '.3');
  requestAnimationFrame(frame);
}

function select(k) { sel = k; for (const c of ['a', 'b', 'f']) $('c' + c.toUpperCase()).classList.toggle('sel', c === k); }
for (const k of ['a', 'b', 'f']) {
  const g = $('c' + k.toUpperCase());
  g.addEventListener('click', () => select(k));
  g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(k); } });
}
document.querySelectorAll('.faults button').forEach(b => b.addEventListener('click', () => {
  const c = comps[b.dataset.c]; c.fault = !c.fault; b.classList.toggle('on', c.fault); if (c.fault) select(b.dataset.c);
}));
$('bFast').addEventListener('click', () => { speed = speed === 1 ? 5 : 1; $('bFast').classList.toggle('on', speed === 5); });
$('bFix').addEventListener('click', () => {
  let fixed = Object.keys(comps).filter(k => comps[k].d >= 0.45);
  if (!fixed.length) fixed = [Object.keys(comps).reduce((m, k) => comps[k].d > comps[m].d ? k : m, 'a')];
  for (const k of fixed) { comps[k].d = 0.02; comps[k].fault = false; document.querySelector(`.faults button[data-c="${k}"]`).classList.remove('on'); }
  logItems.unshift({t: clock(), m: `${fixed.map(k => NAMES[k]).join(', ')} değiştirildi. Makine yeniden sağlıklı çalışıyor.`, s: ''}); renderLog();
});
$('bReset').addEventListener('click', () => { reset(); select('a'); });
$('f').addEventListener('submit', e => e.preventDefault());

reset(); select('a');
setInterval(step, 100); step();
requestAnimationFrame(frame);
}
