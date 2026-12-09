// بناء قالب الطباعة (A4 للعقد، نصف A4 للوصل) وإرساله للطابعة أو مشاركته PDF.

import { escapeHtml, formatDate, formatMoney, formatTime, dayNameFromISO, formatDocNumber, toArabicDigits } from './util.js';
import { amountPhrase } from './tafqeet.js';
import { ask, toast } from './ui.js';
import { htmlToPdf, shareOrDownload } from './webpdf.js';
import * as art from './artwork.js';

export const COPY_LABELS = {
  buyer: 'نسخة المشتري',
  seller: 'نسخة البائع',
  shop: 'نسخة المعرض',
};

let cssCache = null;

async function fileToBase64(url) {
  const buf = await (await fetch(url)).arrayBuffer();
  let binary = '';
  const bytes = new Uint8Array(buf);
  const CHUNK = 0x8000;
  for (let i = 0; i < bytes.length; i += CHUNK) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + CHUNK));
  }
  return btoa(binary);
}

/**
 * ملفات الخطوط تُضمَّن داخل المستند بصيغة base64.
 * السبب: مستند الطباعة يُحمَّل في صفحة منفصلة عن التطبيق، فلو بقيت الخطوط
 * روابط خارجية لخرج العقد بخط بديل أو بحروف مقطّعة.
 */
async function printCss() {
  if (cssCache) return cssCache;
  // نسخة الملف الواحد تحمل أنماط الطباعة والخطوط بداخلها، فلا حاجة لجلبها.
  if (typeof window !== 'undefined' && window.__INLINE_PRINT_CSS__) {
    cssCache = window.__INLINE_PRINT_CSS__;
    return cssCache;
  }
  const [fontsCss, main] = await Promise.all([
    fetch('assets/fonts/fonts.css').then((r) => r.text()),
    fetch('css/print.css').then((r) => r.text()),
  ]);
  const files = [...new Set([...fontsCss.matchAll(/url\(([^)]+\.woff2)\)/g)].map((m) => m[1]))];
  const encoded = await Promise.all(files.map((f) => fileToBase64(`assets/fonts/${f}`)));
  let inlined = fontsCss;
  files.forEach((f, i) => {
    inlined = inlined.split(`url(${f})`).join(`url(data:font/woff2;base64,${encoded[i]})`);
  });
  cssCache = `${inlined}\n${main}`;
  return cssCache;
}

/** عدد صفحات A4 في المستند — تحتاجه الطبقة الأصلية لتوليد PDF بعدد الصفحات الصحيح. */
export function countPages(html) {
  const m = html.match(/class="(?:page|sheet-a4)"/g);
  return m ? m.length : 1;
}

/**
 * المبلغ كتابةً بلا «مبلغ قدره» في أوله: العقد والوصل يطبعان هذه العبارة
 * عنواناً قبله، فكانت تتكرّر («بمبلغ قدره مبلغ قدره …»). المحفوظ في العقود
 * القديمة يحمل العبارة، فتُنزع عند الطباعة.
 */
const amountWords = (doc) =>
  String(doc.amountWords || amountPhrase(doc.amount) || '').replace(/^\s*مبلغ\s+قدره\s*/, '');

/** قيمة تُطبع بأرقام عربية. */
const dots = (v) => (v == null || v === '' ? '' : escapeHtml(toArabicDigits(v)));

/**
 * قيمة تُطبع كما كُتبت: أرقام الشاصي والمحرك أرقام تسلسلية مضروبة على
 * الآلية نفسها، وتحويلها يجعل العقد لا يطابقها.
 */
const serial = (v) => (v == null || v === '' ? '' : escapeHtml(v));

function img(src, cls, alt = '') {
  return src ? `<img class="${cls}" src="${escapeHtml(src)}" alt="${escapeHtml(alt)}">` : '';
}

