import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

export default defineConfig([
    ...nextVitals,
    ...nextTs,
    {
        rules: {
            "object-curly-spacing": ["error", "always"],
            "react-hooks/set-state-in-effect": "off"
        }
    },
    globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts", ".claude/**", "tailwind.config.js"])
]);
