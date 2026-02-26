import { useState, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { UaPerformanceMetricDto, UaPerformanceDailyMetricDto } from '@/lib/type-dashboard';

export interface GroupedRow {
    id: string;
    name: string;
    memberIds: string[];
    memberNames: string[];
    metrics?: UaPerformanceMetricDto;
    dailyMetrics?: UaPerformanceDailyMetricDto[];
}

interface RowGroupingManagerProps<T extends { id: string; name: string }> {
    data: T[];
    selectedRows: Set<string>;
    onSelectionChange: (selected: Set<string>) => void;
    groups: GroupedRow[];
    onCreateGroup: (memberIds: string[], groupName: string) => void;
    onRemoveGroup: (groupId: string) => void;
    onViewGroupDetails: (group: GroupedRow) => void;
}

export function RowGroupingManager<T extends { id: string; name: string }>({
    data,
    selectedRows,
    onSelectionChange,
    groups,
    onCreateGroup,
    onRemoveGroup,
    onViewGroupDetails,
}: RowGroupingManagerProps<T>) {
    const [groupDialogOpen, setGroupDialogOpen] = useState(false);
    const [groupName, setGroupName] = useState('');

    const toggleRowSelection = useCallback((id: string) => {
        const newSelected = new Set(selectedRows);
        if (newSelected.has(id)) {
            newSelected.delete(id);
        } else {
            newSelected.add(id);
        }
        onSelectionChange(newSelected);
    }, [selectedRows, onSelectionChange]);

    const handleCreateGroup = () => {
        if (selectedRows.size >= 2 && groupName.length > 0) {
            const selectedNames = data
                .filter(d => selectedRows.has(d.id))
                .map(d => d.name);
            onCreateGroup(Array.from(selectedRows), groupName);
            setGroupDialogOpen(false);
            setGroupName('');
            onSelectionChange(new Set());
        }
    };

    return (
        <div className="space-y-2">
            {/* Grouping Controls */}
            {selectedRows.size >= 2 && (
                <div className="flex items-center gap-2 p-2 bg-primary/10 rounded-lg border border-primary/20">
                    <div className="w-4 h-4 rounded-sm bg-primary" />
                    <span className="text-sm">{selectedRows.size} rows selected</span>
                    <Button
                        size="sm"
                        variant="default"
                        onClick={() => setGroupDialogOpen(true)}
                        className="ml-auto"
                    >
                        Create Group
                    </Button>
                    <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => onSelectionChange(new Set())}
                    >
                        Clear
                    </Button>
                </div>
            )}

            {/* Existing Groups Display */}
            {groups.length > 0 && (
                <div className="flex flex-wrap gap-2">
                    {groups.map(group => (
                        <Badge
                            key={group.id}
                            variant="secondary"
                            className="flex items-center gap-1 pr-1"
                        >
                            <span className="text-xs">{group.name}</span>
                            <span className="text-xs text-muted-foreground">({group.memberIds.length})</span>
                            <Button
                                variant="ghost"
                                size="sm"
                                className="h-4 w-4 p-0 ml-1"
                                onClick={() => onViewGroupDetails(group)}
                            >
                                <div className="h-3 w-3 rounded-full bg-current opacity-70" />
                            </Button>
                            <Button
                                variant="ghost"
                                size="sm"
                                className="h-4 w-4 p-0"
                                onClick={() => onRemoveGroup(group.id)}
                            >
                                <div className="relative h-3 w-3">
                                    <div className="absolute inset-0 rotate-45 bg-current h-[1.5px] top-1/2 -translate-y-1/2" />
                                    <div className="absolute inset-0 -rotate-45 bg-current h-[1.5px] top-1/2 -translate-y-1/2" />
                                </div>
                            </Button>
                        </Badge>
                    ))}
                </div>
            )}

            {/* Create Group Dialog */}
            <Dialog open={groupDialogOpen} onOpenChange={setGroupDialogOpen}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <div className="w-5 h-5 rounded-sm bg-primary" />
                            Create Row Group
                        </DialogTitle>
                        <DialogDescription>
                            Group {selectedRows.size} selected rows together. Metrics will be aggregated.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Group Name (required)</label>
                            <input
                                type="text"
                                value={groupName}
                                onChange={(e) => setGroupName(e.target.value)}
                                placeholder="Enter group name..."
                                className="w-full px-3 py-2 text-sm border rounded-md bg-background"
                            />
                        </div>
                        <div className="text-xs text-muted-foreground">
                            <p className="font-medium mb-1">Metric Calculation:</p>
                            <ul className="list-disc list-inside space-y-1">
                                <li><strong>Spending:</strong> Sum of all rows</li>
                                <li><strong>CV metrics:</strong> Average</li>
                                <li><strong>Other metrics:</strong> Spending-weighted average</li>
                            </ul>
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setGroupDialogOpen(false)}>
                            Cancel
                        </Button>
                        <Button onClick={handleCreateGroup}>
                            Create Group
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}

