/**
 * Utilitários de acessibilidade WCAG 2.2 AA & W3C COGA:
 * - Isolamento real de modais e overlays via atributo `inert`
 * - Focus Trap (Tab / Shift+Tab) dentro do modal/overlay aberto
 * - Toast acessível não bloqueante (substituindo window.alert)
 */

const FOCUSABLE_SELECTOR = [
  'button:not([disabled]):not([hidden])',
  'a[href]:not([hidden])',
  'input:not([disabled]):not([hidden])',
  'select:not([disabled]):not([hidden])',
  'textarea:not([disabled]):not([hidden])',
  '[tabindex]:not([tabindex="-1"]):not([hidden])',
].join(', ');

let activeModalNode = null;
let lastFocusedBeforeModal = null;
let inertTargets = [];

function getVisibleFocusables(container) {
  if (!container || typeof container.querySelectorAll !== 'function') return [];
  return Array.from(container.querySelectorAll(FOCUSABLE_SELECTOR)).filter(
    (node) => !node.hidden && node.offsetParent !== null
  );
}

function handleFocusTrapKeyDown(e) {
  if (e.key !== 'Tab' || !activeModalNode || activeModalNode.hidden) return;
  const focusables = getVisibleFocusables(activeModalNode);
  if (focusables.length === 0) return;
  const first = focusables[0];
  const last = focusables[focusables.length - 1];
  if (e.shiftKey) {
    if (document.activeElement === first || !activeModalNode.contains(document.activeElement)) {
      e.preventDefault();
      last.focus();
    }
  } else if (document.activeElement === last || !activeModalNode.contains(document.activeElement)) {
    e.preventDefault();
    first.focus();
  }
}

function applyInertToBackground(modalNode, shouldInert) {
  if (typeof document === 'undefined') return;
  if (shouldInert) {
    const isGameOverlay =
      modalNode.id === 'overlay-rule' || modalNode.id === 'overlay-pause';
    const targets = isGameOverlay
      ? [
          document.querySelector('#screen-game .hud-top'),
          document.querySelector('#screen-game .hud-controls'),
        ]
      : [document.getElementById('topbar'), document.getElementById('app')];
    inertTargets = targets.filter(Boolean);
    inertTargets.forEach((node) => {
      node.inert = true;
    });
  } else {
    inertTargets.forEach((node) => {
      node.inert = false;
    });
    inertTargets = [];
  }
}

export function openAccessibleModal(modalNode, focusTarget = null) {
  if (!modalNode) return;
  lastFocusedBeforeModal =
    typeof document !== 'undefined' && document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null;
  activeModalNode = modalNode;
  modalNode.hidden = false;
  applyInertToBackground(modalNode, true);
  if (typeof window !== 'undefined') {
    window.addEventListener('keydown', handleFocusTrapKeyDown, true);
  }
  const target =
    focusTarget ||
    modalNode.querySelector('button:not([disabled]), select:not([disabled]), input:not([disabled])');
  if (target && typeof target.focus === 'function') {
    target.focus();
  }
}

export function closeAccessibleModal(modalNode) {
  if (!modalNode) return;
  modalNode.hidden = true;
  if (activeModalNode === modalNode) {
    activeModalNode = null;
    applyInertToBackground(modalNode, false);
    if (typeof window !== 'undefined') {
      window.removeEventListener('keydown', handleFocusTrapKeyDown, true);
    }
  }
  if (lastFocusedBeforeModal && typeof lastFocusedBeforeModal.focus === 'function') {
    lastFocusedBeforeModal.focus();
  }
  lastFocusedBeforeModal = null;
}

let toastTimer = null;

/**
 * Exibe aviso acessível não bloqueante (role="status" ou "alert") no lugar de window.alert().
 */
export function showToast(message, { type = 'status', durationMs = 5500 } = {}) {
  if (typeof document === 'undefined' || !message) return;
  let container = document.getElementById('app-toast');
  if (!container) {
    container = document.createElement('div');
    container.id = 'app-toast';
    container.className = 'app-toast';
    document.body.appendChild(container);
  }
  container.setAttribute('role', type === 'alert' ? 'alert' : 'status');
  container.setAttribute('aria-live', type === 'alert' ? 'assertive' : 'polite');
  container.textContent = '';

  const textSpan = document.createElement('span');
  textSpan.className = 'app-toast__text';
  textSpan.textContent = String(message);

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'app-toast__close';
  closeBtn.setAttribute('aria-label', 'Fechar aviso');
  closeBtn.textContent = '✕';
  closeBtn.addEventListener('click', () => {
    container.hidden = true;
    clearTimeout(toastTimer);
  });

  container.append(textSpan, closeBtn);
  container.hidden = false;

  clearTimeout(toastTimer);
  if (durationMs > 0) {
    toastTimer = setTimeout(() => {
      container.hidden = true;
    }, durationMs);
  }
}
