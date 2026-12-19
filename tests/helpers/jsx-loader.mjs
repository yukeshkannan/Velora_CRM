import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const esbuild = require('esbuild');

export async function resolve(specifier, context, nextResolve) {
  if (specifier === 'react-hot-toast') {
    return { url: 'virtual:mock-toast', shortCircuit: true };
  }
  if (specifier.endsWith('.css')) {
    return { url: 'virtual:empty-css', shortCircuit: true };
  }
  if (
    (specifier.startsWith('./') || specifier.startsWith('../')) &&
    context.parentURL?.includes('/apps/client/src/') &&
    !path.extname(specifier)
  ) {
    const parentDir = path.dirname(fileURLToPath(context.parentURL));
    for (const ext of ['.jsx', '.js']) {
      const candidate = path.resolve(parentDir, specifier + ext);
      if (fs.existsSync(candidate)) {
        return { url: pathToFileURL(candidate).href, shortCircuit: true };
      }
    }
  }
  return nextResolve(specifier, context);
}

export async function load(url, context, nextLoad) {
  if (url === 'virtual:mock-toast') {
    return {
      format: 'module',
      shortCircuit: true,
      source: 'const toast = Object.assign(() => {}, { success: () => {}, error: () => {}, loading: () => "id", dismiss: () => {} }); export { toast }; export const Toaster = () => null; export default toast;',
    };
  }
  if (url === 'virtual:empty-css') {
    return {
      format: 'module',
      shortCircuit: true,
      source: 'export default {};',
    };
  }
  if (url.startsWith('file://') && (url.endsWith('.jsx') || url.includes('/apps/client/src/'))) {
    const filePath = fileURLToPath(url);
    let source = fs.readFileSync(filePath, 'utf8');
    source = source.replaceAll('import.meta.env', '(globalThis.__VITE_ENV__ || {})');
    const result = esbuild.transformSync(source, {
      loader: filePath.endsWith('.jsx') ? 'jsx' : 'js',
      jsx: 'automatic',
      format: 'esm',
      sourcemap: 'inline',
      sourcefile: filePath,
    });
    return {
      format: 'module',
      shortCircuit: true,
      source: result.code,
    };
  }
  return nextLoad(url, context);
}
