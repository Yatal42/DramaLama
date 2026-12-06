import { cp, mkdir, rm } from 'node:fs/promises';

await rm('site', { recursive: true, force: true });
await mkdir('site', { recursive: true });
await cp('dist', 'site', { recursive: true });
