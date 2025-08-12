"use client";
import { useEffect } from "react";

const ServiceWorker = () => {
  useEffect(() => {
    if ('serviceWorker' in navigator) {
      // registerServiceWorker()
      unregisterServiceWorker();
    }
  }, [])
  async function unregisterServiceWorker() {
    const registrations = await navigator.serviceWorker.getRegistrations();
    for (const registration of registrations) {
      await registration.unregister();
    }
  }
  async function registerServiceWorker() {
    await navigator.serviceWorker.register('/sw.js', {
      scope: '/',
      updateViaCache: 'none',
    })
  }
  return (
    <>
    </>
  );
};

export default ServiceWorker;