/**
 * رأس العقد كما في الدفتر الورقي: السيارة يميناً، الشعار وسطاً،
 * والترتكتر يساراً. الإعدادات تعلو على الرسم المضمّن إن رفع المستخدم بديلاً.
 */
function headerBlock(s) {
  const right = s.headerImageRight || art.CAR;
  const left = s.headerImageLeft || art.TRACTOR;
  // الاسم نصّ حقيقي لا صورة: الصورة مقصوصة من تصوير هاتف فتطلع باهتة،
  // والنص حادّ على أي مقاس ومتوسّط بالضبط. وإن رُفع شعار من الإعدادات
  // فهو يعلو عليه.
  const brand = s.logo
    ? img(s.logo, 'head__logo', s.shopName)
    : `<div class="brand">
        <div class="brand__name">${escapeHtml(s.brandName || s.shopName)}</div>
        ${s.brandTagline ? `<div class="brand__tag">${escapeHtml(s.brandTagline)}</div>` : ''}
      </div>`;
  return `
    <div class="head">
      <div class="head__img">${img(right, '', 'سيارة')}</div>
      <div class="head__center">
        ${brand}
        <div class="head__line head__line--manager"><b>بإدارة:</b> ${escapeHtml(s.manager)}</div>
        <div class="head__line">${escapeHtml(s.address)}</div>
        ${s.phones ? `<div class="head__line">${escapeHtml(toArabicDigits(s.phones))}</div>` : ''}
      </div>
      <div class="head__img">${img(left, '', 'ترتكتر')}</div>
    </div>`;
}

/**
 * ختم المعرض: صورة الختم الحقيقي إن رُفعت من الإعدادات، وإلا لا شيء.
 * كان هنا ختم مرسوم بالكود، وأُزيل بطلب صاحب المعرض — لا يُطبع على
 * العقد ختمٌ غير ختمه الحقيقي.
 */
function stampBlock(s, variant = '') {
  if (s.stampEnabled === false || !s.stampImage) return '';
  const cls = variant ? `stamp stamp--${variant}` : 'stamp';
  return `<img class="${cls} stamp--photo" src="${escapeHtml(s.stampImage)}" alt="ختم المعرض">`;
}

/**
 * زخرفة الزوايا الأربع — صورة واحدة مقلوبة في كل زاوية.
 * تُمرَّر الصورة عبر قاعدة CSS واحدة في رأس المستند لا داخل كل وسم:
 * تضمينها في كل زاوية يعني 12 نسخة من الصورة في عقد بثلاث نسخ.
 */
function frameCorners() {
  return ['tr', 'tl', 'br', 'bl']
    .map((pos) => `<span class="frame__art frame__art--${pos}"></span>`)
    .join('');
}

/** قاعدة الزخرفة: تُكتب مرة واحدة لكل مستند. */
function cornerStyle() {
  return `.frame__art{background-image:url(${art.CORNER});`
    + `height:calc(var(--corner-w) * ${art.CORNER_RATIO});}`;
}

function partyBlock(title, p) {
  const idLine = p.idType === 'هوية أحوال قديمة'
    ? `<div class="row">
         <div class="cell"><span class="lbl">السجل</span><span class="val">${dots(p.record)}</span></div>
         <div class="cell"><span class="lbl">الصفحة</span><span class="val">${dots(p.page)}</span></div>
       </div>`
    : `<div class="row">
         <div class="cell"><span class="lbl">رقم البطاقة</span><span class="val">${dots(p.idNumber)}</span></div>
       </div>`;
  return `
    <div class="section">
      <div class="section__title">${escapeHtml(title)}</div>
      <div class="row"><div class="cell"><span class="lbl">الاسم</span><span class="val">${dots(p.name)}</span></div></div>
      <div class="row"><div class="cell"><span class="lbl">نوع الهوية</span><span class="val">${dots(p.idType)}</span></div></div>
      ${idLine}
      <div class="row"><div class="cell"><span class="lbl">الدائرة</span><span class="val">${dots(p.office)}</span></div></div>
      <div class="row"><div class="cell"><span class="lbl">العنوان</span><span class="val">${dots(p.address)}</span></div></div>
      <div class="row"><div class="cell"><span class="lbl">الموبايل</span><span class="val">${dots(p.mobile)}</span></div></div>
    </div>`;
}

