// Roadmap 023 item 1. Mechanical checks only — the things a reader cannot be
// relied on to catch and an LLM reviewer should never be asked to guess at.
// Judgement about whether code is *good* stays with /simplify and /code-review;
// this file only answers questions with one right answer.
//
// Deliberately permissive at the start: the goal was a baseline that passes on
// the tree as it stands, not a week of cleanup. Tighten a rule when a real bug
// gets through it, not on principle.
import js from '@eslint/js'
import globals from 'globals'
import tseslint from 'typescript-eslint'

export default tseslint.config(
  {
    // Build output, dependencies, and the Deno edge functions — those run on a
    // different runtime with different globals and are linted by Deno, not here.
    ignores: ['dist', 'node_modules', 'supabase/functions', 'scripts/garmin-sync', 'api/_bundle.mjs'],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      ecmaVersion: 2022,
      globals: globals.node,
    },
    rules: {
      // `_` prefix is the agreed "deliberately unused" marker — an unused
      // binding without one is a leftover.
      '@typescript-eslint/no-unused-vars': ['error', {
        argsIgnorePattern: '^_',
        varsIgnorePattern: '^_',
        caughtErrorsIgnorePattern: '^_',
      }],

      // Supabase rows arrive untyped and the app narrows them at the edges;
      // `any` there is honest. Flag it so it stays visible without failing.
      '@typescript-eslint/no-explicit-any': 'warn',
    },
  },
  {
    // Node scripts and config files: Node globals, not browser ones.
    files: ['scripts/**/*.mjs', '*.config.{js,ts}'],
    languageOptions: { globals: globals.node },
  },
  {
    // Tests get the Vitest globals and are allowed to be blunt.
    files: ['test/**/*.ts'],
    rules: { '@typescript-eslint/no-explicit-any': 'off' },
  },
)
