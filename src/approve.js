/** The page where Mitra looks at new drawings. The service checks who is asking; this page only shows it. */
import { unpack } from './memory.js';
import { createService } from './service.js';
import SERVICE from './service.json';
import { drawStroke } from './stroke.js';

const $ = (id) => document.getElementById(id);
const service = createService(SERVICE);
const tell = (text) => { $('news').textContent = text; };

function card(item, actions) {
  const li = document.createElement('li');
  const canvas = Object.assign(document.createElement('canvas'), { width: 600, height: 450 });
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', 'Bir ziyaretçinin çizimi');
  const pen = canvas.getContext('2d');
  pen.fillStyle = '#efe6d3';
  pen.fillRect(0, 0, 600, 450);
  const strokes = unpack(item.drawing);
  for (const stroke of strokes) drawStroke(pen, stroke, 600, 450);
  const row = document.createElement('div');
  for (const [text, act, yes] of actions) {
    if (yes && !strokes.length) continue; // nothing to show
    const button = Object.assign(document.createElement('button'), { type: 'button', textContent: text, className: yes ? 'yes' : '' });
    button.addEventListener('click', async () => {
      for (const b of row.children) b.disabled = true;
      try { await act(item); tell('Tamam.'); await load(); } catch (e) { fail(e); for (const b of row.children) b.disabled = false; }
    });
    row.append(button);
  }
  li.append(canvas, row);
  return li;
}

function fail(e) {
  if (e.status === 401) { $('lists').hidden = true; $('login').hidden = false; tell('Oturumun süresi doldu. Yeniden giriş yap.'); } else tell(e.status === 403 ? 'Bu hesabın izni yok. Kurallardaki kullanıcı kimliğini kontrol et.' : 'Olmadı. İnternetini kontrol edip yeniden dene.');
}

async function load() {
  const [waiting, shown] = await Promise.all([service.waiting(), service.shown(100)]);
  $('waiting').replaceChildren(...waiting.map((d) => card(d, [['Onayla', service.approve, true], ['Sil', service.refuse]])));
  $('shown').replaceChildren(...shown.map((d) => card(d, [['Kaldır', service.takeDown]])));
  if (!waiting.length) tell('Bekleyen çizim yok.');
}

if (!service) {
  $('login').hidden = true;
  tell('Saklama servisi henüz bağlı değil.');
}
$('login').addEventListener('submit', async (e) => {
  e.preventDefault();
  tell('Giriş yapılıyor…');
  try { await service.signIn($('email').value, $('password').value); } catch (err) { tell(err.status === 400 ? 'E-posta veya şifre yanlış.' : 'Giriş olmadı. Biraz sonra yeniden dene.'); return; }
  $('password').value = '';
  $('login').hidden = true;
  $('lists').hidden = false;
  tell('');
  try { await load(); } catch (err) { fail(err); }
});
