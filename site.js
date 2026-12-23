// المحطات: [معرّف يوتيوب، الاسم، المشاهدات وقت المراجعة 23 ديسمبر 2026]
const tracks = [
  ['QeAHVQwh-co', 'الساحر', '2.6 مليون مشاهدة'],
  ['gUhhkwxB85M', 'إزيك', '2.1 مليون مشاهدة'],
  ['Ze0faNfGRn8', 'الطوفان', '1.5 مليون مشاهدة'],
  ['-DZNQwB7N08', 'المولد', '1.2 مليون مشاهدة'],
  ['Il4OOhiFekE', 'وش خشب', '977 ألف مشاهدة'],
  ['wYtXpEDWCBw', 'شمال يمين', 'أحدث كليب']
];

document.getElementById('list').innerHTML = tracks.map(([id, name, views]) =>
  `<li><a href="https://www.youtube.com/watch?v=${id}" target="_blank" rel="noopener">
     <img src="https://i.ytimg.com/vi/${id}/hqdefault.jpg" alt="" loading="lazy">
     <h3>${name}</h3><span>${views}</span></a></li>`).join('');

const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && e.target.classList.add('in')), { threshold: .2 });
document.querySelectorAll('#list li').forEach(li => io.observe(li));

const ride = document.getElementById('ride');
const beats = [...document.querySelectorAll('.beat')];
const hint = document.querySelector('.hint');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

// اللقطات تُستخدم فقط لو الملف موجود، وإلا يظهر الطريق المرسوم
const videos = [...document.querySelectorAll('.shot')];
videos.forEach(v => {
  v.addEventListener('loadedmetadata', () => { v.dataset.ready = '1'; render(); });
});
// الفيديو 720p متقسم أجزاء صغيرة وبيشتغل وهو بيحمّل (MediaSource)؛ لو المتصفح ما يدعمش تشتغل النسخة الخفيفة
(() => {
  const v = videos[0];
  const PARTS = ["s_01.bin","s_02.bin","s_03.bin","s_04.bin","s_05.bin","s_06.bin","s_07.bin","s_08.bin","s_09.bin","s_10.bin","s_11.bin","s_12.bin","s_13.bin","s_14.bin"];
  const TYPE = 'video/mp4; codecs="avc1.64001f,mp4a.40.2"';
  const Source = window.ManagedMediaSource || window.MediaSource;
  const light = () => { v.src = v.dataset.src; };
  if (!Source || !Source.isTypeSupported(TYPE)) return light();
  const ms = new Source();
  v.disableRemotePlayback = true;
  ms.addEventListener('sourceopen', async () => {
    try {
      const buf = ms.addSourceBuffer(TYPE);
      ms.duration = 32;
      const get = f => fetch(f).then(r => { if (!r.ok) throw new Error(f); return r.arrayBuffer(); });
      const jobs = [];
      const fill = upto => { while (jobs.length < Math.min(upto, PARTS.length)) { const j = get(PARTS[jobs.length]); j.catch(() => {}); jobs.push(j); } };
      for (let i = 0; i < PARTS.length; i++) {
        fill(i + 4); // ٤ أجزاء مع بعض عشان التحميل يسبق التشغيل
        const data = await jobs[i];
        await new Promise((ok, fail) => { buf.onupdateend = ok; buf.onerror = fail; buf.appendBuffer(data); });
      }
      ms.endOfStream();
    } catch { light(); }
  }, { once: true });
  v.src = URL.createObjectURL(ms);
})();

// قفزة واحدة في المرة: لو الفيديو لسه بيقدّم، ناخد آخر مكان لما يخلص
function seek(video, time) {
  if (video.seeking) video.onseeked = () => { video.onseeked = null; if (!window.autoPlaying) render(); };
  else video.currentTime = time;
}

function render() {
  const span = ride.offsetHeight - innerHeight;
  const p = Math.min(1, Math.max(0, -ride.getBoundingClientRect().top / span));
  const part = Math.min(3, Math.floor(p * 4));
    beats.forEach((b, i) => b.classList.toggle('on', i === part));
  hint.style.opacity = p < .03 ? 1 : 0;
  if (window.autoPlaying) return; // الفيديو شغال لوحده
  const video = videos[0];
  const usable = !still;
  videos.forEach(v => v.classList.toggle('on', usable && v === video));
  if (usable && video.dataset.ready) seek(video, Math.min(video.duration - .05, p * video.duration));
}

let queued = false;
addEventListener('scroll', () => {
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => { queued = false; render(); });
}, { passive: true });
addEventListener('resize', render);
render();
