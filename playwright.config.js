const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  testDir: './tests',
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    browserName: 'chromium',
    colorScheme: 'dark',
    deviceScaleFactor: 1,
    viewport: { width: 1280, height: 720 },
  },
});
