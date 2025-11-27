import { useState, useEffect } from "react";
import { RunRateResponse } from "../types";

// Mock Data
const MOCK_DATA: RunRateResponse = {
    summary: {
        projection: 68900000000,
        actual: 45700000000,
        forecast: 122780666667,
        run_rate: 66.3,
        vs_last_month: 3.2
    },
    daily_data: Array.from({ length: 15 }, (_, i) => ({
        day: i + 1,
        actual: Math.floor(Math.random() * 10000000000) + 5000000000,
        run_rate: Math.floor(Math.random() * 10000000000) + 6000000000
    })),
    table_data: [
        {
            country: "Vietnam",
            game_group: "Casino",
            portal: "Portal Dragon",
            platform: "iOS",
            projected: 12500000000,
            actual: 8200000000,
            forecast: 22030666667,
            run_rate: 65.6,
            vs_last_month: 5.1
        },
        {
            country: "Vietnam",
            game_group: "Slots",
            portal: "Portal Phoenix",
            platform: "Android",
            projected: 9000000000,
            actual: 5400000000,
            forecast: 14508000000,
            run_rate: 60.0,
            vs_last_month: -6.9
        },
        {
            country: "Thailand",
            game_group: "Casino",
            portal: "Portal Thunder",
            platform: "Web",
            projected: 6500000000,
            actual: 4100000000,
            forecast: 11015333333,
            run_rate: 63.1,
            vs_last_month: 5.1
        },
        {
            country: "Indonesia",
            game_group: "Poker",
            portal: "Portal Storm",
            platform: "iOS",
            projected: 8500000000,
            actual: 6200000000,
            forecast: 16657333333,
            run_rate: 72.9,
            vs_last_month: 5.1
        },
        {
            country: "Philippines",
            game_group: "Bingo",
            portal: "Portal Lightning",
            platform: "Web",
            projected: 4200000000,
            actual: 2800000000,
            forecast: 7522666667,
            run_rate: 66.7,
            vs_last_month: -9.7
        }
    ]
};

export function useRunRateAnalysis() {
    const [data, setData] = useState<RunRateResponse | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        // Simulate API call
        const timer = setTimeout(() => {
            setData(MOCK_DATA);
            setLoading(false);
        }, 1000);

        return () => clearTimeout(timer);
    }, []);

    return {
        data,
        loading
    };
}
