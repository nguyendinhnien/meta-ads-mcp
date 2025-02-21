module.exports = {
  extends: ["next/core-web-vitals", "next/typescript"],
  rules: {
    "@typescript-eslint/no-unused-vars": 1, // Change to 'warn' for warning
    "@typescript-eslint/no-explicit-any": 0,
  },
};
