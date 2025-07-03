/**
 * Custom hook for Microsoft authentication
 * Provides a unified interface for MSAL functionality
 */
import {
  PublicClientApplication,
  EventType,
  InteractionRequiredAuthError,
  AuthenticationResult,
} from "@azure/msal-browser";
import { msalConfig, loginRequest } from "../msal-config";
import { useEffect, useState, useCallback } from "react";
import { useMsal } from "@azure/msal-react";

// Initialize MSAL instance outside component to avoid re-initialization
// This ensures we only create one instance throughout the application
let msalInstance: PublicClientApplication | null = null;

if (typeof window !== "undefined") {
  msalInstance = new PublicClientApplication(msalConfig);
}
// Default to using the first account if no account is active on page load
if (msalInstance && !msalInstance.getActiveAccount() && msalInstance.getAllAccounts().length > 0) {
  // Account selection logic is app dependent. Adjust as needed for different use cases.
  if (msalInstance.getActiveAccount()) {
    msalInstance.setActiveAccount(msalInstance.getActiveAccount());
  }
}

interface MsalAuthResult {
  success: boolean;
  account?: any;
  error?: Error;
  accessToken?: string;
}

export const useMsalAuth = () => {
  const { instance } = useMsal();
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [account, setAccount] = useState<any>(null);
  const [isInitialized, setIsInitialized] = useState<boolean>(false);

  // Setup MSAL event handlers
  useEffect(() => {
    if (!msalInstance) return;

    const callbackId = msalInstance.addEventCallback((event) => {
      // Set active account on login success
      if (event.eventType === EventType.LOGIN_SUCCESS && event.payload) {
        const authResult = event.payload as AuthenticationResult;
        if (authResult.account) {
          msalInstance?.setActiveAccount(authResult.account);
          setAccount(authResult.account);
          setIsAuthenticated(true);
        }
      }

      // Handle logout
      if (event.eventType === EventType.LOGOUT_SUCCESS) {
        setAccount(null);
        setIsAuthenticated(false);
      }

      // Handle errors
      if (
        event.eventType === EventType.LOGIN_FAILURE ||
        event.eventType === EventType.SSO_SILENT_FAILURE
      ) {
        console.error("Authentication error:", event.error);
      }
    });

    // Initialize state
    const currentAccount = msalInstance.getActiveAccount();
    if (currentAccount) {
      setAccount(currentAccount);
      setIsAuthenticated(true);
    }

    setIsInitialized(true);

    // Cleanup callback on unmount
    return () => {
      if (callbackId) {
        msalInstance?.removeEventCallback(callbackId);
      }
    };
  }, []);

  // Login with popup
  const loginPopup = useCallback(async (): Promise<MsalAuthResult> => {
    try {
      if (!msalInstance) throw new Error("MSAL not initialized");

      const response = await msalInstance.loginPopup(loginRequest);
      if (response) {
        msalInstance.setActiveAccount(response.account);
        setAccount(response.account);
        setIsAuthenticated(true);
        return {
          success: true,
          account: response.account,
          accessToken: response.accessToken,
        };
      }
      return { success: false, error: new Error("No response from login") };
    } catch (error) {
      console.error("Error during login:", error);
      return { success: false, error: error as Error };
    }
  }, []);

  // Login with redirect
  const loginRedirect = useCallback(async (): Promise<void> => {
    try {
      if (!msalInstance) throw new Error("MSAL not initialized");

      console.log(msalInstance);
      // Ensure MSAL instance is initialized before calling loginRedirect
      if (typeof msalInstance.initialize === "function") {
        await msalInstance.initialize();
      }
      await msalInstance.loginRedirect(loginRequest);
    } catch (error) {
      console.error("Error during login redirect:", error);
    }
  }, []);

  // Silent token acquisition
  const acquireToken = useCallback(async (): Promise<MsalAuthResult> => {
    if (!msalInstance) {
      return { success: false, error: new Error("MSAL not initialized") };
    }

    const activeAccount = msalInstance.getActiveAccount();
    if (!activeAccount) {
      return { success: false, error: new Error("No active account") };
    }

    try {
      // Try silent token acquisition first
      const silentRequest = {
        ...loginRequest,
        account: activeAccount,
      };

      const response = await msalInstance.acquireTokenSilent(silentRequest);
      return {
        success: true,
        accessToken: response.accessToken,
        account: response.account,
      };
    } catch (error) {
      // If silent acquisition fails, fallback to interactive method
      if (error instanceof InteractionRequiredAuthError) {
        try {
          const response = await msalInstance.acquireTokenPopup(loginRequest);
          return {
            success: true,
            accessToken: response.accessToken,
            account: response.account,
          };
        } catch (interactiveError) {
          console.error("Error during interactive token acquisition:", interactiveError);
          return { success: false, error: interactiveError as Error };
        }
      }
      console.error("Error during silent token acquisition:", error);
      return { success: false, error: error as Error };
    }
  }, []);

  // Logout
  const logout = useCallback(async (): Promise<void> => {
    if (!msalInstance) return;

    try {
      await msalInstance.logoutRedirect({
        postLogoutRedirectUri: msalConfig.auth.postLogoutRedirectUri,
      });
    } catch (error) {
      console.error("Logout error:", error);
    }
  }, []);

  return {
    isAuthenticated,
    account,
    isInitialized,
    loginPopup,
    loginRedirect,
    acquireToken,
    logout,
    msalInstance,
  };
};
