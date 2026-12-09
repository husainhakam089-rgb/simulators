// ملف PDF من داخل المتصفح نفسه — للنسخة الأونلاين، حيث لا يوجد ملحق أندرويد.
//
// كل ورقة تُرسم كما يرسمها المتصفح (الخط العربي واتصال الحروف سليمة لأن
// المتصفح هو من يرسم، لا مكتبة)، ثم توضع صورتها في صفحة PDF بمقاس A4.
// بلا مكتبات خارجية، فيعمل بلا إنترنت أيضاً.

const PAGE_W = 794; // A4 بوحدات CSS
const PAGE_H = 1123;
const SCALE = 2; // نحو 190 نقطة/إنش: نص واضح عند الطباعة
const A4_PT = [595.28, 841.89];

/** تحميل المستند في إطار مخفي حتى تعمل خطوطه وسكربت التصغير، ثم إرجاعه. */
function loadInFrame(html) {
  return new Promise((resolve, reject) => {
    const frame = document.createElement('iframe');
    frame.setAttribute('aria-hidden', 'true');
    frame.style.cssText = `position:fixed;left:-10000px;top:0;width:${PAGE_W}px;height:${PAGE_H}px;border:0`;
    frame.onload = async () => {
      try {
        const doc = frame.contentDocument;
        if (doc.fonts && doc.fonts.ready) await doc.fonts.ready;
        // سكربت التصغير يُعاد بعد الخطوط؛ مهلة قصيرة حتى يستقر
        await new Promise((r) => setTimeout(r, 300));
        resolve(frame);
      } catch (err) {
        frame.remove();
        reject(err);
      }
    };
    document.body.append(frame);
    frame.srcdoc = html;
  });
}

/** صورة ورقة واحدة: SVG فيه الورقة كما هي (foreignObject)، تُرسم على لوحة. */
async function rasterizePage(pageEl, css, bodyStyle) {
  const xml = new XMLSerializer().serializeToString(pageEl);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${PAGE_W}" height="${PAGE_H}">`
    + `<foreignObject x="0" y="0" width="${PAGE_W}" height="${PAGE_H}">`
    + `<div xmlns="http://www.w3.org/1999/xhtml" dir="rtl" lang="ar" style="${bodyStyle}">`
    + `<style><![CDATA[${css}]]></style>${xml}</div></foreignObject></svg>`;
  const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

  const img = new Image();
  img.decoding = 'sync';
  await new Promise((resolve, reject) => {
    img.onload = resolve;
    img.onerror = () => reject(new Error('تعذّر رسم الورقة'));
    img.src = url;
  });
  if (img.decode) await img.decode().catch(() => {});

  const canvas = document.createElement('canvas');
  canvas.width = PAGE_W * SCALE;
  canvas.height = PAGE_H * SCALE;
  const ctx = canvas.getContext('2d');
  const draw = () => {
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  };
  draw();
  // سفاري يرسم الصور والخطوط المضمّنة في SVG أحياناً من المرة الثانية فقط
  await new Promise((r) => setTimeout(r, 120));
  draw();

  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.92));
  if (!blob) throw new Error('تعذّر تحويل الورقة إلى صورة');
  return { bytes: new Uint8Array(await blob.arrayBuffer()), width: canvas.width, height: canvas.height };
}

