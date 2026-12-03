import next from "eslint-config-next";

export default [
  ...next,
  { ignores: [".next/**", "node_modules/**", "docs/**", "public/**", "data/**", "playwright-report/**", "test-results/**"] },
];
