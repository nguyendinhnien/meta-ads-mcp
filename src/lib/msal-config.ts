/**
 * MSAL (Microsoft Authentication Library) configuration
 * This file contains the configuration for MSAL to authenticate with Microsoft Azure AD
 */
import { Configuration } from "@azure/msal-browser";

export const msalConfig: Configuration = {
  auth: {
    clientId: process.env.NEXT_PUBLIC_MICROSOFT_OAUTH_APP_ID || "",
    authority: process.env.NEXT_PUBLIC_MICROSOFT_OAUTH_TENANT_URL,
    redirectUri: typeof window !== "undefined" ? `${window.location.origin}/login/` : "./login/", // Use dynamic origin in browser context
    postLogoutRedirectUri: "/",
    navigateToLoginRequestUrl: false,
  },
  cache: {
    cacheLocation: "sessionStorage", // Configures cache location. "sessionStorage" is more secure, but "localStorage" gives you SSO between tabs.
    storeAuthStateInCookie: false, // Set this to "true" if you are having issues on IE11 or Edge
  },
  system: {
    loggerOptions: {
      loggerCallback: (level, message, containsPii) => {
        if (containsPii) {
          return;
        }
        switch (level) {
          case 0: // Error
            console.error(message);
            break;
          case 1: // Warning
            console.warn(message);
            break;
          case 2: // Info
            console.info(message);
            break;
          case 3: // Verbose
            console.debug(message);
            break;
        }
      },
      // Only show errors in production
      logLevel: process.env.NODE_ENV === "production" ? 0 : 3,
    },
  },
};

// Authentication request configuration
export const loginRequest = {
  // scopes: ["openid", "profile", "email", "User.Read"],
  scopes: [],
};

// Optional: Add here scopes for access token to be used at Microsoft Graph API endpoints
export const graphConfig = {
  graphMeEndpoint: "https://graph.microsoft.com/v1.0/me",
};