/** صفحة عقد كاملة (A4). */
export function renderContractPage(c, s, copyKey) {
  const day = c.day || dayNameFromISO(c.date);
  const remaining = Math.max(0, (Number(c.amount) || 0) - (Number(c.paid) || 0));
  const subject = s.subjectWord || 'الآلية';
  const seller = c.seller || {};
  const buyer = c.buyer || {};
  const plate = [c.plate, c.governorate].filter(Boolean).join(' ');
  const vehicle = [c.machineType, c.brand].filter(Boolean).join(' ');
  // موعد تسديد الباقي لا معنى له إن لم يبقَ شيء
  const due = remaining > 0 && c.dueDate ? formatDate(c.dueDate) : '';
  return `
  <div class="page">
    <div class="frame">
      ${frameCorners()}
      ${headerBlock(s)}

      <div class="strip">
        <div class="photo">${img(c.sellerPhoto, '', 'صورة البائع')}<span class="photo__cap">البائع</span></div>
        <div class="strip__mid">
          <div class="docno">العدد: <span>${escapeHtml(formatDocNumber(c.number))}</span></div>
          <div class="title">عقد بيع ${escapeHtml(subject)}</div>
          ${copyKey ? `<div class="copytag">${escapeHtml(COPY_LABELS[copyKey] || '')}</div>` : ''}
        </div>
        <div class="photo">${img(c.buyerPhoto, '', 'صورة المشتري')}<span class="photo__cap">المشتري</span></div>
      </div>

      <!-- سطور المتن بترتيب الدفتر الورقي حرفياً، وجملة البيع في أولها -->
      <div class="body">
        <div class="row">
          <div class="cell"><span class="lbl">اليوم</span><span class="val">${dots(day)}</span></div>
          <div class="cell"><span class="lbl">الساعة</span><span class="val">${dots(formatTime(c.time))}</span></div>
          <div class="cell"><span class="lbl">التاريخ</span><span class="val">${dots(formatDate(c.date))}</span></div>
        </div>
        <div class="row">
          <div class="cell"><span class="lbl">باع الطرف الأول</span><span class="val">${dots(seller.name)}</span></div>
          <div class="cell"><span class="lbl">المركبة المرقمة</span><span class="val">${dots(plate)}</span></div>
        </div>
        <div class="row">
          <div class="cell"><span class="lbl">المركبة</span><span class="val">${dots(vehicle)}</span></div>
          <div class="cell cell--sm"><span class="lbl">الموديل</span><span class="val">${dots(c.model)}</span></div>
          <div class="cell cell--sm"><span class="lbl">اللون</span><span class="val">${dots(c.color)}</span></div>
        </div>
        <div class="row">
          <div class="cell"><span class="lbl">رقم الشاصي</span><span class="val">${serial(c.chassis)}</span></div>
          <div class="cell"><span class="lbl">الحجم</span><span class="val">${dots(c.size)}</span></div>
        </div>
        <div class="row">
          <div class="cell"><span class="lbl">والسنوية بأسم</span><span class="val">${dots(c.annualName)}</span></div>
          <div class="cell"><span class="lbl">عنوانه</span><span class="val">${dots(c.annualAddress)}</span></div>
        </div>
        <div class="row">
          <div class="cell"><span class="lbl">إلى الطرف الثاني المشتري</span><span class="val">${dots(buyer.name)}</span></div>
        </div>
        <div class="row">
          <div class="cell"><span class="lbl">بمبلغ قدره</span><span class="val val--free">${dots(amountWords(c))}</span></div>
          <div class="cell cell--sm"><span class="lbl">رقماً</span><span class="val">${dots(formatMoney(c.amount))}</span></div>
        </div>
        <div class="row">
          <div class="cell"><span class="lbl">وقد قبض منه</span><span class="val">${dots(formatMoney(c.paid))}</span></div>
          <div class="cell"><span class="lbl">والباقي</span><span class="val">${dots(formatMoney(remaining))}</span></div>
          ${due ? `<div class="cell cell--sm"><span class="lbl">يُسدَّد في</span><span class="val">${dots(due)}</span></div>` : ''}
        </div>
        <div class="row">
          <div class="cell"><span class="lbl">الملاحظات</span><span class="val val--free val--wide">${dots(c.notes)}</span></div>
        </div>

        <ul class="terms">${(s.conditions || []).map((t) => `<li>${escapeHtml(toArabicDigits(t))}</li>`).join('')}</ul>

        <div class="parties">
          ${partyBlock('البائع', seller)}
          ${partyBlock('المشتري', buyer)}
        </div>
      </div>

      <div class="sign-space"></div>

      ${stampBlock(s)}

      <div class="signs">
        ${[
          ['البائع', ''],
          ['الشاهد الأول', c.witness1],
          ['الشرعي', ''],
          ['الشاهد الثاني', c.witness2],
          ['المشتري', ''],
        ].map(([role, who]) => `<div class="sign">
          <div class="sign__name">${role}</div>
          ${who ? `<div class="sign__who">${dots(who)}</div>` : ''}
        </div>`).join('')}
      </div>
    </div>
  </div>`;
}

