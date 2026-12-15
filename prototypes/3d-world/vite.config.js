import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';
const here=path=>fileURLToPath(new URL(path,import.meta.url));
export default defineConfig({
  base:'./',
  server:{fs:{allow:[here('./'),here('../../docs/')] }},
  build:{rollupOptions:{input:{legacy:here('./index.html'),l01:here('./l01.html'),gate:here('./gate-sample.html'),gateRefined:here('./gate-refined.html'),gateTower:here('./gate-tower.html'),gateRuntime:here('./gate-runtime.html'),guardian:here('./guardian-study.html'),guardianAssembly:here('./guardian-assembly.html')}}},
});
