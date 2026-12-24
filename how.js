(() => {
  const $ = s => document.querySelector(s), INK = '#1b2136', LINE = '#d8d2ca';
  // 1. The eye: side view, with the picture plane at the walker's feet
  const P = innerWidth < 600, WALK = 330, DAY = 25, GROUND = P ? 500 : 285, UP = P ? 27 : 15, TOWER = [24, 14], STALL = [9, 3], EYE = 2;
  const cam = $('#cam'), knob = $('#k'); if (P) cam.setAttribute('viewBox', '0 0 1000 540');
  const draw = () => {
    const k = Math.exp(+knob.value), back = Math.min(1 / k, 12.6), ex = WALK - back * DAY, ey = GROUND - EYE * UP, true_ = 1 / (1 + k * TOWER[0]), X = d => WALK + d * DAY;
    const beam = (d, h, c) => { const t = back / (back + d), y0 = ey + (GROUND - ey) * t, y1 = ey + (GROUND - h * UP - ey) * t; return `<path d="M${ex} ${ey}L${X(d)} ${GROUND - h * UP}M${ex} ${ey}L${X(d)} ${GROUND}" stroke="${c}" stroke-width="1.5" stroke-dasharray="5 5" fill="none"/><path d="M${WALK} ${y0}V${y1}" stroke="${c}" stroke-width="${d > 10 ? 9 : 4}"/>`; };
    const tx = X(TOWER[0]), sx = X(STALL[0]), top = GROUND - TOWER[1] * UP;
    cam.innerHTML = `<path d="M0 ${GROUND}H1000" stroke="${INK}" stroke-width="2"/>${Array.from({ length: 41 }, (_, i) => `<rect x="${i * 25 - 20 + 0}" y="${GROUND + 1}" width="25" height="12" fill="${i % 2 ? '#8fa9a2' : '#f1ece6'}"/>`).join('')}
      <g stroke="${INK}" stroke-width="2"><path d="M${tx} ${GROUND}v-${TOWER[1] * UP - 50}h44v${TOWER[1] * UP - 50}z" fill="#fff"/><path d="M${tx - 4} ${top + 50}a26 34 0 0 1 52 0z" fill="#a8243a"/><circle cx="${tx + 22}" cy="${top + 8}" r="7" fill="#edba45"/></g>
      <g stroke="${INK}" stroke-width="2"><path d="M${sx} ${GROUND}v-22h44v22z" fill="#8a6248"/><path d="M${sx - 5} ${GROUND - 24}l9-20h36l9 20z" fill="#a8243a"/></g>
      ${beam(TOWER[0], TOWER[1], '#c98a12')}${beam(STALL[0], STALL[1], '#a8243a')}
      <path d="M${WALK - 12} ${GROUND}c3-14 4-22 12-22s9 8 12 22z" fill="#2c5597" opacity=".85"/><path d="M${WALK} ${GROUND + 13}V60" stroke="${INK}" stroke-width="1"/>
      <path d="M${ex - 17} ${ey}q17-17 34 0q-17 17-34 0z" fill="#fff" stroke="${INK}" stroke-width="2.5"/><circle cx="${ex}" cy="${ey}" r="6" fill="${INK}"/>${1 / k > 12.6 ? `<text x="${ex - 8}" y="${ey - 24}" text-anchor="start">even further back</text>` : ''}
      <text x="${WALK + 10}" y="50" style="font:400 30px Forum,serif">The tower looks ${Math.round(true_ * 100)}% as tall</text>`;
  };
  knob.oninput = draw; draw();

  const tip = box => { const t = document.createElement('div'); t.id = 'tip'; t.hidden = true; box.append(t); return (e, s) => { if (!s) { t.hidden = true; return; } const r = box.getBoundingClientRect(); t.hidden = false; t.textContent = s; const half = t.offsetWidth / 2 + 4; t.style.left = Math.max(half, Math.min(r.width - half, e.clientX - r.left)) + 'px'; t.style.top = e.clientY - r.top + 'px'; }; };
  const when = i => i === 28 ? 'Due day' : i < 28 ? `${28 - i} day${i === 27 ? '' : 's'} early` : `${i - 28} day${i === 29 ? '' : 's'} late`;
  const load = () => fetch('data/how.json').then(r => { if (!r.ok) throw 0; return r.json(); }).then(d => {
    // 2. Real hand-ins as bars, the crowd as a line
    const X = i => 46 + i * 22, Y = v => 285 - v * 7.2; let s = '';
    for (const v of [0, 10, 20, 30]) s += `<path d="M36 ${Y(v)}H990" stroke="${v ? LINE : INK}"/><text x="30" y="${Y(v) + 5}" text-anchor="end">${v}%</text>`;
    d.real.forEach((v, i) => { const h = Math.max(1, 285 - Y(v)); s += `<path d="M${X(i) - 8} 285v${-h + Math.min(4, h)}q0 ${-Math.min(4, h)} 4 ${-Math.min(4, h)}h8q4 0 4 ${Math.min(4, h)}V285z" fill="#c98a12"/>`; });
    s += `<path d="M${d.model.map((v, i) => `${X(i)} ${Y(v)}`).join('L')}" fill="none" stroke="#2c5597" stroke-width="3" stroke-linejoin="round"/>`;
    for (const [i, t] of (innerWidth < 821 ? [[0, '4 weeks early'], [28, 'Due'], [42, 'Late']] : [[0, '4 weeks early'], [14, '2 weeks early'], [28, 'Due'], [42, '2 weeks late']])) s += `<text x="${X(i)}" y="312" text-anchor="${i ? i === 42 ? 'end' : 'middle' : 'start'}">${t}</text>`;
    s += d.real.map((_, i) => `<rect data-i="${i}" x="${X(i) - 11}" y="40" width="22" height="250" fill="transparent"/>`).join(''); $('#crowd').innerHTML = s;
    const a = tip($('#crowdBox')), over = e => { const i = e.target.dataset?.i; a(e, i !== undefined && `${when(+i)}: real ${d.real[i]}%, crowd ${d.model[i]}%`); }; $('#crowd').onpointermove = $('#crowd').onpointerdown = over; $('#crowd').onpointerleave = () => a();
    $('#table').innerHTML = '<table><tr><th>Day</th><th>Real</th><th>Crowd</th></tr>' + d.real.map((v, i) => `<tr><td>${when(i)}</td><td>${v.toFixed(1)}%</td><td>${d.model[i].toFixed(1)}%</td></tr>`).join('') + '</table>';
    // 3. The lens test: true against measured
    const px = v => 60 + v * 5.2, py = v => 500 - v * 4.7; s = '';
    for (const v of [0, 25, 50, 75, 100]) s += `<path d="M${px(0)} ${py(v)}H${px(100)}M${px(v)} ${py(0)}V${py(100)}" stroke="${LINE}"/><text x="${px(0) - 10}" y="${py(v) + 5}" text-anchor="end">${v}%</text><text x="${px(v)}" y="${py(0) + 22}" text-anchor="middle">${v}%</text>`;
    s += `<path d="M${px(0)} ${py(0)}L${px(100)} ${py(100)}" stroke="${INK}" stroke-width="2"/>` + d.lens.map(([x, y]) => `<circle cx="${px(x)}" cy="${py(y)}" r="5" fill="#2c5597" fill-opacity=".62" stroke="#fff" stroke-width="1.500"/>`).join('');
    s += `<text x="${px(50)}" y="548" text-anchor="middle">How tall a month away truly looks to them</text><text x="${px(0)}" y="18">What the test said</text>`; $('#lens').innerHTML = s;
    const b = tip($('#lensBox')); $('#lens').onpointermove = $('#lens').onpointerdown = e => { const m = new DOMPoint(e.clientX, e.clientY).matrixTransform($('#lens').getScreenCTM().inverse()); let best = null, bd = 260; for (const p of d.lens) { const q = (px(p[0]) - m.x) ** 2 + (py(p[1]) - m.y) ** 2; if (q < bd) { bd = q; best = p; } } b(e, best && `True ${Math.round(best[0])}%, test said ${Math.round(best[1])}%`); }; $('#lens').onpointerleave = () => b();
  }).catch(() => { for (const id of ['#crowd', '#lens']) $(id).outerHTML = `<p id="${id.slice(1)}">This chart didn’t load. <button class="btn again">Try again</button></p>`; document.querySelectorAll('.again').forEach(b => b.onclick = () => location.reload()); });
  load();
})();