/** نصف ورقة: وصل واحد. نصّي بلا رسومات رأس، لكن مختوم كالعقد. */
function receiptHalf(r, s, copyKey) {
  return `
  <div class="half">
    <div class="rframe">
      <div class="rhead">
        <div>
          <div class="rhead__name">${escapeHtml(s.shopName)}</div>
          <div class="rhead__line">الإدارة: ${escapeHtml(s.manager)} — ${escapeHtml(s.address)}</div>
        </div>
        <div style="text-align:center">
          <div class="docno">العدد: <span>${escapeHtml(formatDocNumber(r.number))}</span></div>
          ${copyKey ? `<div class="copytag">${escapeHtml(COPY_LABELS[copyKey] || '')}</div>` : ''}
        </div>
      </div>

      <div class="rtitle">وصل قبض</div>

      <div class="row">
        <div class="cell"><span class="lbl">التاريخ</span><span class="val">${dots(formatDate(r.date))}</span></div>
        <div class="cell"><span class="lbl">اليوم</span><span class="val">${dots(r.day || dayNameFromISO(r.date))}</span></div>
        <div class="cell cell--sm"><span class="lbl">الساعة</span><span class="val">${dots(formatTime(r.time))}</span></div>
      </div>
      <div class="row"><div class="cell"><span class="lbl">استلمنا من السيد</span><span class="val">${dots(r.buyerName)}</span></div></div>
      <div class="row">
        <div class="cell"><span class="lbl">نوع الأداة</span><span class="val">${dots(r.tool)}</span></div>
        <div class="cell cell--sm"><span class="lbl">العدد</span><span class="val">${dots(r.qty)}</span></div>
      </div>
      <div class="row"><div class="cell"><span class="lbl">مبلغاً قدره</span><span class="val val--free">${dots(amountWords(r))}</span></div></div>
      <div class="row">
        <div class="cell cell--sm"><span class="lbl">رقماً</span><span class="val">${dots(formatMoney(r.amount))}</span></div>
        <div class="cell"><span class="lbl">الموبايل</span><span class="val">${dots(r.mobile)}</span></div>
      </div>
      <div class="row"><div class="cell"><span class="lbl">ملاحظات</span><span class="val val--free">${dots(r.notes)}</span></div></div>

      ${s.stampOnReceipt === false ? '' : stampBlock(s, 'receipt')}

      <div class="rsigns">
        ${['المستلم', 'المعرض', 'الدافع'].map((n) => `<div><div class="sign__name">${n}</div><div class="sign__line"></div></div>`).join('')}
      </div>
    </div>
  </div>`;
}

