import { useState, useEffect } from 'react';
import { cn } from '@/lib/utils';
import { ChevronLeftIcon, BarChart3Icon, BrainIcon, TrendingUpIcon, TableIcon, PaletteIcon, UsersIcon } from 'lucide-react';

interface Section {
  id: string;
  label: string;
  icon: React.ReactNode;
}

const sections: Section[] = [
  { id: 'ua-overall', label: 'UA Overall', icon: <BarChart3Icon className="w-4 h-4" /> },
  // { id: 'ai-analysis', label: 'AI Analysis', icon: <BrainIcon className="w-4 h-4" /> },
  { id: 'breakdown-analysis', label: 'Breakdown Analysis', icon: <TrendingUpIcon className="w-4 h-4" /> },
  { id: 'performance-details', label: 'Performance Details', icon: <TableIcon className="w-4 h-4" /> },
  { id: 'creative-analysis', label: 'Custom Analysis', icon: <PaletteIcon className="w-4 h-4" /> },
  // { id: 'target-audience', label: 'Target Audience', icon: <UsersIcon className="w-4 h-4" /> },
];

const SectionNavigator = () => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [activeSection, setActiveSection] = useState('ua-overall');

  useEffect(() => {
    const handleScroll = () => {
      const sectionElements = sections.map(s => ({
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

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToSection = (sectionId: string) => {
    const element = document.getElementById(sectionId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div
      className={cn(
        "fixed right-0 top-1/2 -translate-y-1/2 z-50 transition-all duration-300 ease-in-out",
        isExpanded ? "w-52" : "w-10"
      )}
      onMouseEnter={() => setIsExpanded(true)}
      onMouseLeave={() => setIsExpanded(false)}
    >
      <div className={cn(
        "bg-card/95 backdrop-blur-xl border border-border/50 rounded-l-lg shadow-lg overflow-hidden",
        "transition-all duration-300"
      )}>
        {/* Toggle indicator */}
        <div className={cn(
          "flex items-center justify-center py-2 border-b border-border/50",
          "transition-all duration-300"
        )}>
          <ChevronLeftIcon className={cn(
            "w-4 h-4 text-muted-foreground transition-transform duration-300",
            isExpanded && "rotate-180"
          )} />
        </div>

        {/* Navigation items */}
        <nav className="py-2">
          {sections.map((section) => (
            <button
              key={section.id}
              onClick={() => scrollToSection(section.id)}
              className={cn(
                "w-full flex items-center gap-3 px-3 py-2.5 text-sm transition-all duration-200",
                "hover:bg-secondary/50",
                activeSection === section.id
                  ? "text-primary bg-primary/10 border-r-2 border-primary"
                  : "text-muted-foreground border-r-2 border-transparent"
              )}
            >
              <span className="flex-shrink-0">{section.icon}</span>
              <span className={cn(
                "whitespace-nowrap overflow-hidden transition-all duration-300",
                isExpanded ? "opacity-100 w-auto" : "opacity-0 w-0"
              )}>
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
