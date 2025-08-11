import { initializeGoogleAdsConstants } from './gg-constants';
import { updateGGConstantsApi } from './api-gg';

// App initialization service
export class AppInitService {
  private static instance: AppInitService;
  private initialized = false;

  private constructor() {}

  public static getInstance(): AppInitService {
    if (!AppInitService.instance) {
      AppInitService.instance = new AppInitService();
    }
    return AppInitService.instance;
  }

  // Initialize all app services
  public async initialize(): Promise<void> {
    if (this.initialized) {
      console.log('App already initialized');
      return;
    }

    try {
      console.log('Starting app initialization...');
      
      // Initialize GoogleAdsConstants
      await this.initializeGoogleAdsConstants();
      
      // Add other initialization tasks here as needed
      // await this.initializeOtherServices();
      
      this.initialized = true;
      console.log('App initialization completed successfully');
    } catch (error) {
      console.error('App initialization failed:', error);
      throw error;
    }
  }

  // Initialize GoogleAdsConstants
  private async initializeGoogleAdsConstants(): Promise<void> {
    try {
      await initializeGoogleAdsConstants(updateGGConstantsApi);
    } catch (error) {
      console.error('Failed to initialize GoogleAdsConstants:', error);
      // Don't throw here to allow app to continue loading even if constants fail
    }
  }

  // Check if app is initialized
  public isInitialized(): boolean {
    return this.initialized;
  }

  // Reset initialization state (useful for testing or re-initialization)
  public reset(): void {
    this.initialized = false;
  }
}

// Export singleton instance
export const appInitService = AppInitService.getInstance();

// Convenience function to initialize app
export const initializeApp = async (): Promise<void> => {
  return appInitService.initialize();
}; 