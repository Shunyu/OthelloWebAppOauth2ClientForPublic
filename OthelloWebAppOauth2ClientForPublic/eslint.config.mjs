import js from '@eslint/js';
import { defineConfig } from 'eslint/config';
import tseslint from 'typescript-eslint';
import globals from 'globals';
import prettier from 'eslint-config-prettier';
import eslintReact from '@eslint-react/eslint-plugin';
import reactHooks from 'eslint-plugin-react-hooks';

export default defineConfig(
  {
    ignores: [
      '**/node_modules/**',
      'src/main/resources/static/js/**',
      '**/*.js.map',
    ],
  },

  {
    files: [
      'src/main/resources/ts/**/*.{ts,tsx}',
    ],

    extends: [
      // JavaScript
      js.configs.recommended,

      // TypeScript
      tseslint.configs.strictTypeChecked,
      tseslint.configs.stylisticTypeChecked,
      
      // React
      eslintReact.configs['strict-type-checked'],
      // React Hooks との競合を回避
      eslintReact.configs['disable-conflict-eslint-plugin-react-hooks'],

      // React Hooks
      reactHooks.configs.flat.recommended,
      
      // Prettier
      prettier,
    ],

    languageOptions: {
      globals: {
        ...globals.browser,
      },

      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },

    rules: {
      // Console
      'no-console': [
        'warn',
        {
          allow: ['info', 'warn', 'error'],
        },
      ],

      // JavaScript
      'no-debugger': 'error',
      'eqeqeq': ['error', 'always'],
      'curly': ['error', 'all'],

      // ========================================
      // TypeScript
      // ========================================

      // 型のみのインポートには import type を使用する
      '@typescript-eslint/consistent-type-imports': [
        'error',
        {
          prefer: 'type-imports',
          fixStyle: 'separate-type-imports',
        },
      ],

      // 型定義には interface を優先して使用する
      '@typescript-eslint/consistent-type-definitions': [
        'error',
        'interface',
      ],

      // 配列型の記述方法を統一する（単純な型は T[]、複雑な型は Array<T>）
      '@typescript-eslint/array-type': [
        'error',
        {
          default: 'array-simple',
        },
      ],

      // 型指定のみのインポートにはトップレベルの import type を使用する
      '@typescript-eslint/no-import-type-side-effects': 'error',

      // 不要な名前空間修飾を禁止する
      '@typescript-eslint/no-unnecessary-qualifier': 'error',

      // 関数の戻り値の型を明示する
      '@typescript-eslint/explicit-function-return-type': [
        'error',
        {
          allowExpressions: false,
          allowTypedFunctionExpressions: false,
          allowHigherOrderFunctions: false,
          allowDirectConstAssertionInArrowFunctions: false,
        },
      ],

      // 型アサーションの記述方法を統一する
      '@typescript-eslint/consistent-type-assertions': [
        'error',
        {
          assertionStyle: 'as',
          objectLiteralTypeAssertions: 'never',
        },
      ],

      // 型を狭める危険な型アサーションを禁止する
      '@typescript-eslint/no-unsafe-type-assertion': 'error',

      // 条件式での曖昧な真偽値判定を禁止する
      '@typescript-eslint/strict-boolean-expressions': [
        'error',
        {
          allowString: false,
          allowNumber: false,
          allowNullableObject: false,
          allowNullableBoolean: false,
          allowNullableString: false,
          allowNullableNumber: false,
        },
      ],

      // switch 文で Union 型などの全ケースを網羅する
      '@typescript-eslint/switch-exhaustiveness-check': 'error',

      // Promise を void 戻り値が期待される場所で誤って使用することを禁止する
      '@typescript-eslint/no-misused-promises': [
        'error',
        {
          checksVoidReturn: true,
        },
      ],

      // Promise を返す関数には async を付ける
      '@typescript-eslint/promise-function-async': 'error',

      // try-catch 内での不要な await を避け、適切な return await を要求する
      '@typescript-eslint/return-await': [
        'error',
        'in-try-catch',
      ],

      // Object や Function などの曖昧な型定義を禁止する
      '@typescript-eslint/no-restricted-types': [
        'error',
        {
          types: {
            Object: {
              message: 'object型または具体的な型を使用してください。',
            },
            Function: {
              message: '具体的な関数型を定義してください。',
            },
          },
        },
      ],

      // 不適切な this の使用を禁止する
      '@typescript-eslint/no-invalid-this': 'error',

      // 不要なコンストラクター引数プロパティへの再代入を禁止する
      '@typescript-eslint/no-unnecessary-parameter-property-assignment': 'error',

      // 不要な export {} を禁止する
      '@typescript-eslint/no-useless-empty-export': 'error',

      // デフォルト引数は最後に定義する
      '@typescript-eslint/default-param-last': 'error',

      // private メンバーを中心に、コンストラクター外で変更されないものに readonly を要求する
      '@typescript-eslint/prefer-readonly': 'error',

      // Array.prototype.sort() では比較関数を明示する
      '@typescript-eslint/require-array-sort-compare': 'error',
 
      // 変数・関数・クラスなどの名前のシャドーイングを禁止する
      '@typescript-eslint/no-shadow': 'error',

      // 定義前の変数・クラスなどの使用を禁止する
      '@typescript-eslint/no-use-before-define': [
        'error',
        {
          functions: false,
          classes: true,
          variables: true,
          typedefs: false,
        },
      ],

      // 関数の引数には可能な限り読み取り専用の型を使用する
      '@typescript-eslint/prefer-readonly-parameter-types': 'off',

      // TypeScript のコメントディレクティブの不適切な使用を禁止する
      '@typescript-eslint/ban-ts-comment': [
        'error',
        {
          'ts-expect-error': 'allow-with-description',
          'ts-ignore': true,
          'ts-nocheck': true,
          'ts-check': false,
          minimumDescriptionLength: 10,
        },
      ],

      // ========================================
      // React
      // ========================================

      // JSX で未知の DOM プロパティの使用を禁止する
      '@eslint-react/dom-no-unknown-property': 'error',

      // JSX の key の重複を禁止する
      '@eslint-react/no-duplicate-key': 'error',

      // 主に memo や forwardRef の匿名コンポーネントについて、コンポーネントの displayName の設定漏れを禁止する
      '@eslint-react/no-missing-component-display-name': 'error',

      // props のスプレッドによる暗黙的な key の受け渡しを禁止する
      '@eslint-react/no-implicit-key': 'error',

      // React Context の displayName の設定漏れを禁止する
      '@eslint-react/no-missing-context-display-name': 'error',

      // props のスプレッドによる暗黙的な children の受け渡しを禁止する
      '@eslint-react/no-implicit-children': 'error',

      // 主にクラスコンポーネントで未使用の state 定義を検出する
      '@eslint-react/no-unused-state': 'error',

      // JSX の style 属性に文字列を指定することを禁止する
      '@eslint-react/dom-no-string-style-prop': 'error',
    },
  },
);
