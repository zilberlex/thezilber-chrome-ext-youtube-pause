const THEME_KEY = 'overlayTheme';
const THEME_VERSION_KEY = 'overlayThemeVersion';
const THEME_VERSION = 6;
const form = document.querySelector('#styles-form');
const textarea = document.querySelector('#styles');
const restoreButton = document.querySelector('#restore');
const discardButton = document.querySelector('#discard');
const status = document.querySelector('#status');

let defaultCss = '';

initialize();

async function initialize() {
  defaultCss = await fetch(chrome.runtime.getURL('overlay.css')).then((response) => response.text());
  await loadSavedCss();
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  await chrome.storage.local.set({ [THEME_KEY]: textarea.value, [THEME_VERSION_KEY]: THEME_VERSION });
  status.textContent = 'Theme saved.';
});

restoreButton.addEventListener('click', () => {
  textarea.value = defaultCss;
  status.textContent = 'Default theme loaded. Save to apply it.';
});

discardButton.addEventListener('click', async () => {
  await loadSavedCss();
  status.textContent = 'Unsaved changes discarded.';
});

async function loadSavedCss() {
  const saved = await chrome.storage.local.get([THEME_KEY, THEME_VERSION_KEY]);
  if (saved[THEME_VERSION_KEY] !== THEME_VERSION) {
    textarea.value = defaultCss;
    await chrome.storage.local.set({ [THEME_KEY]: defaultCss, [THEME_VERSION_KEY]: THEME_VERSION });
    return;
  }

  textarea.value = saved[THEME_KEY] || defaultCss;
}
