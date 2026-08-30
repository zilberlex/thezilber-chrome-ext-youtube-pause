(() => {
  const BADGE_EXIT_DURATION = 1000;

  if (globalThis.__youtubeDelayedPauseOverlayInstalled) {
    return;
  }

  globalThis.__youtubeDelayedPauseOverlayInstalled = true;

  const state = {
    timer: null,
    host: null,
    style: null,
    dialog: null,
    badge: null,
    badgeMessage: null,
    badgeHideTimer: null,
  };

  chrome.runtime.onMessage.addListener((message) => {
    if (message?.type === "open-timer") {
      openTimerDialog(message.delay, message.css);
    }
  });

  function openTimerDialog(delay, css) {
    ensureOverlay(css);
    state.dialog.querySelector(".yt-pause-minutes").value = delay.minutes;
    state.dialog.querySelector(".yt-pause-seconds").value = delay.seconds;
    state.dialog.querySelector(".yt-pause-status").textContent = "";
    if (!state.dialog.open) {
      state.dialog.showModal();
    }
    state.dialog.querySelector(".yt-pause-minutes").focus();
  }

  function ensureOverlay(css) {
    if (!state.host) {
      state.host = document.createElement("div");
      state.host.id = "yt-pause-root";
      state.style = document.createElement("style");
      state.host.append(state.style, createOverlayMarkup());
      document.body.append(state.host);
      bindOverlayEvents();
    }

    state.style.textContent = css;
  }

  function createOverlayMarkup() {
    const fragment = document.createDocumentFragment();
    const dialog = document.createElement("dialog");
    const badge = document.createElement("button");

    dialog.className = "yt-pause-dialog";
    dialog.setAttribute("aria-labelledby", "yt-pause-title");
    dialog.innerHTML = `
      <h1 class="yt-pause-title" id="yt-pause-title">YouTube Pause Timer</h1>
      <form class="yt-pause-form">
        <div class="yt-pause-fields">
          <label class="yt-pause-label">
            <span>Minutes</span>
            <input class="yt-pause-input yt-pause-minutes" type="number" min="0" max="999" step="1" inputmode="numeric" required>
          </label>
          <label class="yt-pause-label">
            <span>Seconds</span>
            <input class="yt-pause-input yt-pause-seconds" type="number" min="0" max="59" step="1" inputmode="numeric" required>
          </label>
        </div>
        <p class="yt-pause-status" role="status" aria-live="polite"></p>
        <div class="yt-pause-actions">
          <button class="yt-pause-cancel" type="button">Cancel</button>
          <button class="yt-pause-start" type="submit">Start timer</button>
        </div>
      </form>
    `;
    badge.className = "yt-pause-badge";
    badge.type = "button";
    badge.setAttribute("aria-label", "Cancel pause timer");
    badge.innerHTML = `
      <span class="yt-pause-badge-message"></span>
      <span class="yt-pause-badge-dismiss" aria-hidden="true">Cancel pause</span>
    `;
    badge.hidden = true;

    fragment.append(dialog, badge);
    return fragment;
  }

  function bindOverlayEvents() {
    state.dialog = state.host.querySelector(".yt-pause-dialog");
    state.badge = state.host.querySelector(".yt-pause-badge");
    state.badgeMessage = state.host.querySelector(".yt-pause-badge-message");

    state.dialog
      .querySelector(".yt-pause-form")
      .addEventListener("submit", startTimerFromForm);
    state.dialog
      .querySelector(".yt-pause-cancel")
      .addEventListener("click", closeTimerDialog);
    state.badge.addEventListener("click", () => state.timer?.cancel());
    state.dialog.addEventListener("click", closeDialogFromBackdrop);
    state.dialog.addEventListener("cancel", (event) => {
      event.preventDefault();
      closeTimerDialog();
    });
    state.dialog.addEventListener("keydown", stopKeyboardEvent);
    state.dialog.addEventListener("keyup", stopKeyboardEvent);
    state.dialog.addEventListener("keypress", stopKeyboardEvent);
  }

  function stopKeyboardEvent(event) {
    event.stopPropagation();

    if (event.key === "Escape") {
      event.preventDefault();
      closeTimerDialog();
    }
  }

  function closeDialogFromBackdrop(event) {
    if (event.target !== state.dialog) {
      return;
    }

    const { bottom, left, right, top } = state.dialog.getBoundingClientRect();
    if (
      event.clientX < left ||
      event.clientX > right ||
      event.clientY < top ||
      event.clientY > bottom
    ) {
      closeTimerDialog();
    }
  }

  function closeTimerDialog() {
    if (state.dialog.open) {
      state.dialog.close();
    }
  }

  async function startTimerFromForm(event) {
    event.preventDefault();

    if (!event.currentTarget.checkValidity()) {
      event.currentTarget.reportValidity();
      return;
    }

    const delay = readDelay();
    if (!delay) {
      state.dialog.querySelector(".yt-pause-status").textContent =
        "Enter a delay above zero.";
      return;
    }

    await chrome.storage.local.set({ lastDelay: delay });
    closeTimerDialog();
    startTimer(delay.minutes * 60 + delay.seconds);
  }

  function readDelay() {
    const minutes = Number(
      state.dialog.querySelector(".yt-pause-minutes").value,
    );
    const seconds = Number(
      state.dialog.querySelector(".yt-pause-seconds").value,
    );

    if (
      !Number.isInteger(minutes) ||
      !Number.isInteger(seconds) ||
      minutes < 0 ||
      minutes > 999 ||
      seconds < 0 ||
      seconds > 59 ||
      minutes * 60 + seconds === 0
    ) {
      return null;
    }

    return { minutes, seconds };
  }

  function startTimer(delaySeconds) {
    state.timer?.cancel();

    const endTime = Date.now() + delaySeconds * 1000;
    const updateBadge = () => {
      const remaining = Math.max(0, Math.ceil((endTime - Date.now()) / 1000));
      const minutes = Math.floor(remaining / 60);
      const seconds = String(remaining % 60).padStart(2, "0");
      showBadge(`Pausing in ${minutes}:${seconds}`, true);
    };
    const interval = window.setInterval(updateBadge, 250);
    updateBadge();

    const timeout = window.setTimeout(() => {
      window.clearInterval(interval);
      if (state.timer !== timer) {
        return;
      }

      state.timer = null;
      const video = document.querySelector("video");
      video?.pause();
      showBadge(video ? "Paused" : "No video found", false);
      window.requestAnimationFrame(dismissBadge);
    }, delaySeconds * 1000);

    const timer = {
      cancel() {
        window.clearInterval(interval);
        window.clearTimeout(timeout);
        if (state.timer === timer) {
          state.timer = null;
        }
        dismissBadge();
      },
    };
    state.timer = timer;
  }

  function showBadge(message, canCancel) {
    window.clearTimeout(state.badgeHideTimer);
    state.badgeHideTimer = null;
    state.badge.hidden = false;
    state.badge.classList.remove("yt-pause-badge-exiting");
    state.badge.disabled = !canCancel;
    state.badge.setAttribute("aria-label", canCancel ? "Cancel pause timer" : message);
    state.badgeMessage.textContent = message;
  }

  function dismissBadge() {
    if (state.badge.hidden || state.badge.classList.contains("yt-pause-badge-exiting")) {
      return;
    }

    state.badge.disabled = true;
    state.badge.classList.add("yt-pause-badge-exiting");
    window.clearTimeout(state.badgeHideTimer);
    state.badgeHideTimer = window.setTimeout(() => {
      state.badge.hidden = true;
      state.badge.classList.remove("yt-pause-badge-exiting");
      state.badgeHideTimer = null;
    }, BADGE_EXIT_DURATION);
  }
})();
