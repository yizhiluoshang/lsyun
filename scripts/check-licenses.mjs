import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const packageFile = path.join(root, 'package.json');
const packageMetadata = JSON.parse(fs.readFileSync(packageFile, 'utf8'));
const dependencies = {
  ...(packageMetadata.dependencies || {}),
  ...(packageMetadata.devDependencies || {}),
};

const allowedLicenses = new Set([
  'MIT',
  'Apache-2.0',
  'BSD-2-Clause',
  'BSD-3-Clause',
  'ISC',
  'BlueOak-1.0.0',
]);

function readLicense(license) {
  if (!license) return 'UNKNOWN';
  if (typeof license === 'string') return license;
  if (Array.isArray(license)) return license.map(readLicense).join(' OR ');
  if (Array.isArray(license.licenses)) return license.licenses.map((entry) => entry.license || entry).join(' OR ');
  if (license.license) return readLicense(license.license);
  return 'UNKNOWN';
}

function licenseTokens(license) {
  return license.split(/\s+OR\s+/).map((token) => token.trim()).filter(Boolean);
}

const failures = [];
for (const [name, version] of Object.entries(dependencies)) {
  const metadataFile = path.join(root, 'node_modules', name, 'package.json');
  if (!fs.existsSync(metadataFile)) {
    failures.push(`缺少依赖元数据：${name}@${version}`);
    continue;
  }

  const metadata = JSON.parse(fs.readFileSync(metadataFile, 'utf8'));
  const license = readLicense(metadata.license || metadata.licenses || 'UNKNOWN');
  const tokens = licenseTokens(license);
  const unauthorized = tokens.filter((token) => !allowedLicenses.has(token));

  if (unauthorized.length) {
    failures.push(`${name}@${version} 使用未允许的许可证：${license}`);
  } else {
    console.log(`${name}@${version}: ${license}`);
  }
}

if (failures.length) {
  console.error('\n许可证校验失败：\n' + failures.join('\n'));
  process.exit(1);
}

console.log('Dependency license checks passed.');
