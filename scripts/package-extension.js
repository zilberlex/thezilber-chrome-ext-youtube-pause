const { ZipArchive } = require('archiver');
const { createWriteStream, existsSync, mkdirSync, readFileSync } = require('node:fs');
const path = require('node:path');

const projectRoot = path.resolve(__dirname, '..');
const manifest = JSON.parse(readFileSync(path.join(projectRoot, 'manifest.json'), 'utf8'));
const outputDirectory = path.join(projectRoot, 'dist');
const outputFile = path.join(outputDirectory, `youtube-pause-timer-${manifest.version}.zip`);
const runtimeFiles = new Set([
  'manifest.json',
  'service-worker.js',
  'overlay.js',
  'overlay-base.css',
  'overlay.css',
  'options.html',
  'options.css',
  'options.js',
  ...Object.values(manifest.icons || {}),
  ...Object.values(manifest.action?.default_icon || {}),
]);

for (const file of runtimeFiles) {
  if (typeof file !== 'string') {
    throw new Error(`Missing or invalid runtime file: ${file}`);
  }

  const absoluteFile = path.resolve(projectRoot, file);
  if (
    path.isAbsolute(file) ||
    !absoluteFile.startsWith(`${projectRoot}${path.sep}`) ||
    !existsSync(absoluteFile)
  ) {
    throw new Error(`Missing or invalid runtime file: ${file}`);
  }
}

mkdirSync(outputDirectory, { recursive: true });

async function packageExtension() {
  const output = createWriteStream(outputFile);
  const archive = new ZipArchive({ zlib: { level: 9 } });

  await new Promise((resolve, reject) => {
    archive.on('error', reject);
    output.on('error', reject);
    output.on('close', resolve);
    archive.pipe(output);
    for (const file of runtimeFiles) {
      archive.file(path.join(projectRoot, file), { name: file });
    }
    archive.finalize();
  });

  console.log(`Created ${path.relative(projectRoot, outputFile)} (${archive.pointer()} bytes).`);
}

packageExtension().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
