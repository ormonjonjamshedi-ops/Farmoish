import js from '@eslint/js';
import tseslint from 'typescript-eslint';

const noImport = (group) => ({ 'no-restricted-imports': ['error', { patterns: [{ group, message: 'ADR-0002: only src/contracts is shared.' }] }] });

export default tseslint.config(
  { ignores: ['**/dist/**', '**/.next/**', '**/node_modules/**', '.claude/**', '.local/**', 'src/web/next-env.d.ts', 'index.js'] },
  js.configs.recommended,
  tseslint.configs.recommended,
  { files: ['**/*.mjs'], languageOptions: { globals: { process: 'readonly', console: 'readonly', URL: 'readonly' } } },
  { files: ['src/api/**'], rules: noImport(['**/web/**', '@farmoish/web']) },
  { files: ['src/web/**'], rules: noImport(['**/api/src/**', '@farmoish/api']) },
);
