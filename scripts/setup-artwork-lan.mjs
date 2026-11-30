import { execFileSync } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { X509Certificate } from 'node:crypto';
import { createCA, createCert } from 'mkcert';

// Prefer the actual Wi-Fi/Ethernet route, excluding VPN/TUN and virtual adapters.
const query = `$OutputEncoding=[Console]::OutputEncoding=[Text.UTF8Encoding]::new(); ` +
  `Get-NetIPConfiguration | Where-Object { $_.IPv4DefaultGateway -and $_.NetAdapter.HardwareInterface } | ` +
  `Select-Object -First 1 @{n='interface';e={$_.InterfaceAlias}},` +
  `@{n='ip';e={$_.IPv4Address.IPAddress}},@{n='gateway';e={$_.IPv4DefaultGateway.NextHop}} | ConvertTo-Json -Compress`;
let lan;
try { lan = JSON.parse(execFileSync('powershell.exe', ['-NoProfile', '-Command', query], { encoding: 'utf8' }).trim()); }
catch { throw new Error('Не найдена активная физическая сеть. Подключите ноутбук к Wi-Fi или раздаче телефона.'); }
if (!lan?.ip) throw new Error('У Wi-Fi нет IPv4-адреса.');
await mkdir('.certs', { recursive: true });
await mkdir('.local', { recursive: true });
let ca;
try {
  ca = { key: await readFile('.certs/ca.key', 'utf8'), cert: await readFile('.certs/ca.crt', 'utf8') };
  if (!new X509Certificate(ca.cert).subject.includes('Cultural Trace Local CA')) throw new Error('Replace invalid legacy subject encoding');
}
catch {
  // mkcert/node-forge expects ASCII in these X.509 distinguished-name fields.
  ca = await createCA({ organization: 'Cultural Trace Local CA', countryCode: 'RU',
    state: 'Moscow', locality: 'Moscow', validity: 365 });
  await writeFile('.certs/ca.key', ca.key, { mode: 0o600 });
  await writeFile('.certs/ca.crt', ca.cert);
}
const domains = [...new Set(['localhost', '127.0.0.1', lan.ip])];
const cert = await createCert({ ca, domains, validity: 90 });
await writeFile('.certs/cert.key', cert.key, { mode: 0o600 });
await writeFile('.certs/cert.crt', cert.cert + ca.cert);
const hotspot = process.argv.includes('--hotspot');
const data = { ...lan, phoneModel: 'Samsung Galaxy S25 Ultra', computerModel: 'HONOR PN-WXX', browser: 'Google Chrome',
  phoneIp: hotspot ? lan.gateway : null, hotspot, url: `https://${lan.ip}:3000`,
  pages: 'https://gudalex61.github.io/cultural-influence-frontend/',
  certificateDomains: domains, caFingerprint: new X509Certificate(ca.cert).fingerprint256 };
await writeFile('.local/artwork-lan.json', JSON.stringify(data, null, 2) + '\n');
console.log(`Ноутбук: ${lan.ip}; шлюз: ${lan.gateway}; ${lan.interface}`);
console.log(`Приложение: ${data.url}/artwork_excerpts`);
if (hotspot) console.log(`Samsung S25 Ultra (точка доступа): ${data.phoneIp}`);
console.log('Публичный сертификат CA: .certs/ca.crt; ключи остаются в .certs и исключены из Git.');
console.log('Для доверия на ПК: certutil -user -addstore Root .certs/ca.crt');
console.log('На Samsung установите только ca.crt: Настройки → Безопасность → Другие параметры → Установить сертификат → Сертификат CA.');

if (hotspot) {
  await writeFile('documentation/artwork-deployment.json', JSON.stringify({ip:lan.ip,phoneIp:lan.gateway,measured:new Date().toLocaleDateString('ru-RU')},null,2)+'\n');
  await import('./update-artwork-deployment.mjs');
}
