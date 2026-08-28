const CSS_KEY = 'overlayCss';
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
  await chrome.storage.local.set({ [CSS_KEY]: textarea.value });
  status.textContent = 'Styles saved.';
});

restoreButton.addEventListener('click', () => {
  textarea.value = defaultCss;
  status.textContent = 'Default styles loaded. Save to apply them.';
});

discardButton.addEventListener('click', async () => {
  await loadSavedCss();
  status.textContent = 'Unsaved changes discarded.';
});

async function loadSavedCss() {
  const saved = await chrome.storage.local.get(CSS_KEY);
  textarea.value = saved[CSS_KEY] ?? defaultCss;
}
