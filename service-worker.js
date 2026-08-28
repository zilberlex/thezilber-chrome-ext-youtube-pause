const DEFAULT_DELAY = { minutes: 5, seconds: 0 };

chrome.action.onClicked.addListener(openTimerForActiveTab);

async function openTimerForActiveTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

  if (!tab?.id || !isYouTubeUrl(tab.url)) {
    return;
  }

  try {
    const { lastDelay, overlayCss } = await chrome.storage.local.get(['lastDelay', 'overlayCss']);
    const css = overlayCss || await loadDefaultCss();

    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ['overlay.js']
    });
    await chrome.tabs.sendMessage(tab.id, {
      type: 'open-timer',
      delay: normalizeDelay(lastDelay),
      css
    });
  } catch (error) {
    console.error('Unable to open the delayed-pause timer.', error);
  }
}

function normalizeDelay(delay) {
  const minutes = Number.isInteger(delay?.minutes) && delay.minutes >= 0 && delay.minutes <= 999
    ? delay.minutes
    : DEFAULT_DELAY.minutes;
  const seconds = Number.isInteger(delay?.seconds) && delay.seconds >= 0 && delay.seconds <= 59
    ? delay.seconds
    : DEFAULT_DELAY.seconds;

  return { minutes, seconds };
}

function isYouTubeUrl(url) {
  try {
    const hostname = new URL(url).hostname;
    return hostname === 'youtu.be' || hostname.endsWith('.youtu.be') || hostname === 'youtube.com' || hostname.endsWith('.youtube.com');
  } catch {
    return false;
  }
}

async function loadDefaultCss() {
  const response = await fetch(chrome.runtime.getURL('overlay.css'));
  return response.text();
}
