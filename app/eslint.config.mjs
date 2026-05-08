import globals from "globals";
import pluginJs from "@eslint/js";
import tseslint from "typescript-eslint";
import pluginReact from "eslint-plugin-react";


/** @type {import('eslint').Linter.Config[]} */
export default [
  { ignores: ["node_modules", ".next", "dist", "build", "e2e", "src/prisma/generated/**"] },
  { files: ["**/*.{js,mjs,cjs,ts,jsx,tsx}"] },
  { languageOptions: {
    globals: {
      ...globals.browser,
      ...globals.node,
    },
  }
  },
  pluginJs.configs.recommended,
  ...tseslint.configs.recommended,
  pluginReact.configs.flat.recommended,
  {
    settings: {
      react: {
        version: "detect",
      },
    },
  },
  {
    rules: {
      "require-jsdoc": "off",
      "no-unused-vars": "off",
      "arrow-parens": "off",
      "operator-linebreak": ["off"],
      "no-undef": "error",
      "@typescript-eslint/no-unused-vars": "warn",
      "@typescript-eslint/no-explicit-any": "warn",
      "max-len": "off",
      "object-curly-spacing": ["error", "always"],
      "padding-line-between-statements": [
        "error",
        { "blankLine": "always", "prev": "*", "next": "return" }
      ],
      "indent": ["error", 2, { "SwitchCase": 1 }],
      "react/jsx-indent": ["error", 2],
      "quotes": ["error", "double"],
      "semi": ["error", "always"],
      "brace-style": "off",
      "camelcase": "off",
      "react-hooks/exhaustive-deps": "off",
      "react/react-in-jsx-scope": "off",
      "no-empty-pattern": "off",
      "react/prop-types": "off",
      "react/no-unknown-property": "off",
    }
  }
];
