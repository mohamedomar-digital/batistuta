// المشوار يشتغل كفيديو عادي بصوته (سلس ومتزامن)، والصفحة تنزل وراه.
// أول ما الزائر يسحب (حتى من شريط الجنب) يتحكم هو لوحده، والموقع مايشدّوش تاني.
(() => {
  const fx = document.getElementById('fx');
  const mute = document.getElementById('mute');
  let heard = false; // الصوت اشتغل ولو مرة؟ قبلها الزرار كبير في النص
  const SPEED = 32 / 27.5; // المشوار (٣٢ث) على قد الكورس (٢٧.٥ث)
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let on = true, blocked = false, frame = 0, idle = 0, lock = 0, left = false;

  // أغنية «شمال يمين» (ملف من محمد): على الانترو بس: تبدأ مع أول الفيديو وتخلص معاه، وتحت مفيش صوت
  const song = new Audio('chorus.m4a');
  song.preload = 'auto';
  song.loop = true; // تفضل شغالة طول ما انت في الانترو، حتى لو بتسحب بإيدك
  const FX = .3; // المؤثرات تحت الأغنية
  // الأغنية مستقلة عن الفيديو: ما بتقفش مع السحب ولا التقديم. تقف بس تحت الانترو أو لو كتمتها
  const inIntro = () => ride.getBoundingClientRect().bottom > innerHeight * .6;
  const music = () => {
    if (!on || document.hidden || !inIntro()) return song.pause();
    if (!song.paused) return;
    if (window.autoPlaying && (song.ended || videos[0].ended)) return; // في التشغيل التلقائي تخلص مع الفيديو
    song.play().then(() => { if (blocked) { blocked = false; videos.forEach(v => { v.muted = false; }); } label(); })
      .catch(e => { if (e.name === 'NotAllowedError') { blocked = true; label(); } });
  };

  const span = () => ride.offsetHeight - innerHeight;
  // الصوت «مسموع» بس طول ما الانترو قدامك ولسه ماخلصش
  const audible = () => on && !blocked && inIntro();
  const label = () => {
    const big = !heard && inIntro();
    fx.classList.toggle('big', big);
    fx.textContent = heard ? '↻ عيد الفيديو' : '▶ شغّل الفيديو';
    mute.hidden = !heard;
    mute.textContent = audible() || !inIntro() && on ? 'اقفل الصوت' : 'شغّل الصوت';
    hint.hidden = big;
  };
  song.addEventListener('playing', () => { heard = true; label(); });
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
    song.loop = false;
    let tail = 0, last = performance.now(), set = null;
    const p = Math.max(0, from / span());
    if (p < .995) play(p); else tail = from;
    const step = now => {
      // المكان اتغير من غيرنا = الزائر ماسك السكرول
      if (set !== null && performance.now() > lock && Math.abs(scrollY - set) > 4) return take();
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
    if (performance.now() < lock) return;
    halt();
    render();
    song.loop = true;
    music();
  }
  addEventListener('wheel', take, { passive: true });
  addEventListener('touchmove', take, { passive: true });
  addEventListener('keydown', e => { if (/^(Arrow|Page|Home|End)/.test(e.key)) take(); });
  addEventListener('pointerdown', e => { if (e.clientX >= document.documentElement.clientWidth) take(); });

  function sound() {
    videos.forEach(v => { v.muted = !on || blocked; });
    music();
    label();
  }
  // نزلت تحت ورجعت للانترو: يتعاد من الأول لوحده
  addEventListener('scroll', () => {
    const bottom = ride.getBoundingClientRect().bottom;
    if (bottom <= 0) left = true;
    else if (left && bottom > innerHeight * .6 && !still) {
      left = false;
      lock = performance.now() + 1200;
      halt();
      scrollTo({ top: 0, behavior: 'instant' });
      v.currentTime = 0;
      song.currentTime = 0;
      run(0);
    }
    music();
    label();
  }, { passive: true });
  videos[0].addEventListener('ended', label);
  videos[0].addEventListener('loadeddata', label);
  fx.addEventListener('click', () => {
    replay();
  });
  mute.addEventListener('click', () => { on = !on; sound(); });
  document.getElementById('again').addEventListener('click', replay);

  // زي نسر إيفل: يطلع لفوق ويعيد الانترو من أوله بالصوت
  function replay() {
    on = true;
    blocked = false;
    left = false;
    clearTimeout(idle);
    halt();
    scrollTo({ top: 0, behavior: 'instant' });
    v.currentTime = 0;
    song.currentTime = 0;
    sound();
    music();
    run(0);
  }
  // أول لمسة أو ضغطة في أي مكان تشغّل الصوت (السحب لوحده المتصفح ما بيعتبرهوش إذن)
  ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'].forEach(type => addEventListener(type, e => {
    if (!on || !song.paused || e.target.closest?.('#fx,#again,#mute')) return;
    music();
  }, { capture: true }));
  ['wheel', 'touchmove'].forEach(type => addEventListener(type, () => { if (on && song.paused) music(); }, { passive: true }));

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
    if (videos[0].readyState >= 3) start();
    else videos[0].addEventListener('canplay', start, { once: true });
  });
})();
