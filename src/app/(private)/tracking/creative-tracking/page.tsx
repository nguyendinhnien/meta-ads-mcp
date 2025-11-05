import { CreativeTrackingSection } from "@/components/layout/pages/tracking/creative-tracking/home";
import {
    FilterCreativeTrackingProvider,
} from "@/components/layout/pages/tracking/creative-tracking/FilterContextTracking";

export default function Page() {
    return (
        <FilterCreativeTrackingProvider>
            <CreativeTrackingSection />
        </FilterCreativeTrackingProvider>
    );
}
