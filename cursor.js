// ماسكات صغيرة بقرون تطير حوالين سهم الماوس، والضغطة تطلّع شرارة. على الموبايل الشرارة بس.
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const layer = document.createElement('div');
  layer.className = 'riders';
  layer.setAttribute('aria-hidden', 'true');
  document.body.append(layer);

  if (matchMedia('(pointer: fine)').matches) {
    const masks = [32, 32, 32].map((width, i) => {
      const el = document.createElement('img');
      el.src = 'mask.png';
      el.alt = '';
      el.style.width = `${width}px`;
      layer.append(el);
      return { el, i, x: -200, y: -200 };
    });
    let mx = -200, my = -200, burst = 0;
    addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; }, { passive: true });
    addEventListener('pointerdown', () => { burst = 46; });
    document.documentElement.addEventListener('mouseleave', () => { mx = my = -200; });
    const tick = now => {
      const t = now / 1000;
      burst *= .93; // الضغطة تبعدهم لحظة
      masks.forEach(m => { // دايرة واحدة منظمة: نفس السرعة وبينهم مسافات متساوية
        const a = t * 1.6 + m.i * Math.PI * 2 / masks.length;
        const tx = mx + Math.cos(a) * (50 + burst), ty = my + Math.sin(a) * (36 + burst * .7);
        const dx = tx - m.x;
        m.x += dx * .2; m.y += (ty - m.y) * .2;
        const tilt = Math.max(-12, Math.min(12, dx * .4));
        m.el.style.transform = `translate(${m.x}px,${m.y}px) translate(-50%,-50%) rotate(${tilt}deg)`;
      });
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  addEventListener('pointerdown', e => {
    for (let i = 0; i < 12; i++) {
      const s = document.createElement('b');
      const a = Math.random() * Math.PI * 2, d = 22 + Math.random() * 34;
      s.style.left = `${e.clientX}px`;
      s.style.top = `${e.clientY}px`;
      s.style.background = i % 3 ? '#39ff6a' : '#e0202a';
      s.style.setProperty('--x', `${Math.cos(a) * d}px`);
      s.style.setProperty('--y', `${Math.sin(a) * d}px`);
      s.addEventListener('animationend', () => s.remove());
      layer.append(s);
    }
  });
})();
