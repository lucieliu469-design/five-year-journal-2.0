/**
 * Five Years Journal - Main Application Controller
 * Initializes the app, sets up navigation, keyboard shortcuts,
 * and auto-save functionality.
 */
const App = (() => {
  let autoSaveTimer = null;
  let isInitialized = false;

  async function init() {
    if (isInitialized) return;

    document.getElementById('loading-screen').style.display = 'flex';
    document.getElementById('app-container').style.display = 'none';

    try {
      await DB.init();
    } catch (err) {
      document.getElementById('loading-screen').innerHTML =
        `<div class="load-error"><p>Failed to initialize database.</p><p class="error-detail">${err.message}</p><p>Please ensure IndexedDB is available in your browser.</p></div>`;
      return;
    }

    setupNavigation();
    setupDiaryModal();
    setupKeyboardShortcuts();
    setupAutoSave();
    await loadSettings();
    isInitialized = true;

    document.getElementById('loading-screen').style.display = 'none';
    document.getElementById('app-container').style.display = 'flex';

    UI.showView('dashboard');
  }

  function setupNavigation() {
    document.querySelectorAll('.nav-link').forEach(link => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        const view = link.dataset.view;
        UI.showView(view);
      });
    });

    document.getElementById('brand-link').addEventListener('click', (e) => {
      e.preventDefault();
      UI.showView('dashboard');
    });
  }

  function setupDiaryModal() {
    const modal = document.getElementById('diary-modal');
    const unsavedDialog = document.getElementById('unsaved-dialog');

    document.getElementById('btn-save-diary').addEventListener('click', () => {
      UI.saveDiary();
    });

    document.getElementById('btn-close-modal').addEventListener('click', () => {
      UI.closeDiaryModal();
    });

    document.getElementById('btn-close-modal-footer').addEventListener('click', () => {
      UI.closeDiaryModal();
    });

    document.getElementById('btn-delete-diary').addEventListener('click', () => {
      UI.deleteCurrentDiary();
    });

    document.getElementById('btn-add-attachment').addEventListener('click', () => {
      UI.addFileAttachment();
    });

    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        UI.closeDiaryModal();
      }
    });

    document.getElementById('btn-save-exit').addEventListener('click', () => {
      UI.handleUnsavedChoice('save');
    });

    document.getElementById('btn-cancel-exit').addEventListener('click', () => {
      UI.handleUnsavedChoice('cancel');
    });

    document.getElementById('btn-discard-exit').addEventListener('click', () => {
      UI.handleUnsavedChoice('discard');
    });

    unsavedDialog.addEventListener('click', (e) => {
      if (e.target === unsavedDialog) {
        UI.handleUnsavedChoice('cancel');
      }
    });
  }

  function setupKeyboardShortcuts() {
    document.addEventListener('keydown', (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' ||
          e.target.classList.contains('ql-editor')) {
        return;
      }

      switch (e.key.toLowerCase()) {
        case 'd':
          UI.showView('dashboard');
          break;
        case 'c':
          UI.showView('year');
          break;
        case 'p':
          UI.showView('proust');
          break;
        case 'f':
          UI.showView('search');
          break;
        case 's':
          UI.showView('settings');
          break;
        case 'n':
          e.preventDefault();
          UI.openDiaryEditor(dayjs().format('YYYY-MM-DD'));
          break;
        case 'escape':
          if (document.getElementById('unsaved-dialog').classList.contains('active')) {
            UI.handleUnsavedChoice('cancel');
          } else if (document.getElementById('diary-modal').classList.contains('active')) {
            UI.closeDiaryModal();
          }
          break;
      }
    });
  }

  function setupAutoSave() {
    setInterval(() => {
      const modal = document.getElementById('diary-modal');
      if (!modal.classList.contains('active')) return;

      const date = document.getElementById('diary-date').value;
      const title = document.getElementById('diary-title').value;

      if (date && title) {
        UI.saveDiary();
      }
    }, 60000);

    document.addEventListener('proustAnswerChanged', (e) => {
      if (autoSaveTimer) clearTimeout(autoSaveTimer);
      autoSaveTimer = setTimeout(() => {
        UI.saveProustAnswer(e.detail.questionId, e.detail.answer, e.detail.year);
      }, 1500);
    });
  }

  async function loadSettings() {
    const settings = await DB.getSettings();
    UI.applyTheme(settings.theme);
    document.documentElement.setAttribute('data-font', settings.fontSize || 'medium');
  }

  return { init };
})();

document.addEventListener('DOMContentLoaded', () => {
  App.init();
});
