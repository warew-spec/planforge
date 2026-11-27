import { cp, mkdir, copyFile } from 'node:fs/promises';

try {
  await mkdir('dist/src', { recursive: true });
  await copyFile('index.html', 'dist/index.html');
  await cp('src', 'dist/src', { recursive: true, force: true });
  console.log('Build sukses: Berkas statis siap di app/dist/');
} catch (err) {
  console.error('Build gagal:', err);
  process.exit(1);
}
