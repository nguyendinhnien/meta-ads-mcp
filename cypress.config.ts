import { defineConfig } from "cypress";
import dotenv from "dotenv";

dotenv.config({ path: ".env.cypress.local" });

export default defineConfig({
  component: {
    devServer: {
      framework: "next",
      bundler: "webpack",
    },
  },

  e2e: {
    setupNodeEvents(on, config) {
      config.env.BASE_URL = process.env.CYPRESS_BASE_URL;
      config.env.PASSWORD = process.env.PASSWORD;
      config.env.USERNAME = process.env.USERNAME;
      return config;
    },
  },
});