/**
 * صفحات الوصل. مع خيار وصلين في الورقة الواحدة وخط قص بينهما.
 * @param {Array<{receipt: object, copy: string}>} entries
 */
export function renderReceiptSheets(entries, s) {
  const perPage = Number(s.receiptsPerPage) === 2 ? 2 : 1;
  const pages = [];
  for (let i = 0; i < entries.length; i += perPage) {
    const slice = entries.slice(i, i + perPage);
    const halves = slice.map((e) => receiptHalf(e.receipt, s, e.copy)).join('');
    const cut = perPage === 2 && slice.length === 2
      ? '<div class="cutline"><span>✂ خط القص</span></div>'
      : '';
    pages.push(`<div class="sheet-a4">${halves}${cut}</div>`);
  }
  return pages.join('');
}

/**
 * تصغير المحتوى ليسع ورقته إن زاد عنها. يعمل داخل المستند نفسه أينما رُسم
 * (عارض التطبيق، الطباعة، ملف PDF) فيقيس بالخط الذي سيُطبع به فعلاً.
 * يُعاد بعد تحميل الخطوط لأن قياس ما قبلها يخطئ.
 */
const FIT_SCRIPT = `<script>(function () {
  var pairs = [['.page', '.frame'], ['.half', '.rframe']];
  function fit() {
    pairs.forEach(function (pair) {
      document.querySelectorAll(pair[0]).forEach(function (box) {
        var inner = box.querySelector(pair[1]);
        if (!inner) return;
        inner.style.zoom = '';
        for (var i = 0; i < 8 && box.scrollHeight > box.clientHeight + 1; i++) {
          var z = (parseFloat(inner.style.zoom) || 1) * (box.clientHeight / box.scrollHeight) * 0.995;
          inner.style.zoom = String(Math.max(0.5, z));
        }
      });
    });
  }
  fit();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
  window.addEventListener('load', fit);
})();<\/script>`; // <\/ حتى لا يُغلق وسم السكربت في نسخة الملف الواحد

