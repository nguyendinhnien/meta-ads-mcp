'use client';

import { useEffect } from 'react';
import { initializeApp } from '@/lib/init-service';

export const AppInitializer: React.FC = () => {
    useEffect(() => {
        // Initialize app when component mounts
        const initApp = async () => {
            try {
                await initializeApp();
            } catch (error) {
                console.error('Failed to initialize app:', error);
            }
        };

        initApp();
    }, []);

    // This component doesn't render anything
    return null;
}; 