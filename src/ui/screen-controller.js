import { closeAccessibleModal, openAccessibleModal } from './a11y-modal.js';

const TOPBAR_SCREENS = new Set(['prep', 'summary', 'memory', 'progress']);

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
