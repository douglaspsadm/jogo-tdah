import { closeAccessibleModal, openAccessibleModal } from './a11y-modal.js';

const TOPBAR_SCREENS = new Set(['energy', 'prep', 'summary', 'memory', 'progress']);

/**
 * Controlador dedicado de navegação entre telas, hooks isolados de saída (onExitByScreen)
 * e gerenciamento de modais acessíveis.
 */
export function createScreenController({
  screens = {},
  topbar = null,
  modals = [],
  onExitByScreen = {},
  onBeforeNavigate = null,
} = {}) {
  let activeScreen = null;

  function navigateTo(name) {
    const prevScreen = activeScreen;
    if (typeof onBeforeNavigate === 'function') {
      onBeforeNavigate(activeScreen, name);
    }
    if (activeScreen && activeScreen !== name) {
      const exitHook = onExitByScreen[activeScreen];
      if (typeof exitHook === 'function') {
        exitHook(name);
      }
    }
    Object.entries(screens).forEach(([key, node]) => {
      if (node && node.classList) {
        node.classList.toggle('screen--active', key === name);
      }
    });
    if (topbar) {
      topbar.hidden = !TOPBAR_SCREENS.has(name);
    }
    activeScreen = name;
    if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
      window.scrollTo(0, 0);
    }
    if (prevScreen !== null && prevScreen !== name) {
      const targetScreen = screens[name];
      if (targetScreen) {
        const activeEl = typeof document !== 'undefined' ? document.activeElement : null;
        const alreadyInside =
          activeEl && typeof targetScreen.contains === 'function' && targetScreen.contains(activeEl);
        if (!alreadyInside) {
          const labelledBy =
            typeof targetScreen.getAttribute === 'function'
              ? targetScreen.getAttribute('aria-labelledby')
              : null;
          const heading =
            (labelledBy && typeof document !== 'undefined' && document.getElementById(labelledBy)) ||
            targetScreen.querySelector?.('[tabindex="-1"], h1, h2');
          if (heading && typeof heading.focus === 'function') {
            heading.focus({ preventScroll: true });
          }
        }
      }
    }
    return activeScreen;
  }

  function getActiveScreen() {
    return activeScreen;
  }

  function openModal(node, focusTarget = null) {
    openAccessibleModal(node, focusTarget);
  }

  function closeModal(node) {
    closeAccessibleModal(node);
  }

  function isAnyModalOpen() {
    return modals.some((node) => Boolean(node && !node.hidden));
  }

  return {
    navigateTo,
    getActiveScreen,
    openModal,
    closeModal,
    isAnyModalOpen,
  };
}
