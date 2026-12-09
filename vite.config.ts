import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  const packageVersion = (
    JSON.parse(
      fs.readFileSync(path.resolve(__dirname, 'package.json'), 'utf8')
    ) as { version: string }
  ).version;
  const repositoryName = process.env.GITHUB_REPOSITORY?.split('/')[1];
  const base =
    process.env.VITE_BASE_PATH ??
    (process.env.GITHUB_ACTIONS === 'true' &&
    repositoryName &&
    !repositoryName.endsWith('.github.io')
      ? `/${repositoryName}/`
      : '/');

  return {
    base,
    define: {
      __APP_VERSION__: JSON.stringify(packageVersion),
    },
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'prepare-offline-assets',
        apply: 'build',
        closeBundle(): void {
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');

          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }

          if (!fs.existsSync(distDir)) {
            throw new Error('Build output is missing; cannot create offline asset manifest.');
          }

          const files: string[] = [];
          const collectFiles = (directory: string): void => {
            for (const entry of fs.readdirSync(directory, {withFileTypes: true})) {
              const absolutePath = path.join(directory, entry.name);
              if (entry.isDirectory()) {
                collectFiles(absolutePath);
              } else if (entry.isFile() && entry.name !== 'precache-manifest.json') {
                files.push(path.relative(distDir, absolutePath).split(path.sep).join('/'));
              }
            }
          };

          collectFiles(distDir);
          fs.writeFileSync(
            path.resolve(distDir, 'precache-manifest.json'),
            JSON.stringify(files.sort())
          );
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});