export interface GeoConstant {
  GeoID: string;
  Name: string;
  CountryCode: string;
  TargetType: string;
}

export interface LanguageConstant {
  LanguageID: string;
  LanguageName: string;
  LanguageCode: string;
}

export interface AppConstant {
  id_app: string;
  name: string;
  store_url: string;
  platform: string;
  logo_url?: string;
}

export interface GameConstant {
  AppNameID: string;
  AppName: string;
}

export interface GoogleAdsConstants {
  geo_target_constants: GeoConstant[];
  language_constants: LanguageConstant[];
  apps?: AppConstant[];
  games?: GameConstant[];
}

// Cache management for GoogleAdsConstants
export const CACHE_KEY = 'GoogleAdsConstants';
export const CACHE_DURATION = 1 * 60 * 60 * 1000; // 24 hours in milliseconds
// export const CACHE_DURATION = 24 * 60 * 60 * 1000; // 24 hours in milliseconds

// Helper function to fetch and cache constants
export const fetchAndCacheConstants = async (updateGGConstantsApi: () => Promise<any>, errorContext: string = 'fetch GoogleAdsConstants') => {
  try {
    const constants = await updateGGConstantsApi();
    if (constants) {
      const cacheData = {
        data: constants,
        last_updated: new Date().toISOString()
      };
      localStorage.setItem(CACHE_KEY, JSON.stringify(cacheData));
      return constants;
    }
  } catch (error) {
    console.error(`Failed to ${errorContext}:`, error);
    throw error;
  }
};

// Check if cache is valid (exists, not expired, and has required data)
export const isCacheValid = (): boolean => {
  // return false;
  try {
    const cachedData = localStorage.getItem(CACHE_KEY);
    if (!cachedData) return false;

    const parsedCache = JSON.parse(cachedData);
    const lastUpdated = new Date(parsedCache.last_updated);
    const now = new Date();

    // Check if cache is older than 1 day
    if (now.getTime() - lastUpdated.getTime() >= CACHE_DURATION) {
      return false;
    }
    console.log("parsedCache.data", parsedCache.data);
    // Check if required data exists
    if (!parsedCache.data.data.geo_target_constants || parsedCache.data.data.geo_target_constants.length === 0 ||
        !parsedCache.data.data.language_constants || parsedCache.data.data.language_constants.length === 0 ||
        !parsedCache.data.data.apps || parsedCache.data.data.apps.length === 0 ||
        !parsedCache.data.data.games || parsedCache.data.data.games.length === 0) {
      return false;
    }

    return true;
  } catch (error) {
    console.error('Failed to validate cache:', error);
    return false;
  }
};

// Initialize GoogleAdsConstants - check cache and update if needed
export const initializeGoogleAdsConstants = async (updateGGConstantsApi: () => Promise<any>) => {
    // console.log(getCachedConstants());
  try {
    if (!isCacheValid()) {
      // Cache is invalid or doesn't exist, fetch new data
      await fetchAndCacheConstants(updateGGConstantsApi, 'initialize GoogleAdsConstants');
      console.log('GoogleAdsConstants initialized successfully');
      console.log(getCachedConstants());
    } else {
      console.log('GoogleAdsConstants cache is valid, using cached data');
    }
  } catch (error) {
    console.error('Failed to initialize GoogleAdsConstants:', error);
    // Remove corrupted cache if it exists
    localStorage.removeItem(CACHE_KEY);
  }
};

// Force refresh constants (ignores cache)
export const refreshGoogleAdsConstants = async (updateGGConstantsApi: () => Promise<any>) => {
  try {
    await fetchAndCacheConstants(updateGGConstantsApi, 'refresh GoogleAdsConstants');
    console.log('GoogleAdsConstants refreshed successfully');
  } catch (error) {
    console.error('Failed to refresh GoogleAdsConstants:', error);
    throw error;
  }
};

// Get cached constants
export const getCachedConstants = (): GoogleAdsConstants | null => {
  try {
    const cachedData = localStorage.getItem(CACHE_KEY);
    if (cachedData) {
      const parsedCache = JSON.parse(cachedData);
      return parsedCache.data.data;
    }
  } catch (error) {
    console.error('Failed to get cached constants:', error);
  }
  return null;
};

export const getCountryCodeById = (countryId: string): string => {
  try {
    const constants = getCachedConstants();
    if (constants && constants.geo_target_constants) {
      return constants.geo_target_constants.find(geo => geo.GeoID.toString() === countryId)?.CountryCode || "";
    }
  } catch (error) {
    console.error('Failed to get country code:', error);
  }
  return "";
};

