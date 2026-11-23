/**
 * OpTerm Single Source of Truth Version Synchronizer
 * 
 * Source of truth: `version.json` at repository root.
 * This script synchronizes version across:
 * - package.json
 * - src-tauri/tauri.conf.json
 * - src-tauri/Cargo.toml
 * - src-tauri/installer.nsi
 * - LICENSE.txt
 * - src-tauri/LICENSE.txt
 * - docs/TERMS_AND_PRIVACY.md
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const versionJsonPath = path.join(rootDir, 'version.json');
if (!fs.existsSync(versionJsonPath)) {
  console.error('[sync-version] Error: version.json not found at root!');
  process.exit(1);
}

const versionData = JSON.parse(fs.readFileSync(versionJsonPath, 'utf8'));
const rawVersion = versionData.desktop || '1.0.1-no-sync';
// Extract clean semver numbers for NSIS VIProductVersion (e.g. 1.0.1 from 1.0.1-no-sync)
const semverMatch = rawVersion.match(/^(\d+)\.(\d+)\.(\d+)/);
const cleanSemver = semverMatch ? `${semverMatch[1]}.${semverMatch[2]}.${semverMatch[3]}` : '1.0.1';
const versionWithBuild = `${cleanSemver}.0`;

console.log(`[sync-version] Synchronizing all project files to version: ${rawVersion} (NSIS numeric: ${cleanSemver})...`);

// 1. package.json
const pkgJsonPath = path.join(rootDir, 'package.json');
if (fs.existsSync(pkgJsonPath)) {
  const pkg = JSON.parse(fs.readFileSync(pkgJsonPath, 'utf8'));
  pkg.version = rawVersion;
  fs.writeFileSync(pkgJsonPath, JSON.stringify(pkg, null, 2) + '\n');
  console.log('  ✓ Updated package.json');
}

// 2. src-tauri/tauri.conf.json
const tauriConfPath = path.join(rootDir, 'src-tauri', 'tauri.conf.json');
if (fs.existsSync(tauriConfPath)) {
  const tauriConf = JSON.parse(fs.readFileSync(tauriConfPath, 'utf8'));
  tauriConf.version = rawVersion;
  fs.writeFileSync(tauriConfPath, JSON.stringify(tauriConf, null, 2) + '\n');
  console.log('  ✓ Updated src-tauri/tauri.conf.json');
}

// 3. src-tauri/Cargo.toml
const cargoTomlPath = path.join(rootDir, 'src-tauri', 'Cargo.toml');
if (fs.existsSync(cargoTomlPath)) {
  let cargoContent = fs.readFileSync(cargoTomlPath, 'utf8');
  cargoContent = cargoContent.replace(/^version\s*=\s*"[^"]*"/m, `version = "${rawVersion}"`);
  fs.writeFileSync(cargoTomlPath, cargoContent);
  console.log('  ✓ Updated src-tauri/Cargo.toml');
}

// 4. LICENSE.txt & src-tauri/LICENSE.txt
const licensePaths = [
  path.join(rootDir, 'LICENSE.txt'),
  path.join(rootDir, 'src-tauri', 'LICENSE.txt'),
];
for (const lp of licensePaths) {
  if (fs.existsSync(lp)) {
    let licContent = fs.readFileSync(lp, 'utf8');
    licContent = licContent.replace(/Version:\s*[^\s|]+\s*\|/g, `Version: ${rawVersion} |`);
    fs.writeFileSync(lp, licContent);
    console.log(`  ✓ Updated ${path.relative(rootDir, lp)}`);
  }
}

// 5. docs/TERMS_AND_PRIVACY.md
const docTermsPath = path.join(rootDir, 'docs', 'TERMS_AND_PRIVACY.md');
if (fs.existsSync(docTermsPath)) {
  let docContent = fs.readFileSync(docTermsPath, 'utf8');
  docContent = docContent.replace(/\*\*Version:\*\*\s*[^\s|]+\s*\|/g, `**Version:** ${rawVersion} |`);
  fs.writeFileSync(docTermsPath, docContent);
  console.log('  ✓ Updated docs/TERMS_AND_PRIVACY.md');
}

// 6. src-tauri/installer.nsi
const nsiPath = path.join(rootDir, 'src-tauri', 'installer.nsi');
if (fs.existsSync(nsiPath)) {
  let nsiContent = fs.readFileSync(nsiPath, 'utf8');
  nsiContent = nsiContent.replace(/!define VERSION\s+"[^"]*"/g, `!define VERSION "${rawVersion}"`);
  nsiContent = nsiContent.replace(/!define VERSIONWITHBUILD\s+"[^"]*"/g, `!define VERSIONWITHBUILD "${versionWithBuild}"`);
  nsiContent = nsiContent.replace(/VIAddVersionKey\s+"OriginalFilename"\s+"[^"]*"/g, `VIAddVersionKey "OriginalFilename" "OpTerm_${rawVersion}_x64-setup.exe"`);
  fs.writeFileSync(nsiPath, nsiContent);
  console.log('  ✓ Updated src-tauri/installer.nsi');
}

console.log('[sync-version] Successfully synchronized all files to single source of truth!');
