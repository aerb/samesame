import { buildMirrorHtml } from './diff-render';
import { highlightLines } from './syntax';

const leftTextarea = document.getElementById('textarea-left') as HTMLTextAreaElement;
const rightTextarea = document.getElementById('textarea-right') as HTMLTextAreaElement;
const leftMirror = document.getElementById('mirror-left') as HTMLDivElement;
const rightMirror = document.getElementById('mirror-right') as HTMLDivElement;
const leftLineNumbers = document.getElementById('line-numbers-left') as HTMLDivElement;
const rightLineNumbers = document.getElementById('line-numbers-right') as HTMLDivElement;
const langSelect = document.getElementById('lang-select') as HTMLSelectElement;

function updateLineNumbers(textarea: HTMLTextAreaElement, el: HTMLDivElement): void {
  const count = (textarea.value.match(/\n/g) ?? []).length + 1;
  const current = el.children.length;
  if (current === count) return;

  if (count > current) {
    for (let i = current + 1; i <= count; i++) {
      const span = document.createElement('span');
      span.textContent = String(i);
      el.appendChild(span);
    }
  } else {
    while (el.children.length > count) {
      el.removeChild(el.lastChild!);
    }
  }
}

function syncMirrorScroll(textarea: HTMLTextAreaElement, mirror: HTMLDivElement, lineNumbers: HTMLDivElement): void {
  mirror.scrollTop = textarea.scrollTop;
  mirror.scrollLeft = textarea.scrollLeft;
  lineNumbers.scrollTop = textarea.scrollTop;
}

function updateDiff(): void {
  const leftText = leftTextarea.value;
  const rightText = rightTextarea.value;
  const language = langSelect.value;

  const leftSyntax = highlightLines(leftText, language) ?? undefined;
  const rightSyntax = highlightLines(rightText, language) ?? undefined;

  leftMirror.innerHTML = buildMirrorHtml(leftText, rightText, 'left', leftSyntax);
  rightMirror.innerHTML = buildMirrorHtml(leftText, rightText, 'right', rightSyntax);

  updateLineNumbers(leftTextarea, leftLineNumbers);
  updateLineNumbers(rightTextarea, rightLineNumbers);

  syncMirrorScroll(leftTextarea, leftMirror, leftLineNumbers);
  syncMirrorScroll(rightTextarea, rightMirror, rightLineNumbers);
}

// Input events
leftTextarea.addEventListener('input', updateDiff);
rightTextarea.addEventListener('input', updateDiff);
langSelect.addEventListener('change', updateDiff);

// Wheel scrolling (textarea is overflow:hidden so native scroll is suppressed)
leftTextarea.addEventListener('wheel', (e) => {
  e.preventDefault();
  leftTextarea.scrollTop += e.deltaY;
  leftTextarea.scrollLeft += e.deltaX;
}, { passive: false });

rightTextarea.addEventListener('wheel', (e) => {
  e.preventDefault();
  rightTextarea.scrollTop += e.deltaY;
  rightTextarea.scrollLeft += e.deltaX;
}, { passive: false });

// Page Up/Down scrolling (textarea is overflow:hidden so native scroll is suppressed)
function handlePageKey(e: KeyboardEvent, textarea: HTMLTextAreaElement): void {
  if (e.key !== 'PageUp' && e.key !== 'PageDown') return;
  e.preventDefault();
  textarea.scrollTop += e.key === 'PageDown' ? textarea.clientHeight : -textarea.clientHeight;
}

leftTextarea.addEventListener('keydown', (e) => handlePageKey(e, leftTextarea));
rightTextarea.addEventListener('keydown', (e) => handlePageKey(e, rightTextarea));

// Scroll sync (cross-panel + mirror)
let isSyncing = false;

leftTextarea.addEventListener('scroll', () => {
  if (isSyncing) return;
  isSyncing = true;
  syncMirrorScroll(leftTextarea, leftMirror, leftLineNumbers);
  rightTextarea.scrollTop = leftTextarea.scrollTop;
  rightTextarea.scrollLeft = leftTextarea.scrollLeft;
  syncMirrorScroll(rightTextarea, rightMirror, rightLineNumbers);
  isSyncing = false;
});

rightTextarea.addEventListener('scroll', () => {
  if (isSyncing) return;
  isSyncing = true;
  syncMirrorScroll(rightTextarea, rightMirror, rightLineNumbers);
  leftTextarea.scrollTop = rightTextarea.scrollTop;
  leftTextarea.scrollLeft = rightTextarea.scrollLeft;
  syncMirrorScroll(leftTextarea, leftMirror, leftLineNumbers);
  isSyncing = false;
});

// Initial render
updateDiff();
