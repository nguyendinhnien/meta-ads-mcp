import { useEffect, useState } from "react";

import {
  BarChart3Icon,
  BrainIcon,
  ChevronLeftIcon,
  PaletteIcon,
  TableIcon,
  TrendingUpIcon,
  UsersIcon,
} from "lucide-react";

import { cn } from "@/lib/utils";

interface Section {
  id: string;
  label: string;
  icon: React.ReactNode;
}

const sections: Section[] = [
  { id: "ua-overall", label: "UA Overall", icon: <BarChart3Icon className="h-4 w-4" /> },
  // { id: 'ai-analysis', label: 'AI Analysis', icon: <BrainIcon className="w-4 h-4" /> },
  { id: "breakdown-analysis", label: "Breakdown Analysis", icon: <TrendingUpIcon className="h-4 w-4" /> },
  { id: "performance-details", label: "Performance Details", icon: <TableIcon className="h-4 w-4" /> },
  { id: "creative-analysis", label: "Custom Analysis", icon: <PaletteIcon className="h-4 w-4" /> },
  // { id: 'target-audience', label: 'Target Audience', icon: <UsersIcon className="w-4 h-4" /> },
];

const SectionNavigator = () => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [activeSection, setActiveSection] = useState("ua-overall");

  useEffect(() => {
    const handleScroll = () => {
      const sectionElements = sections.map((s) => ({
        id: s.id,
        element: document.getElementById(s.id),
      }));

      const scrollPosition = window.scrollY + 150;

      for (let i = sectionElements.length - 1; i >= 0; i--) {
        const section = sectionElements[i];
        if (section.element && section.element.offsetTop <= scrollPosition) {
          setActiveSection(section.id);
          break;
        }
      }
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const scrollToSection = (sectionId: string) => {
    const element = document.getElementById(sectionId);
    if (element) {
      element.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <div
      className={cn(
        "fixed top-1/2 right-0 z-50 -translate-y-1/2 transition-all duration-300 ease-in-out",
        isExpanded ? "w-52" : "w-10",
      )}
      onMouseEnter={() => setIsExpanded(true)}
      onMouseLeave={() => setIsExpanded(false)}
    >
      <div
        className={cn(
          "bg-card/95 border-border/50 overflow-hidden rounded-l-lg border shadow-lg backdrop-blur-xl",
          "transition-all duration-300",
        )}
      >
        {/* Toggle indicator */}
        <div
          className={cn(
            "border-border/50 flex items-center justify-center border-b py-2",
            "transition-all duration-300",
          )}
        >
          <ChevronLeftIcon
            className={cn(
              "text-muted-foreground h-4 w-4 transition-transform duration-300",
              isExpanded && "rotate-180",
            )}
          />
        </div>

        {/* Navigation items */}
        <nav className="py-2">
          {sections.map((section) => (
            <button
              key={section.id}
              onClick={() => scrollToSection(section.id)}
              className={cn(
                "flex w-full items-center gap-3 px-3 py-2.5 text-sm transition-all duration-200",
                "hover:bg-secondary/50",
                activeSection === section.id
                  ? "text-primary bg-primary/10 border-primary border-r-2"
                  : "text-muted-foreground border-r-2 border-transparent",
              )}
            >
              <span className="flex-shrink-0">{section.icon}</span>
              <span
                className={cn(
                  "overflow-hidden whitespace-nowrap transition-all duration-300",
                  isExpanded ? "w-auto opacity-100" : "w-0 opacity-0",
                )}
              >
                {section.label}
              </span>
            </button>
          ))}
        </nav>
      </div>
    </div>
  );
};

export default SectionNavigator;
