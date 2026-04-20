// ***********************************************************
// This example support/e2e.ts is processed and
// loaded automatically before your test files.
//
// This is a great place to put global configuration and
// behavior that modifies Cypress.
//
// You can change the location of this file or turn off
// automatically serving support files with the
// 'supportFile' configuration option.
//
// You can read more here:
// https://on.cypress.io/configuration
// ***********************************************************

// Import commands.js using ES2015 syntax:
import './commands'

// Dev-mode injects react-grab + service workers that cause React hydration
// mismatches in the <html> tag. These are dev tooling, not product bugs —
// swallow them so tests aren't killed by `before each` hook failures.
Cypress.on("uncaught:exception", (err) => {
  if (
    /hydration|Hydration|minified React error #418|minified React error #425/i.test(err.message)
  ) {
    return false;
  }
});