/** مستند HTML كامل جاهز للتحويل إلى PDF. */
export async function buildDocument(innerHtml, { title = 'طباعة' } = {}) {
  const css = await printCss();
  const extra = innerHtml.includes('frame__art') ? cornerStyle() : '';
  return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title>
<style>${css}${extra}</style>
</head>
<body>${innerHtml}${FIT_SCRIPT}</body>
</html>`;
}

/* ---------- الإرسال للطابعة ---------- */

let pluginRef;
function nativePlugin() {
  if (pluginRef !== undefined) return pluginRef;
  const cap = window.Capacitor;
  if (!cap || !isNative()) {
    pluginRef = null;
  } else if (cap.registerPlugin) {
    pluginRef = cap.registerPlugin('NativePrint');
  } else {
    pluginRef = (cap.Plugins && cap.Plugins.NativePrint) || null;
  }
  return pluginRef;
}

export function isNative() {
  return Boolean(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
}

/** الطريقة الاحتياطية في المتصفح/سطح المكتب: إطار مخفي ثم نافذة الطباعة. */
function printViaIframe(html) {
  return new Promise((resolve) => {
    const frame = document.createElement('iframe');
    frame.setAttribute('aria-hidden', 'true');
    frame.style.cssText = 'position:fixed;left:-10000px;top:0;width:210mm;height:297mm;border:0';
    document.body.append(frame);
    frame.onload = async () => {
      const win = frame.contentWindow;
      try {
        if (win.document.fonts && win.document.fonts.ready) await win.document.fonts.ready;
      } catch { /* الخطوط جاهزة أصلاً */ }
      // مهلة قصيرة لضمان تحميل الصور المضمّنة قبل الطباعة.
      setTimeout(() => {
        try {
          win.focus();
          win.print();
        } catch (err) {
          // لولا هذا لبقي الوعد معلّقاً إلى الأبد والإطار الضخم في الصفحة
          toast(err && err.message ? err.message : 'تعذّر فتح نافذة الطباعة', 'error');
        } finally {
          setTimeout(() => { frame.remove(); resolve(); }, 1200);
        }
      }, 350);
    };
    frame.srcdoc = html;
  });
}

/**
 * إرسال المستند للطباعة.
 * 1) الطباعة المباشرة عبر IPP إن كانت مفعّلة وعنوان الطابعة محفوظ.
 * 2) وإلا نظام الطباعة المدمج في أندرويد (Epson Print Enabler / Mopria).
 * 3) وفي المتصفح: نافذة طباعة المتصفح.
 */
export async function printDocument(html, { jobName = 'عقد', settings = {} } = {}) {
  const plugin = nativePlugin();
  if (!plugin) {
    await printViaIframe(html);
    return 'browser';
  }
  if (settings.printerMode === 'direct' && settings.printerAddress) {
    try {
      await plugin.printDirect({
        html,
        jobName,
        pageCount: countPages(html),
        host: settings.printerAddress,
        port: Number(settings.printerPort) || 631,
        queue: settings.printerQueue || 'ipp/print',
      });
      return 'direct';
    } catch (e) {
      toast('تعذّرت الطباعة المباشرة — سيُفتح نظام الطباعة', 'warn');
      void e;
    }
  }
  await plugin.printHtml({ html, jobName, pageCount: countPages(html) });
  return 'system';
}

/**
 * النسخة الأونلاين: PDF يُولَّد في المتصفح ثم قائمة المشاركة (تطبيق الطابعة،
 * واتساب…) أو التنزيل. إن تعذّر التوليد تُفتح الطباعة، ومنها «حفظ كـ PDF».
 */
async function shareFromBrowser(html, fileName, title) {
  toast('جارٍ تجهيز ملف PDF…');
  let blob;
  try {
    blob = await htmlToPdf(html);
  } catch {
    toast('تعذّر تجهيز PDF هنا — ستُفتح الطباعة، ومنها اختر «حفظ كـ PDF»', 'warn');
    await printViaIframe(html);
    return false;
  }
  let result = await shareOrDownload(blob, fileName, title);
  if (result === 'needs-tap') {
    // سفاري يطلب أن تأتي المشاركة من ضغطة مباشرة، والتوليد أخذ وقتاً
    const yes = await ask('ملف PDF جاهز', { yes: '📤 مشاركة', no: 'تنزيل' });
    result = yes ? await shareOrDownload(blob, fileName, title) : 'downloaded';
    if (!yes) {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = fileName;
      document.body.append(a);
      a.click();
      setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
    }
  }
  if (result === 'downloaded') toast('نُزّل ملف PDF', 'ok');
  return result === 'shared';
}

/**
 * مشاركة ملف نصّي جاهز (النسخة الاحتياطية).
 * تنزيل blob عبر رابط لا يعمل داخل WebView أندرويد، فيُمرَّر المحتوى
 * للطبقة الأصلية لتكتبه وتفتح قائمة المشاركة.
 */
export async function shareTextFile(text, { fileName, mimeType = 'application/json', title = fileName } = {}) {
  const plugin = nativePlugin();
  if (!plugin || !plugin.shareFile) return false;
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  const CHUNK = 0x8000;
  for (let i = 0; i < bytes.length; i += CHUNK) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + CHUNK));
  }
  await plugin.shareFile({ base64: btoa(binary), fileName, mimeType, title });
  return true;
}

/** مشاركة نسخة PDF (واتساب مثلاً). */
export async function shareDocument(html, { fileName = 'عقد.pdf', title = 'عقد' } = {}) {
  const plugin = nativePlugin();
  if (!plugin || !plugin.sharePdf) return shareFromBrowser(html, fileName, title);
  await plugin.sharePdf({ html, fileName, title, pageCount: countPages(html) });
  return true;
}
