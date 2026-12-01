/**
 * Runs `npm run build` in every migration-* package that has a package.json.
 *
 * Kept in Node (rather than a shell loop in package.json) so `npm run build` and
 * `npm run start` work the same in cmd/PowerShell on Windows and in sh/bash.
 */
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const root = path.resolve(__dirname, '..');

const packages = fs
  .readdirSync(root, { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && entry.name.startsWith('migration-'))
  .map((entry) => entry.name)
  .filter((name) => fs.existsSync(path.join(root, name, 'package.json')))
  .sort();

for (const name of packages) {
  console.log(`\n> Building ${name}`);
  // npm is a .cmd shim on Windows, which Node can only start through a shell.
  // No user input is passed as arguments, so the shell is safe here.
  const result = spawnSync('npm', ['run', 'build'], {
    cwd: path.join(root, name),
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });

  if (result.error) {
    console.error(`Failed to run the build for ${name}:`, result.error);
    process.exit(1);
  }
  if (result.status !== 0) {
    console.error(`Build failed for ${name} (exit code ${result.status}).`);
    process.exit(result.status ?? 1);
  }
}
