import KPICard from './KPICard';
import { kpiMetrics } from '@/lib/mockData';

const KPISection = () => {
  return (
    <section className="mb-8">
      <h2 className="text-lg font-semibold mb-4 text-foreground/90">Key Metrics</h2>
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
        {kpiMetrics.map((metric, index) => (
          <KPICard 
            key={metric.label}
            {...metric}
            delay={index * 50}
          />
        ))}
      </div>
    </section>
  );
};

export default KPISection;
