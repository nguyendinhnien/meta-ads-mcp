import { useState } from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { ExternalLinkIcon, Settings2Icon, TrendingUpIcon, TrendingDownIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { campaignTableData, adSetTableData, adTableData } from '@/lib/mockData';

type ViewType = 'campaign' | 'adset' | 'ad';

const DataTable = () => {
  const [viewType, setViewType] = useState<ViewType>('campaign');
  const [showComparison, setShowComparison] = useState(false);

  const getStatusBadge = (status: string) => {
    const variants: Record<string, string> = {
      active: 'bg-positive/20 text-positive border-positive/30',
      paused: 'bg-spending/20 text-spending border-spending/30',
      ended: 'bg-muted text-muted-foreground border-muted',
    };
    return (
      <Badge variant="outline" className={cn("text-xs font-medium", variants[status])}>
        {status}
      </Badge>
    );
  };

  const formatCurrency = (val: number) => `$${val.toLocaleString()}`;
  const formatPercent = (val: number) => `${(val * 100).toFixed(1)}%`;
  const formatNumber = (val: number) => val.toLocaleString();

  const renderCampaignTable = () => (
    <Table>
      <TableHeader>
        <TableRow className="border-border/50 hover:bg-transparent">
          <TableHead className="text-muted-foreground font-medium">Campaign</TableHead>
          <TableHead className="text-muted-foreground font-medium">Status</TableHead>
          <TableHead className="text-muted-foreground font-medium text-right">Spending</TableHead>
          <TableHead className="text-muted-foreground font-medium text-right">Installs</TableHead>
          <TableHead className="text-muted-foreground font-medium text-right">CPD</TableHead>
          <TableHead className="text-muted-foreground font-medium text-right">ROAS 0</TableHead>
          <TableHead className="text-muted-foreground font-medium text-right">ROAS 7</TableHead>
          <TableHead className="text-muted-foreground font-medium text-right">ROAS 30</TableHead>
          <TableHead className="text-muted-foreground font-medium text-right">CV7</TableHead>
          <TableHead className="text-muted-foreground font-medium text-center">Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {campaignTableData.map((row) => (
          <TableRow key={row.id} className="border-border/30 hover:bg-secondary/30 transition-colors">
            <TableCell className="font-medium">{row.name}</TableCell>
            <TableCell>{getStatusBadge(row.status)}</TableCell>
            <TableCell className="text-right font-mono text-sm">{formatCurrency(row.spending)}</TableCell>
            <TableCell className="text-right font-mono text-sm">{formatNumber(row.installs)}</TableCell>
            <TableCell className="text-right font-mono text-sm">{formatCurrency(row.cpd)}</TableCell>
            <TableCell className="text-right font-mono text-sm text-roas-0">{formatPercent(row.roas0)}</TableCell>
            <TableCell className="text-right font-mono text-sm text-roas-7">{formatPercent(row.roas7)}</TableCell>
            <TableCell className="text-right font-mono text-sm text-roas-30">{formatPercent(row.roas30)}</TableCell>
            <TableCell className="text-right font-mono text-sm">{formatNumber(row.cv7)}</TableCell>
            <TableCell className="text-center">
              <div className="flex items-center justify-center gap-1">
                <Button variant="ghost" size="icon" className="h-7 w-7">
                  <ExternalLinkIcon className="w-3.5 h-3.5" />
                </Button>
                <Button variant="ghost" size="icon" className="h-7 w-7">
                  <Settings2Icon className="w-3.5 h-3.5" />
                </Button>
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );

  const renderAdSetTable = () => (
    <Table>
      <TableHeader>
        <TableRow className="border-border/50 hover:bg-transparent">
          <TableHead className="text-muted-foreground font-medium">Ad Set</TableHead>
          <TableHead className="text-muted-foreground font-medium">Campaign</TableHead>
          <TableHead className="text-muted-foreground font-medium">Status</TableHead>
          <TableHead className="text-muted-foreground font-medium text-right">Spending</TableHead>
          <TableHead className="text-muted-foreground font-medium text-right">Installs</TableHead>
          <TableHead className="text-muted-foreground font-medium text-right">CPD</TableHead>
          <TableHead className="text-muted-foreground font-medium text-right">ROAS 7</TableHead>
          <TableHead className="text-muted-foreground font-medium text-right">CV7</TableHead>
          <TableHead className="text-muted-foreground font-medium text-center">Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {adSetTableData.map((row) => (
          <TableRow key={row.id} className="border-border/30 hover:bg-secondary/30 transition-colors">
            <TableCell className="font-medium">{row.name}</TableCell>
            <TableCell className="text-muted-foreground text-sm">{row.campaign}</TableCell>
            <TableCell>{getStatusBadge(row.status)}</TableCell>
            <TableCell className="text-right font-mono text-sm">{formatCurrency(row.spending)}</TableCell>
            <TableCell className="text-right font-mono text-sm">{formatNumber(row.installs)}</TableCell>
            <TableCell className="text-right font-mono text-sm">{formatCurrency(row.cpd)}</TableCell>
            <TableCell className="text-right font-mono text-sm text-roas-7">{formatPercent(row.roas7)}</TableCell>
            <TableCell className="text-right font-mono text-sm">{formatNumber(row.cv7)}</TableCell>
            <TableCell className="text-center">
              <div className="flex items-center justify-center gap-1">
                <Button variant="ghost" size="icon" className="h-7 w-7">
                  <ExternalLinkIcon className="w-3.5 h-3.5" />
                </Button>
                <Button variant="ghost" size="icon" className="h-7 w-7">
                  <Settings2Icon className="w-3.5 h-3.5" />
                </Button>
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );

  const renderAdTable = () => (
    <Table>
      <TableHeader>
        <TableRow className="border-border/50 hover:bg-transparent">
          <TableHead className="text-muted-foreground font-medium">Ad</TableHead>
          <TableHead className="text-muted-foreground font-medium">Ad Set</TableHead>
          <TableHead className="text-muted-foreground font-medium">Status</TableHead>
          <TableHead className="text-muted-foreground font-medium text-right">Spending</TableHead>
          <TableHead className="text-muted-foreground font-medium text-right">Installs</TableHead>
          <TableHead className="text-muted-foreground font-medium text-right">CPD</TableHead>
          <TableHead className="text-muted-foreground font-medium text-right">ROAS 7</TableHead>
          <TableHead className="text-muted-foreground font-medium text-right">CV7</TableHead>
          <TableHead className="text-muted-foreground font-medium text-center">Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {adTableData.map((row) => (
          <TableRow key={row.id} className="border-border/30 hover:bg-secondary/30 transition-colors">
            <TableCell className="font-medium">{row.name}</TableCell>
            <TableCell className="text-muted-foreground text-sm">{row.adSet}</TableCell>
            <TableCell>{getStatusBadge(row.status)}</TableCell>
            <TableCell className="text-right font-mono text-sm">{formatCurrency(row.spending)}</TableCell>
            <TableCell className="text-right font-mono text-sm">{formatNumber(row.installs)}</TableCell>
            <TableCell className="text-right font-mono text-sm">{formatCurrency(row.cpd)}</TableCell>
            <TableCell className="text-right font-mono text-sm text-roas-7">{formatPercent(row.roas7)}</TableCell>
            <TableCell className="text-right font-mono text-sm">{formatNumber(row.cv7)}</TableCell>
            <TableCell className="text-center">
              <div className="flex items-center justify-center gap-1">
                <Button variant="ghost" size="icon" className="h-7 w-7">
                  <ExternalLinkIcon className="w-3.5 h-3.5" />
                </Button>
                <Button variant="ghost" size="icon" className="h-7 w-7">
                  <Settings2Icon className="w-3.5 h-3.5" />
                </Button>
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );

  return (
    <div className="glass-card rounded-lg p-5 animate-slide-up" style={{ animationDelay: '300ms' }}>
      <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
        <div>
          <h3 className="font-semibold text-foreground/90">Performance Details</h3>
          <p className="text-xs text-muted-foreground mt-1">Drill down into campaign performance</p>
        </div>
        <div className="flex items-center gap-3">
          <Select value={viewType} onValueChange={(v) => setViewType(v as ViewType)}>
            <SelectTrigger className="w-[120px] h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="campaign">By Campaign</SelectItem>
              <SelectItem value="adset">By Ad Set</SelectItem>
              <SelectItem value="ad">By Ad</SelectItem>
            </SelectContent>
          </Select>
          <Button
            variant={showComparison ? "secondary" : "outline"}
            size="sm"
            className="text-xs gap-2"
            onClick={() => setShowComparison(!showComparison)}
          >
            {showComparison ? <TrendingUpIcon className="w-3 h-3" /> : <TrendingDownIcon className="w-3 h-3" />}
            Compare
          </Button>
        </div>
      </div>

      <div className="overflow-x-auto">
        {viewType === 'campaign' && renderCampaignTable()}
        {viewType === 'adset' && renderAdSetTable()}
        {viewType === 'ad' && renderAdTable()}
      </div>
    </div>
  );
};

export default DataTable;