/** ملف PDF بسيط: صفحة A4 لكل صورة JPEG. */
function buildPdf(images) {
  const enc = new TextEncoder();
  const chunks = [];
  const offsets = [];
  let length = 0;
  const push = (part) => {
    const bytes = typeof part === 'string' ? enc.encode(part) : part;
    chunks.push(bytes);
    length += bytes.length;
  };
  const obj = (n, body) => {
    offsets[n] = length;
    push(`${n} 0 obj\n`);
    for (const part of [].concat(body)) push(part);
    push('\nendobj\n');
  };

  const n = images.length;
  // 1 الفهرس، 2 الصفحات، ثم لكل صفحة: الصفحة والمحتوى والصورة
  const kids = images.map((_, i) => `${3 + i * 3} 0 R`).join(' ');
  push('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
  obj(2, `<< /Type /Pages /Kids [${kids}] /Count ${n} >>`);
  images.forEach((im, i) => {
    const page = 3 + i * 3;
    const content = `q ${A4_PT[0]} 0 0 ${A4_PT[1]} 0 0 cm /Im0 Do Q`;
    obj(page, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${A4_PT[0]} ${A4_PT[1]}] `
      + `/Resources << /XObject << /Im0 ${page + 2} 0 R >> >> /Contents ${page + 1} 0 R >>`);
    obj(page + 1, [`<< /Length ${content.length} >>\nstream\n`, content, '\nendstream']);
    obj(page + 2, [`<< /Type /XObject /Subtype /Image /Width ${im.width} /Height ${im.height} `
      + `/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${im.bytes.length} >>\nstream\n`,
    im.bytes, '\nendstream']);
  });

  const total = 3 + n * 3;
  const xref = length;
  push(`xref\n0 ${total}\n0000000000 65535 f \n`);
  for (let i = 1; i < total; i++) push(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  push(`trailer\n<< /Size ${total} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);

  const out = new Uint8Array(length);
  let at = 0;
  for (const c of chunks) { out.set(c, at); at += c.length; }
  return out;
}

/** تحويل مستند الطباعة (HTML) إلى ملف PDF. */
export async function htmlToPdf(html) {
  const frame = await loadInFrame(html);
  try {
    const doc = frame.contentDocument;
    const css = [...doc.querySelectorAll('style')].map((s) => s.textContent).join('\n')
      .split(']]>').join(']]]]><![CDATA[>');
    const cs = frame.contentWindow.getComputedStyle(doc.body);
    const bodyStyle = [
      `width:${PAGE_W}px`, `height:${PAGE_H}px`, 'background:#fff', 'margin:0',
      `font-family:${cs.fontFamily.replace(/"/g, "'")}`, `font-size:${cs.fontSize}`,
      `line-height:${cs.lineHeight}`, `color:${cs.color}`, 'direction:rtl',
    ].join(';');
    const pages = [...doc.querySelectorAll('.page, .sheet-a4')];
    if (!pages.length) throw new Error('المستند فارغ');
    const images = [];
    for (const p of pages) images.push(await rasterizePage(p, css, bodyStyle));
    return new Blob([buildPdf(images)], { type: 'application/pdf' });
  } finally {
    frame.remove();
  }
}

/**
 * اسم تنزيل بحروف لاتينية: بعض المتصفحات تتجاهل الاسم العربي في التنزيل
 * فيُحفظ الملف باسم «download». المشاركة تبقي الاسم العربي.
 */
export function asciiName(fileName) {
  const words = { 'نسخة-البركة': 'albaraka-backup', 'عقد': 'contract', 'وصل': 'receipt', 'عقود-البركة': 'albaraka' };
  let n = String(fileName).replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
  for (const [ar, en] of Object.entries(words)) n = n.split(ar).join(en);
  n = n.replace(/[^\x20-\x7e]/g, '').replace(/\s+/g, '-').replace(/-{2,}/g, '-').replace(/^-|-(?=\.)/g, '');
  return /^[\w.-]+\.\w+$/.test(n) ? n : `document${(fileName.match(/\.\w+$/) || ['.pdf'])[0]}`;
}

/**
 * مشاركة ملف من المتصفح: قائمة المشاركة في الهاتف (تطبيق الطابعة، واتساب…)
 * إن كان المتصفح يدعم مشاركة الملفات، وإلا تنزيل الملف.
 * @returns {'shared'|'downloaded'|'cancelled'|'needs-tap'}
 *   needs-tap: المتصفح يطلب ضغطة جديدة (سفاري بعد توليد طويل) — اعرض زراً
 *   واستدعِ الدالة ثانية من داخل ضغطته.
 */
export async function shareOrDownload(blob, fileName, title) {
  const file = new File([blob], fileName, { type: blob.type });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title });
      return 'shared';
    } catch (err) {
      if (err && err.name === 'AbortError') return 'cancelled';
      if (err && err.name === 'NotAllowedError') return 'needs-tap';
      // غير ذلك: التنزيل
    }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = asciiName(fileName);
  document.body.append(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
  return 'downloaded';
}
