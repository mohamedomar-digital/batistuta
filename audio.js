// المشوار يشتغل كفيديو عادي بصوته (سلس ومتزامن)، والصفحة تنزل وراه.
// أول ما الزائر يسحب (حتى من شريط الجنب) يتحكم هو لوحده، والموقع مايشدّوش تاني.
(() => {
  const fx = document.getElementById('fx');
  const SPEED = 32 / 27.5; // المشوار (٣٢ث) على قد الكورس (٢٧.٥ث)
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let on = true, blocked = false, frame = 0, idle = 0;

  // أغنية «شمال يمين» (ملف من محمد): على الانترو بس: تبدأ مع أول الفيديو وتخلص معاه، وتحت مفيش صوت
  const song = new Audio('chorus.m4a');
  song.preload = 'auto';
  song.loop = false;
  const FX = .3; // المؤثرات تحت الأغنية
  const music = () => {
    const inIntro = ride.getBoundingClientRect().bottom > innerHeight * .6;
    if (!on || blocked || document.hidden || !inIntro || song.ended || videos[0].readyState < 2) return song.pause(); // الأغنية ما تسبقش الفيديو وهو بيحمّل
    if (song.paused) song.play().catch(e => { if (e.name === 'NotAllowedError') { blocked = true; label(); } });
  };

  const span = () => ride.offsetHeight - innerHeight;
  // الصوت «مسموع» بس طول ما الانترو قدامك ولسه ماخلصش
  const audible = () => on && !blocked && !videos[0].ended && ride.getBoundingClientRect().bottom > innerHeight * .6;
  const label = () => {
    if (videos[0].readyState < 2) { fx.textContent = 'بيحمّل المشهد…'; return; }
    const playing = audible();
    fx.textContent = playing ? 'اقفل الصوت' : 'شغّل الصوت';
    fx.setAttribute('aria-pressed', playing);
  };
  const show = v => videos.forEach(x => x.classList.toggle('on', x === v));

  const v = videos[0]; // فيديو واحد متصل
  function play(p) {
    v.playbackRate = SPEED;
    v.muted = !on || blocked;
    v.volume = FX;
    if (Math.abs(v.currentTime - p * v.duration) > .1) v.currentTime = p * v.duration || 0;
    v.addEventListener('playing', () => {
      show(v);
      if (song.paused) song.currentTime = v.currentTime / SPEED;
      music();
    }, { once: true });
    v.play().catch(e => {
      if (e.name !== 'NotAllowedError') return;
      blocked = true; v.muted = true; label(); // المتصفح منع الصوت: يشتغل صامت لحد أول لمسة
      v.play().catch(() => {});
    });
  }

  function run(from) {
    cancelAnimationFrame(frame);
    window.autoPlaying = true;
    let tail = 0, last = performance.now(), set = null;
    const p = Math.max(0, from / span());
    if (p < .995) play(p); else tail = from;
    const step = now => {
      // المكان اتغير من غيرنا = الزائر ماسك السكرول
      if (set !== null && Math.abs(scrollY - set) > 4) return take();
      const dt = Math.min(50, now - last);
      last = now;
      if (tail) { // بعد المشوار يكمل على المحطات بالراحة
        tail += .15 * dt;
        scrollTo({ top: tail, behavior: 'instant' });
        if (tail >= document.documentElement.scrollHeight - innerHeight) return;
      } else {
        if (v.ended) tail = span();
        else if (!v.paused && v.duration) {
          scrollTo({ top: Math.min(.999, v.currentTime / v.duration) * span(), behavior: 'instant' });
        }
      }
      set = scrollY;
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
  }

  function halt() {
    cancelAnimationFrame(frame);
    window.autoPlaying = false;
    videos.forEach(v => v.pause());
  }

  // سحب الزائر
  function take() {
    halt();
    render();
  }
  addEventListener('wheel', take, { passive: true });
  addEventListener('touchmove', take, { passive: true });
  addEventListener('keydown', e => { if (/^(Arrow|Page|Home|End)/.test(e.key)) take(); });
  addEventListener('pointerdown', e => { if (e.clientX >= document.documentElement.clientWidth) take(); });

  function sound() {
    videos.forEach(v => { v.muted = !on || blocked; });
    // أول تشغيل أثناء المشوار يبدأ من نفس نقطة الفيديو
    if (window.autoPlaying && song.paused && !v.ended) song.currentTime = v.currentTime / SPEED;
    music();
    label();
  }
  addEventListener('scroll', () => { music(); label(); }, { passive: true });
  videos[0].addEventListener('ended', label);
  videos[0].addEventListener('loadeddata', label);
  // لو النت هدّى والفيديو وقف يحمّل، الأغنية تستنى معاه وترجع من نفس النقطة
  videos[0].addEventListener('waiting', () => song.pause());
  videos[0].addEventListener('playing', () => {
    if (!window.autoPlaying) return;
    if (Math.abs(song.currentTime - videos[0].currentTime / SPEED) > .3) song.currentTime = videos[0].currentTime / SPEED;
    music();
  });
  fx.addEventListener('click', () => {
    if (audible()) { on = false; sound(); return; }
    replay();
  });
  document.getElementById('again').addEventListener('click', replay);

  // زي نسر إيفل: يطلع لفوق ويعيد الانترو من أوله بالصوت
  function replay() {
    on = true;
    blocked = false;
    clearTimeout(idle);
    halt();
    scrollTo({ top: 0, behavior: 'instant' });
    v.currentTime = 0;
    song.currentTime = 0;
    sound();
    music();
    run(0);
  }
  ['pointerup', 'keydown'].forEach(type => addEventListener(type, e => {
    if (!blocked || e.target.closest?.('#fx,#again')) return;
    blocked = false;
    sound();
  }));

  let resume = false;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { resume = window.autoPlaying; halt(); }
    else if (resume) run(scrollY);
    music();
  });

  history.scrollRestoration = 'manual';
  addEventListener('load', () => {
    scrollTo({ top: 0, behavior: 'instant' });
    label();
    if (still) return;
    let started = false;
    const start = () => { if (!started) { started = true; if (scrollY < 5) run(0); } }; // لو الزائر سحب وهو بيحمّل، ما نشدّوش
    // يبدأ لما يتجمّع قدّامه ١٠ ثواني من الفيديو (أو ٢٠ ث انتظار على نت ضعيف)
    const since = performance.now();
    const ready = () => {
      const b = videos[0].buffered;
      const have = b.length ? b.end(0) : 0;
      if (have >= 10 || (have > 0 && performance.now() - since > 20000)) start();
      else setTimeout(ready, 200);
    };
    ready();
  });
})();
