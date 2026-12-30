// @ts-check

import eslint from "@eslint/js";
import { defineConfig } from "eslint/config";
import tseslint from "typescript-eslint";
import eslintConfigPrettier from "eslint-config-prettier/flat";

export default defineConfig(
  eslint.configs.recommended,
  tseslint.configs.recommended,
  {
    rules: {
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_", caughtErrorsIgnorePattern: "^_" },
      ],
    },
  },
  {
    // Übernommen aus der Animated Weather Card; nah am Original, damit sich Änderungen vergleichen lassen
    files: ["src/fx/**/*.ts"],
    rules: { "@typescript-eslint/no-explicit-any": "off" },
  },
  eslintConfigPrettier
);