// Convert country ID to country name
export const getCountryNameById = (countryId: string): string => {
  try {
    const constants = getCachedConstants();
    if (constants) {
      const country = constants.geo_target_constants?.find(
        geo => geo.GeoID.toString() === countryId
      );
      
      return country?.Name || countryId;
    }
  } catch (error) {
    console.error('Failed to get country name:', error);
  }
  return countryId;
};

// Convert language ID to language name
export const getLanguageNameById = (languageId: string): string => {
  try {
    const constants = getCachedConstants();
    if (constants) {
      const language = constants.language_constants?.find(
        lang => lang.LanguageID.toString() === languageId
      );
      
      return language?.LanguageName || languageId;
    }
  } catch (error) {
    console.error('Failed to get language name:', error);
  }
  return languageId;
};

// Convert array of country IDs to country names
export const getCountryNamesByIds = (countryIds: string[]): string[] => {
  return countryIds.map(id => getCountryNameById(id));
};

// Convert array of language IDs to language names
export const getLanguageNamesByIds = (languageIds: string[]): string[] => {
  return languageIds.map(id => getLanguageNameById(id));
};

// Get all country options
export const getCountryOptions = (): Array<{label: string, value: string, countryCode: string}> => {
  try {
    const constants = getCachedConstants();
    if (constants) {
      return constants.geo_target_constants?.map(geo => ({
        label: geo.Name,
        value: geo.GeoID.toString(),
        countryCode: geo.CountryCode,
      })) || [];
    }
  } catch (error) {
    console.error('Failed to get country options:', error);
  }
  return [];
};

// Get all language options
export const getLanguageOptions = (): Array<{label: string, value: string, languageCode: string}> => {
  try {
    const constants = getCachedConstants();
    if (constants) {
      const languages = constants.language_constants?.map(lang => ({
        label: lang.LanguageName,
        value: lang.LanguageID.toString(),
        languageCode: lang.LanguageCode,
      })) || [];
      languages.sort((a, b) => a.label.localeCompare(b.label));
      return languages;
    }
  } catch (error) {
    console.error('Failed to get language options:', error);
  }
  return [];
}; 

// Get all app options
export const getAppOptions = (): Array<{label: string, value: string, packageName?: string, platform?: string, id_app?: string, icon_app?: string}> => {
  const getStoreIdFromUrl = (url: string, platform: string) => {
    if (platform === 'iOS') {
      const match = url.match(/id(\d+)/);
      return match ? match[1] : "";
    } else if (platform === 'Android') {
      const match = url.match(/id=([a-zA-Z0-9_.]+)/);
      return match ? match[1] : "";
    }
    return "";
  };
  try {
    const constants = getCachedConstants();
    // console.log(constants);
    if (constants && constants.apps) {
      return constants.apps.map(app => ({
        label: app.name,
        id_app: app.id_app,
        value: getStoreIdFromUrl(app.store_url, app.platform),
        platform: app.platform,
        icon_app: app.logo_url,
      })) || [];
    }
  } catch (error) {
    console.error('Failed to get app options:', error);
  }
  return [];
};

// Convert app ID to app name
export const getAppNameById = (appId: string): string => {
  try {
    const constants = getCachedConstants();
    if (constants && constants.apps) {
      const app = constants.apps.find(
        app => app.id_app.toString() === appId
      );
      
      return app?.name || appId;
    }
  } catch (error) {
    console.error('Failed to get app name:', error);
  }
  return appId;
};

// Convert array of app IDs to app names
export const getAppNamesByIds = (appIds: string[]): string[] => {
  return appIds.map(id => getAppNameById(id));
};

// Get all game options
export const getGameOptions = (): Array<{label: string, value: string}> => {
  try {
    const constants = getCachedConstants();
    if (constants && constants.games) {
      return constants.games.map(game => ({
        label: game.AppName,
        value: game.AppNameID,
      })) || [];
    }
  } catch (error) {
    console.error('Failed to get game options:', error);
  }
  return [];
};

// Convert game ID to game name
export const getGameNameById = (gameId: string): string => {
  try {
    const constants = getCachedConstants();
    if (constants && constants.games) {
      const game = constants.games.find(
        game => game.AppNameID.toString() === gameId
      );
      
      return game?.AppName || gameId;
    }
  } catch (error) {
    console.error('Failed to get game name:', error);
  }
  return gameId;
};

// Convert array of game IDs to game names
export const getGameNamesByIds = (gameIds: string[]): string[] => {
  return gameIds.map(id => getGameNameById(id));
}; 