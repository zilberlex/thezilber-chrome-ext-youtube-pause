# Publishing To Chrome Web Store

## Release Check

1. Update `manifest.json` with a higher `version` for every store upload.
2. Run the local checks:

   ```sh
   pnpm test:visual
   pnpm package
   ```

3. Upload `dist/youtube-pause-timer-<version>.zip`. The archive has `manifest.json` at its root and contains only extension runtime files.
4. Load the unpacked extension in Chrome and test it on a YouTube video before submission.

## Store Listing

Use the manifest name and description as the short listing details. In the Developer Dashboard, add:

- A detailed description that explains the timer, the toolbar action, the keyboard shortcut, and the CSS theme editor.
- An appropriate category and the listing language.
- The 128x128 store icon and at least one 1280x800 screenshot showing the timer on YouTube.
- A support URL or monitored support contact.
- A homepage and promotional images only when they are available and accurate.

Do not claim affiliation with YouTube or Google.

## Privacy Fields

Use the following text as a starting point and keep it accurate if the extension changes.

**Single purpose**

> Lets a user set a one-time delay that pauses the current YouTube video.

**Permission justifications**

- `activeTab`: Accesses only the tab where the user invokes the extension, so it can operate on the current YouTube video.
- `scripting`: Injects the timer interface and pauses the current page's video after the selected delay.
- `storage`: Stores the most recently selected delay and optional user-selected overlay CSS locally in Chrome.

**Remote code**

> No remote code is used. All executable code and styles are packaged with the extension.

**Data use**

> The extension does not collect, transmit, sell, or share user data. Timer preferences and optional CSS customizations remain in local Chrome extension storage.

Complete the dashboard privacy questionnaire consistently with these statements. Add a public privacy-policy URL if the dashboard requires one or if the extension's data practices change.

## Reviewer Instructions

No account or credentials are required. A reviewer can:

1. Open a video at `youtube.com`.
2. Select the **YouTube Pause Timer** toolbar icon or press `Ctrl+Shift+P`.
3. Enter a delay and select **Start timer**.
4. Confirm that the page video pauses when the countdown ends.
5. Open the extension **Options** page to edit and save the overlay CSS.

## Before Publishing

- Enable two-step verification for the publisher account.
- Select the intended visibility and distribution regions.
- Verify the listing, privacy disclosures, screenshots, support contact, and uploaded version are accurate.
- Review the current Chrome Web Store Program Policies before submitting.
