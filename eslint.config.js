import js from '@eslint/js';

export default [
  js.configs.recommended,
  {
    files: ['app.js'],
    languageOptions: {
      ecmaVersion: 2023,
      sourceType: 'script',
      globals: {
        console: 'readonly',
        document: 'readonly',
        navigator: 'readonly',
        location: 'readonly',
        window: 'readonly',
        getComputedStyle: 'readonly',
        matchMedia: 'readonly',
        MutationObserver: 'readonly',
        Element: 'readonly',
        requestAnimationFrame: 'readonly',
        cancelAnimationFrame: 'readonly',
        setTimeout: 'readonly',
        clearTimeout: 'readonly',
        Date: 'readonly'
      }
    }
  }
];