// Selection checkbox component for table rows
interface RowSelectionCheckboxProps {
    id: string;
    isSelected: boolean;
    onToggle: (id: string) => void;
    disabled?: boolean;
}

export function RowSelectionCheckbox({ id, isSelected, onToggle, disabled }: RowSelectionCheckboxProps) {
    return (
        <Checkbox
            checked={isSelected}
            onCheckedChange={() => onToggle(id)}
            disabled={disabled}
            className="mr-2"
        />
    );
}

// Group details dialog
interface GroupDetailsDialogProps<T> {
    group: GroupedRow | null;
    data: T[];
    onClose: () => void;
    formatCurrency: (num: number) => string;
    formatPercent: (num: number) => string;
    formatNumber: (num: number) => string;
    getMetrics: (item: T) => { spending: number; cpd: number; roas7: number; cv7: number };
}

export function GroupDetailsDialog<T extends { id: string; name: string }>({
    group,
    data,
    onClose,
    formatCurrency,
    formatPercent,
    formatNumber,
    getMetrics,
}: GroupDetailsDialogProps<T>) {
    if (!group) return null;

    const members = data.filter(d => group.memberIds.includes(d.id));

    return (
        <Dialog open={!!group} onOpenChange={() => onClose()}>
            <DialogContent className="max-w-3xl max-h-[80vh]">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <div className="w-5 h-5 rounded-sm bg-primary" />
                        {group.name}
                    </DialogTitle>
                    <DialogDescription>
                        Breakdown of {group.memberIds.length} grouped items
                    </DialogDescription>
                </DialogHeader>
                <ScrollArea className="h-[400px]">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Name</TableHead>
                                <TableHead className="text-right">Spending</TableHead>
                                <TableHead className="text-right">CPD</TableHead>
                                <TableHead className="text-right">ROAS7</TableHead>
                                <TableHead className="text-right">CV7</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {members.map(member => {
                                const metrics = getMetrics(member);
                                return (
                                    <TableRow key={member.id}>
                                        <TableCell className="font-medium">{member.name}</TableCell>
                                        <TableCell className="text-right">{formatCurrency(metrics.spending)}</TableCell>
                                        <TableCell className="text-right">{formatCurrency(metrics.cpd)}</TableCell>
                                        <TableCell className="text-right">{formatPercent(metrics.roas7)}</TableCell>
                                        <TableCell className="text-right">{formatNumber(metrics.cv7)}</TableCell>
                                    </TableRow>
                                );
                            })}
                        </TableBody>
                    </Table>
                    <ScrollBar orientation="vertical" />
                </ScrollArea>
            </DialogContent>
        </Dialog>
    );
}

// Helper function to aggregate metrics for a group
export function aggregateGroupMetrics<T>(
    members: T[],
    getMetrics: (item: T) => {
        spending: number;
        cpd: number;
        roas0?: number;
        roas1?: number;
        roas3?: number;
        roas7: number;
        cv0?: number;
        cv7: number;
        ctr?: number;
        cpi?: number;
        cpm?: number;
    }
) {
    if (members.length === 0) return null;

    const allMetrics = members.map(getMetrics);
    const totalSpending = allMetrics.reduce((sum, m) => sum + m.spending, 0);

    // CV metrics: simple average
    const avgCv7 = Math.floor(allMetrics.reduce((sum, m) => sum + m.cv7, 0) / members.length);
    const avgCv0 = Math.floor(allMetrics.reduce((sum, m) => sum + (m.cv0 || 0), 0) / members.length);

    // Other metrics: spending-weighted average
    const weightedCpd = allMetrics.reduce((sum, m) => sum + m.cpd * m.spending, 0) / totalSpending;
    const weightedRoas0 = allMetrics.reduce((sum, m) => sum + (m.roas0 || 0) * m.spending, 0) / totalSpending;
    const weightedRoas1 = allMetrics.reduce((sum, m) => sum + (m.roas1 || 0) * m.spending, 0) / totalSpending;
    const weightedRoas3 = allMetrics.reduce((sum, m) => sum + (m.roas3 || 0) * m.spending, 0) / totalSpending;
    const weightedRoas7 = allMetrics.reduce((sum, m) => sum + m.roas7 * m.spending, 0) / totalSpending;
    const weightedCtr = allMetrics.reduce((sum, m) => sum + (m.ctr || 0) * m.spending, 0) / totalSpending;
    const weightedCpi = allMetrics.reduce((sum, m) => sum + (m.cpi || 0) * m.spending, 0) / totalSpending;
    const weightedCpm = allMetrics.reduce((sum, m) => sum + (m.cpm || 0) * m.spending, 0) / totalSpending;

    return {
        spending: totalSpending,
        cpd: weightedCpd,
        roas0: weightedRoas0,
        roas1: weightedRoas1,
        roas3: weightedRoas3,
        roas7: weightedRoas7,
        cv0: avgCv0,
        cv7: avgCv7,
        ctr: weightedCtr,
        cpi: weightedCpi,
        cpm: weightedCpm,
    };
}
