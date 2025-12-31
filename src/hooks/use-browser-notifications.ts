"use client";

import { useState, useEffect, useCallback } from "react";

export function useBrowserNotifications() {
  const [permission, setPermission] = useState<NotificationPermission | "unsupported">("default");

  useEffect(() => {
    if (!("Notification" in window)) {
      setPermission("unsupported");
      return;
    }

    setPermission(Notification.permission);

    // Poll for permission changes (since there's no 'permissionchange' event yet in all browsers)
    const interval = setInterval(() => {
      if (Notification.permission !== permission) {
        setPermission(Notification.permission);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [permission]);

  const requestPermission = useCallback(async () => {
    if (!("Notification" in window)) {
      return "unsupported";
    }

    const result = await Notification.requestPermission();
    setPermission(result);
    return result;
  }, []);

  const sendNotification = useCallback((title: string, options?: NotificationOptions) => {
    if (!("Notification" in window) || Notification.permission !== "granted") {
      return;
    }

    // If service worker is available, use it for better integration
    if ("serviceWorker" in navigator && navigator.serviceWorker.controller) {
      navigator.serviceWorker.ready.then((registration) => {
        registration.showNotification(title, options);
      });
    } else {
      new Notification(title, options);
    }
  }, []);

  return {
    permission,
    requestPermission,
    sendNotification,
    isSupported: permission !== "unsupported",
    isGranted: permission === "granted",
  };
}
