import { cp, mkdir, rm } from 'node:fs/promises';

await rm('site/preview', { recursive: true, force: true });
await mkdir('site/preview', { recursive: true });
await cp('dist', 'site/preview', { recursive: true });
