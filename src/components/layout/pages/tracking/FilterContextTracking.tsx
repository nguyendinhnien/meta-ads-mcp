import React, { createContext, useContext, useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { format, subDays } from "date-fns";

interface FilterContextTrackingProps {
    filters: Record<string, any>;
    setFilters: React.Dispatch<React.SetStateAction<Record<string, any>>>;
    updateFilters: (newFilters: Record<string, any>) => void;
}

const FilterContext = createContext<FilterContextTrackingProps | undefined>(undefined);

export const FilterTrackingProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const searchParams = useSearchParams();

    const defaultFromDate = subDays(new Date(), 30);
    const defaultToDate = new Date();

    const [filters, setFilters] = useState<Record<string, any>>({
        date: {
            from: defaultFromDate,
            to: defaultToDate
        },
        gameId: searchParams.get("gameId") || "",
        platform: searchParams.get("platform") || "all",
        country: searchParams.get("country") || "all",
        status: searchParams.get("status") || "all",
        entityTypes: searchParams.get("entityTypes")?.split(",") || [],
        campaignNamesContains: searchParams.get("campaignNamesContains") || "",
    });

    // Phương thức để cập nhật filters mà không ghi đè toàn bộ
    const updateFilters = (newFilters: Record<string, any>) => {
        setFilters(prev => ({ ...prev, ...newFilters }));
    };

    // Cập nhật filters từ URL khi component mount
    useEffect(() => {
        const gameId = searchParams.get("gameId");
        const platform = searchParams.get("platform");
        const country = (searchParams.get("country") ?? "").toUpperCase();
        const status = searchParams.get("status");
        const entityTypes = searchParams.get("entityTypes");
        const campaignNamesContains = searchParams.get("campaignNamesContains");

        const newFilters: Record<string, any> = {};

        if (gameId) newFilters.gameId = gameId;
        if (platform) newFilters.platform = platform;
        if (country) newFilters.country = country;
        if (status) newFilters.status = status;
        if (entityTypes) newFilters.entityTypes = entityTypes;
        if (campaignNamesContains) newFilters.campaignNamesContains = campaignNamesContains;

        if (Object.keys(newFilters).length > 0) {
            updateFilters(newFilters);
        }
    }, [searchParams]);

    return (
        <FilterContext.Provider value={{ filters, setFilters, updateFilters }}>
            {children}
        </FilterContext.Provider>
    );
};

export const useFilterTrackingContext = () => {
    const context = useContext(FilterContext);
    if (!context) {
        throw new Error("useFilterContext must be used within a FilterProvider");
    }
    return context;
};