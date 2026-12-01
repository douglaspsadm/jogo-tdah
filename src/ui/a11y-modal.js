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

const modalStack = [];

function getTopModalEntry() {
  return modalStack.length > 0 ? modalStack[modalStack.length - 1] : null;
}

function getVisibleFocusables(container) {
  if (!container || typeof container.querySelectorAll !== 'function') return [];
  return Array.from(container.querySelectorAll(FOCUSABLE_SELECTOR)).filter((node) => {
    if (node.hidden) return false;
    if (typeof node.closest === 'function' && node.closest('[hidden]')) return false;
    if (typeof window !== 'undefined' && typeof window.getComputedStyle === 'function') {
      try {
        const style = window.getComputedStyle(node);
        if (style && (style.display === 'none' || style.visibility === 'hidden')) {
          return false;
        }
      } catch {
        // Ambiente sem CSSOM completo
      }
    }
    return true;
  });
}

function handleFocusTrapKeyDown(e) {
  const top = getTopModalEntry();
  const activeModalNode = top?.modalNode;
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

function computeInertTargets(modalNode, prevTop) {
  if (typeof document === 'undefined') return [];
  if (prevTop?.modalNode) {
    return [prevTop.modalNode];
  }
  const isGameOverlay =
    modalNode.id === 'overlay-rule' || modalNode.id === 'overlay-pause';
  const targets = isGameOverlay
    ? [
        document.querySelector('#screen-game .hud-top'),
        document.querySelector('#screen-game .hud-controls'),
      ]
    : [document.getElementById('topbar'), document.getElementById('app')];
  return targets.filter(Boolean);
}

export function openAccessibleModal(modalNode, focusTarget = null) {
  if (!modalNode) return;
  const prevTop = getTopModalEntry();
  if (prevTop?.modalNode === modalNode) {
    modalNode.hidden = false;
    return;
  }
  const lastFocused =
    typeof document !== 'undefined' &&
    document.activeElement &&
    typeof document.activeElement.focus === 'function'
      ? document.activeElement
      : null;

  const inertTargets = computeInertTargets(modalNode, prevTop);
  inertTargets.forEach((node) => {
    node.inert = true;
  });

  modalNode.hidden = false;
  modalNode.inert = false;
  modalStack.push({ modalNode, lastFocused, inertTargets });

  if (modalStack.length === 1 && typeof window !== 'undefined') {
    window.addEventListener('keydown', handleFocusTrapKeyDown, true);
  }
  const target =
    focusTarget ||
    modalNode.querySelector?.('button:not([disabled]), select:not([disabled]), input:not([disabled])');
  if (target && typeof target.focus === 'function') {
    target.focus();
  }
}

export function closeAccessibleModal(modalNode) {
  if (!modalNode) return;
  modalNode.hidden = true;
  const idx = modalStack.findIndex((entry) => entry.modalNode === modalNode);
  if (idx >= 0) {
    const [removed] = modalStack.splice(idx, 1);
    const stillInert = new Set();
    modalStack.forEach((entry) => {
      entry.inertTargets.forEach((node) => stillInert.add(node));
    });
    removed.inertTargets.forEach((node) => {
      if (!stillInert.has(node)) {
        node.inert = false;
      }
    });
    const newTop = getTopModalEntry();
    if (newTop?.modalNode) {
      newTop.modalNode.inert = false;
    }
    if (modalStack.length === 0 && typeof window !== 'undefined') {
      window.removeEventListener('keydown', handleFocusTrapKeyDown, true);
    }
    if (
      removed.lastFocused &&
      typeof removed.lastFocused.focus === 'function' &&
      removed.lastFocused.isConnected !== false &&
      !(
        typeof removed.lastFocused.closest === 'function' &&
        removed.lastFocused.closest('[hidden], [inert]')
      )
    ) {
      removed.lastFocused.focus();
    }
  }
}

let confirmModalSeq = 0;

/**
 * Diálogo de confirmação acessível (role="alertdialog", Focus Trap, Escape e restauração de foco),
 * substituindo window.confirm() sem bloquear a thread principal.
 */
export function openConfirmModal({
  title = 'Confirmar ação',
  message = '',
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
} = {}) {
  if (typeof document === 'undefined') return Promise.resolve(false);
  return new Promise((resolve) => {
    confirmModalSeq += 1;
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop modal-backdrop--confirm';
    backdrop.setAttribute('role', 'alertdialog');
    backdrop.setAttribute('aria-modal', 'true');
    const titleId = `confirm-title-${confirmModalSeq}`;
    const descId = `confirm-desc-${confirmModalSeq}`;
    backdrop.setAttribute('aria-labelledby', titleId);
    backdrop.setAttribute('aria-describedby', descId);

    const panel = document.createElement('div');
    panel.className = 'modal-panel';

    const heading = document.createElement('h2');
    heading.id = titleId;
    heading.className = 'heading-md';
    heading.textContent = String(title);

    const desc = document.createElement('p');
    desc.id = descId;
    desc.className = 'lead';
    desc.textContent = String(message);

    const actions = document.createElement('div');
    actions.className = 'confirm-modal-actions';

    const cancelBtn = document.createElement('button');
    cancelBtn.type = 'button';
    cancelBtn.className = 'btn btn--ghost';
    cancelBtn.textContent = String(cancelLabel);

    const confirmBtn = document.createElement('button');
    confirmBtn.type = 'button';
    confirmBtn.className = 'btn btn--primary';
    confirmBtn.textContent = String(confirmLabel);

    actions.append(cancelBtn, confirmBtn);
    panel.append(heading, desc, actions);
    backdrop.appendChild(panel);
    document.body.appendChild(backdrop);

    let settled = false;
    const finish = (accepted) => {
      if (settled) return;
      settled = true;
      if (typeof window !== 'undefined') {
        window.removeEventListener('keydown', onKeyDown, true);
      }
      closeAccessibleModal(backdrop);
      backdrop.remove();
      resolve(accepted);
    };

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        finish(false);
      }
    };

    cancelBtn.addEventListener('click', () => finish(false));
    confirmBtn.addEventListener('click', () => finish(true));
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) finish(false);
    });
    if (typeof window !== 'undefined') {
      window.addEventListener('keydown', onKeyDown, true);
    }

    openAccessibleModal(backdrop, cancelBtn);
  });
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
  closeBtn.hidden = modalStack.length > 0;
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
