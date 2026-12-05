import next from "eslint-config-next";

const config = [
  ...next,
  { ignores: [".next/**", "node_modules/**", ".claude/**", "docs/**", "public/**", "data/**", "playwright-report/**", "test-results/**"] },
  { rules: { "@next/next/no-img-element": "off" } },
  { files: ["src/lib/pdf/**"], rules: { "jsx-a11y/alt-text": "off" } },
];

export default config;
