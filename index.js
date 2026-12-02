const fs = require('fs');
const path = require('path');

// Default values written by `npm run create:env`. Keys listed here are always set to
// these values; any other keys already in the file are kept as they are.
const apiEnv = {
  APP_TOKEN_KEY: 'MIGRATION_V2',
  PORT: '5001',
  // Must match the values build.sh uses to encrypt the SSO credentials in app.json,
  // otherwise the API cannot decrypt them and the OAuth callback fails.
  MANIFEST_ENCRYPT_KEY: 'mig-tool-secret-key-2026',
  MANIFEST_ENCRYPT_SALT: 'mig-tool-salt-2026',
};
const uiEnv = {
  VITE_WEBSITE_BASE_URL: '"http://localhost:3000/"',
  VITE_BASE_API_URL: '"http://localhost:5001/"',
  VITE_API_VERSION: 'v2',
  VITE_HOST: '"http://localhost:3000"',
  VITE_UPLOAD_SERVER: '"http://localhost:4002/"',
  VITE_OFFLINE_CMS: 'true',
};
const uploadAPIEnv = {
  PORT: '4002',
  NODE_BACKEND_API: 'http://localhost:5001',
};

const envFiles = {
  API: { filePath: path.join(__dirname, 'api', 'production.env'), defaults: apiEnv },
  UI: { filePath: path.join(__dirname, 'ui', '.env.local'), defaults: uiEnv },
  'Upload-API': { filePath: path.join(__dirname, 'upload-api', '.env'), defaults: uploadAPIEnv },
};

/**
 * Applies `defaults` to the contents of an existing env file: lines for keys in
 * `defaults` are replaced, missing keys are appended, and every other line
 * (extra keys, comments) is left untouched.
 */
const mergeEnv = (existing, defaults) => {
  const written = new Set();
  const lines = existing.split(/\r?\n/).map((line) => {
    const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=/);
    const key = match?.[1];
    if (!key || !Object.prototype.hasOwnProperty.call(defaults, key)) return line;
    if (written.has(key)) return null; // drop duplicate definitions of a managed key
    written.add(key);
    return `${key}=${defaults[key]}`;
  });

  const kept = lines.filter((line) => line !== null);
  while (kept.length && kept[kept.length - 1].trim() === '') kept.pop();

  Object.entries(defaults).forEach(([key, value]) => {
    if (!written.has(key)) kept.push(`${key}=${value}`);
  });

  return `${kept.join('\n')}\n`;
};

const createEnvFiles = () => {
  Object.entries(envFiles).forEach(([name, { filePath, defaults }]) => {
    try {
      fs.mkdirSync(path.dirname(filePath), { recursive: true });
      const existing = fs.existsSync(filePath) ? fs.readFileSync(filePath, 'utf8') : '';
      fs.writeFileSync(filePath, mergeEnv(existing, defaults));
      console.log(`The ${name} environment file has been successfully created.`);
    } catch (err) {
      console.error('Error creating env file', { name, filePath, error: err });
      process.exitCode = 1;
    }
  });
};

createEnvFiles();
