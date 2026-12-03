import { hostname, networkInterfaces } from 'node:os';

const port = process.env.PROD_PORT || '4343';
const nets = networkInterfaces();
let localIp = '192.168.x.x';

for (const name of Object.keys(nets)) {
  for (const net of nets[name] ?? []) {
    if (net.family === 'IPv4' && !net.internal) {
      if (net.address.startsWith('192.168.') || net.address.startsWith('10.0.')) {
        localIp = net.address;
        break;
      }
      localIp = net.address;
    }
  }
}

const host = hostname().toLowerCase();

console.log('\n  ╭─────────────────────────────────────────────────────────────╮');
console.log('  │  💰 FINANCE TRACKER — PRODUÇÃO ATIVA                        │');
console.log('  ├─────────────────────────────────────────────────────────────┤');
console.log(`  │  💻 Desktop:       http://localhost:${port}/                   │`);
console.log(`  │  📱 Celular (LAN): http://${localIp}:${port}/                │`);
console.log(`  │  🔒 Tailscale:     http://${host}:${port}/                   │`);
console.log(`  │  📖 Swagger API:   http://localhost:${port}/docs               │`);
console.log(`  │  💓 Health Check:  http://localhost:${port}/api/health         │`);
console.log('  ╰─────────────────────────────────────────────────────────────╯\n');
