import js from '@eslint/js';

export default [
  js.configs.recommended,
  {
    files: ['app.js', 'js/**/*.js'],
    languageOptions: {
      ecmaVersion: 2023,
      sourceType: 'module',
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
        TextDecoder: 'readonly',
        URLSearchParams: 'readonly',
        atob: 'readonly',
        Uint8Array: 'readonly',
        requestAnimationFrame: 'readonly',
        cancelAnimationFrame: 'readonly',
        setTimeout: 'readonly',
        clearTimeout: 'readonly',
        Date: 'readonly'
      }
    }
  }
];
