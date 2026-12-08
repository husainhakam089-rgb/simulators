// عارض المستند: يفتح العقد أو الوصل مكتوباً كاملاً كما يخرج من الطابعة.

import * as db from './db.js';
import { buildHtml, buildViewHtml } from './docbuild.js';
import { forgetOverlay, openOverlay } from './overlay.js';
import { countPages, printDocument, shareDocument } from './print.js';
import { go } from './router.js';
import { ask, h, toast } from './ui.js';
import { formatDocNumber } from './util.js';

const PAGE_W = 794; // عرض A4 بوحدات CSS
const PAGE_H = 1123;
const MIN_ZOOM = 0.25;
const MAX_ZOOM = 2.5;

/**
 * فتح مستند محفوظ في عارض ملء الشاشة.
 * @param {'contract'|'receipt'} kind
 * @param {object} doc المستند المحفوظ
 * @param {object} settings
 * @param {{onDeleted?: () => void, preview?: boolean}} [hooks]
 *   preview: معاينة من شاشة التحرير — بلا زرّي تعديل وحذف
 */
export async function openDocument(kind, doc, settings, hooks = {}) {
  const label = kind === 'receipt' ? 'وصل' : 'عقد';
  const html = await buildViewHtml(kind, doc, settings);
  const pages = countPages(html);

  const frame = h('iframe', {
    class: 'docview__frame',
    title: `${label} ${formatDocNumber(doc.number)}`,
    loading: 'eager',
  });
  const stage = h('div', { class: 'docview__stage' }, frame);
  const scroll = h('div', { class: 'docview__scroll' }, stage);

  let zoom = 1;
  let fitZoom = 1;

  function applyZoom() {
    frame.style.width = `${PAGE_W}px`;
    frame.style.height = `${PAGE_H * pages}px`;
    frame.style.transform = `scale(${zoom})`;
    stage.style.width = `${PAGE_W * zoom}px`;
    stage.style.height = `${PAGE_H * pages * zoom}px`;
  }

  function fit() {
    const available = scroll.clientWidth - 16;
    fitZoom = Math.max(MIN_ZOOM, Math.min(1, available / PAGE_W));
    zoom = fitZoom;
    applyZoom();
  }

  const zoomBy = (factor) => {
    zoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, zoom * factor));
    applyZoom();
  };

  const overlay = h('div', { class: 'docview' });
  let afterClose = null;
  // الإغلاق الفعلي — يأتي من زر الرجوع (popstate) أو من ✕ عبر history.back()
  const teardown = () => {
    window.removeEventListener('resize', fit);
    document.removeEventListener('keydown', onKey);
    overlay.remove();
    if (afterClose) afterClose();
  };
  const close = () => history.back();
  const onKey = (e) => {
    if (e.key === 'Escape') close();
  };

  let busy = false; // لا مهمتين معاً من ضغطتين سريعتين
  const act = async (fn) => {
    if (busy) return;
    busy = true;
    try {
      await fn();
    } catch (err) {
      toast(err.message || 'تعذّر تنفيذ العملية', 'error');
    } finally {
      busy = false;
    }
  };

  const copies = doc.copies && doc.copies.length ? doc.copies : ['shop'];

  overlay.append(
    h('header', { class: 'docview__bar' },
      h('button', { type: 'button', class: 'docview__x', 'aria-label': 'خروج من المعاينة', onclick: close }, '✕ خروج'),
      h('div', { class: 'docview__title' },
        h('b', { text: `${label} رقم ${formatDocNumber(doc.number)}` }),
        h('small', { text: kind === 'receipt' ? doc.buyerName || '' : `${doc.buyer?.name || ''} ← ${doc.seller?.name || ''}` }),
      ),
      h('div', { class: 'docview__zoom' },
        h('button', { type: 'button', class: 'btn btn--sm', onclick: () => zoomBy(0.8), 'aria-label': 'تصغير' }, '−'),
        h('button', { type: 'button', class: 'btn btn--sm', onclick: fit }, 'ملء العرض'),
        h('button', { type: 'button', class: 'btn btn--sm', onclick: () => zoomBy(1.25), 'aria-label': 'تكبير' }, '+'),
      ),
    ),
    scroll,
    h('footer', { class: 'docview__actions' },
      h('button', {
        type: 'button', class: 'btn btn--primary',
        onclick: () => act(async () => {
          const out = await buildHtml(kind, doc, settings, copies);
          const via = await printDocument(out, { jobName: `${label} ${formatDocNumber(doc.number)}`, settings });
          if (via === 'direct') toast('أُرسل للطابعة مباشرة', 'ok');
        }),
      }, '🖨 طباعة'),
      h('button', {
        type: 'button', class: 'btn',
        onclick: () => act(async () => {
          const out = await buildHtml(kind, doc, settings, copies);
          const ok = await shareDocument(out, {
            fileName: `${label}-${formatDocNumber(doc.number)}.pdf`,
            title: `${label} ${formatDocNumber(doc.number)}`,
          });
          if (ok) toast('جاهز للمشاركة', 'ok');
        }),
      }, '📤 مشاركة'),
      hooks.preview ? null : h('button', {
        type: 'button', class: 'btn btn--ghost',
        onclick: () => {
          // خطوة العارض في السجل تُستبدل بشاشة التعديل بدل الرجوع عنها
          forgetOverlay(teardown);
          teardown();
          go(kind === 'receipt' ? 'receipt' : 'contract', { id: doc.id }, { replace: true });
        },
      }, '✎ تعديل'),
      hooks.preview ? null : h('button', {
        type: 'button', class: 'btn btn--ghost btn--danger',
        onclick: () => act(async () => {
          const yes = await ask(`حذف ${label} رقم ${formatDocNumber(doc.number)}؟ لا يمكن التراجع.`,
            { yes: 'احذف', no: 'تراجع' });
          if (!yes) return;
          await db.remove(kind === 'receipt' ? 'receipts' : 'contracts', doc.id);
          toast('حُذف', 'ok');
          afterClose = hooks.onDeleted || null;
          close();
        }),
      }, '🗑 حذف'),
    ),
  );

  document.body.append(overlay);
  openOverlay(teardown);
  document.addEventListener('keydown', onKey);
  window.addEventListener('resize', fit);
  frame.srcdoc = html;
  requestAnimationFrame(fit);
  return { close };
}
