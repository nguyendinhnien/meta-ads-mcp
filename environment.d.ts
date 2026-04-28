declare global {
  namespace NodeJS {
    interface ProcessEnv {
      NEXT_PUBLIC_IS_WEB: string;
      NEXT_PUBLIC_ENVIRONMENT: string;
      NEXT_PUBLIC_URL: string;
      NEXT_PUBLIC_URL_OPTIMIZER_API: string;
      NEXT_PUBLIC_URL_OPTIMIZER_TRACKING_API: string;
      NEXT_PUBLIC_URL_API: string;
      NEXT_PUBLIC_AGENT_API_VERSION?: string;
      NEXT_PUBLIC_MEASUREMENT_ID: string;
      NEXT_PUBLIC_BUSINESS_ID: string;
      NEXT_PUBLIC_CDN_URL: string;
      NEXT_PUBLIC_MICROSOFT_OAUTH_APP_ID: string;
    }
  }
}

// If this file has no import/export statements (i.e. is a script)
// convert it into a module by adding an empty export statement.
export {};
