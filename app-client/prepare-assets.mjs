import { copyFile } from 'node:fs/promises';

await copyFile(new URL('../public/liangjia.png', import.meta.url), new URL('./ui/logo.png', import.meta.url));
