"use client";
import { useEffect, useState, useRef } from "react";
import { useApiRule } from "@/lib/hooks/use-api-rule";
import SelectCampaignModal from "./select-campaign-modal";
import SelectAdsetModal from "./select-adset-modal";
import SelectAdModal from "./select-ad-modal";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { MoreVertical, RefreshCw, Check } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import CreateEditRuleModal from "./create-edit-rule-modal";
import { Rule, PaginatedResponse, RuleAction, IncreaseBudgetParams, DecreaseBudgetParams } from "@/lib/types-rule";
import { ViewHistoriesModal } from "./view-histories-modal";
import { toast } from "sonner";

const ITEMS_PER_PAGE = 50;

export default function ManageRules() {
  const { getRules, updateRuleStatus, deleteRule, updateRuleMappings, triggerOptimizerSync } = useApiRule();
  const [data, setData] = useState<PaginatedResponse<Rule>>({ items: [], metadata: { page: 1, page_size: 20, total: 0, pages: 0, has_next: false, has_prev: false } });
  const [isLoading, setIsLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncStatus, setSyncStatus] = useState<'idle' | 'syncing' | 'synced'>('idle');
  const syncTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedRule, setSelectedRule] = useState<Rule | undefined>();
  const [modalMode, setModalMode] = useState<'create' | 'edit' | 'clone'>('create');
  const [isCampaignModalOpen, setIsCampaignModalOpen] = useState(false);
  const [isAdsetModalOpen, setIsAdsetModalOpen] = useState(false);
  const [isAdModalOpen, setIsAdModalOpen] = useState(false);
  const [selectedRuleForTarget, setSelectedRuleForTarget] = useState<Rule | null>(null);
  const [isHistoriesModalOpen, setIsHistoriesModalOpen] = useState(false);
  const [selectedRuleForHistories, setSelectedRuleForHistories] = useState<Rule | null>(null);

  // State for delete confirmation dialog
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [ruleToDelete, setRuleToDelete] = useState<Rule | null>(null);

  useEffect(() => {
    const fetchRules = async () => {
      setIsLoading(true);
      try {
        const response = await getRules({
          enabled_only: false,
          page: currentPage,
          page_size: ITEMS_PER_PAGE,
          sort_by: "created_at",
          sort_order: "desc",
          search: searchQuery || undefined
        });
        setData(response);
      } catch (error) {
        console.error('Failed to fetch rules:', error);
        toast.error('Failed to load rules. Please try again.');
      } finally {
        setIsLoading(false);
      }
    };

    // Add a small delay when searching to prevent too many API calls
    const timeoutId = setTimeout(fetchRules, searchQuery ? 300 : 0);
    return () => clearTimeout(timeoutId);
  }, [currentPage, searchQuery]);

  const toggleStatus = async (rule: Rule) => {
    try {
      const updatedRule = await updateRuleStatus(rule.id, !rule.enabled);
      setData(prev => ({
        ...prev,
        items: prev.items.map(item =>
          item.id === updatedRule.id
            ? { ...item, enabled: updatedRule.enabled }
            : item
        )
      }));
      toast.success(`Update rule ${rule.name} status success`);
    } catch (error) {
      console.error('Failed to update rule status:', error);
      toast.error('Failed to update rule status. Please try again.');
    }
  };

  const handleDelete = async (rule: Rule) => {
    try {
      const deletedId = await deleteRule(rule.id);
      // Remove rule from local state
      setData(prev => ({
        ...prev,
        items: prev.items.filter(item => item.id !== deletedId),
        metadata: {
          ...prev.metadata,
          total: prev.metadata.total - 1
        }
      }));
      toast.success(`Delete rule ${rule.name} success`);
    } catch (error) {
      console.error('Failed to delete rule:', error);
      toast.error('Failed to delete rule. Please try again.');
    }
  };

  const handleRuleSuccess = (updatedRule: Rule) => {
    if (modalMode === 'edit') {
      // Update existing rule
      setData(prev => ({
        ...prev,
        items: prev.items.map(item =>
          item.id === updatedRule.id ? updatedRule : item
        )
      }));
    } else {
      // Add new rule for create and clone at the beginning of the list
      setData(prev => ({
        ...prev,
        items: [updatedRule, ...prev.items],
        metadata: {
          ...prev.metadata,
          total: prev.metadata.total + 1
        }
      }));
    }
    setIsModalOpen(false);
    setSelectedRule(undefined);
  };

  // Reset to first page when search query changes
  useEffect(() => {
    if (searchQuery && currentPage !== 1) {
      setCurrentPage(1);
    }
  }, [searchQuery]);

  // No client-side filtering - use server's pagination
  const currentItems = data.items;
  const totalPages = data.metadata.pages;

  const formatFrequency = (minutes: number): string => {
    if (minutes < 60) {
      return `Every ${minutes} minute${minutes !== 1 ? 's' : ''}`;
    }
    const hours = minutes / 60;
    if (hours < 24) {
      return `Every ${hours} hour${hours !== 1 ? 's' : ''}`;
    }
    const days = hours / 24;
    return `Every ${days} day${days !== 1 ? 's' : ''}`;
  };

  const handleEdit = (rule: Rule) => {
    setModalMode('edit');
    setSelectedRule(rule);
    setIsModalOpen(true);
  };

  const handleCreate = () => {
    setModalMode('create');
    setSelectedRule(undefined);
    setIsModalOpen(true);
  };

  const handleClone = (rule: Rule) => {
    setModalMode('clone');
    setSelectedRule(rule);
    setIsModalOpen(true);
  };

  const formatCondition = (rule: Rule): string => {
    return rule.conditions.map(condition =>
      `${condition.metric} ${condition.operator} ${condition.value}`
    ).join(" AND ");
  };

  const formatAction = (rule: Rule): string => {
    return rule.actions.map((action: RuleAction) => {
      let valueText = "";
      const value = action.params?.value;
      console.log("action =", action);
      const params = action.params as (IncreaseBudgetParams | DecreaseBudgetParams | null);

      switch (action.type) {
        case 'increase_budget':
        case 'decrease_budget':
          if (typeof value === 'number') {
            const sign = action.type === 'increase_budget' ? '+' : '-';
            const unit = params?.method === 'percentage' ? '%' : '';
            valueText = `${sign}${value}${unit}`;
          } else {
            valueText = '[Invalid Value]';
          }
          return `${action.type === 'increase_budget' ? 'Increase Budget by' : 'Decrease Budget by'} ${valueText}`;

        case 'set_budget':
          if (typeof value === 'number') {
            valueText = `${value}`;
          } else if (typeof value === 'string' && value.trim() !== '') {
            valueText = value; // Keep string if not empty
          } else {
            valueText = '[No Value]';
          }
          return `Set Budget to ${valueText}`;

        case 'pause':
          return 'Pause Target';

        case 'start':
          return 'Start Target';

        // Handle potential old types or unexpected types gracefully
        default:
          if (typeof value === 'number') {
            // Basic formatting for unknown number values
            valueText = value.toString();
          } else if (value !== null && value !== undefined) {
            valueText = String(value);
          } else {
            valueText = '[No Value]';
          }
          return `${action.type} ${valueText}`;
      }
    }).join(", ");
  };

  const handleUpdateTarget = (rule: Rule) => {
    setSelectedRuleForTarget(rule);
    if (rule.target === 'adset') {
      setIsAdsetModalOpen(true);
    } else if (rule.target === 'ad') {
      setIsAdModalOpen(true);
    } else {
      setIsCampaignModalOpen(true);
    }
  };

  const handleSyncRules = async () => {
    try {
      // Clear current timeout if it exists
      if (syncTimeoutRef.current) {
        clearTimeout(syncTimeoutRef.current);
        syncTimeoutRef.current = null;
      }

      // Update status
      setSyncStatus('syncing');
      setIsSyncing(true);

      // Call the API to sync
      await triggerOptimizerSync();

      // Use a single timeout and save reference
      syncTimeoutRef.current = setTimeout(() => {
        // Sync completed, update status
        setIsSyncing(false);
        setSyncStatus('synced');

        // Reset timeout to go back to 'idle'
        syncTimeoutRef.current = setTimeout(() => {
          setSyncStatus('idle');
          syncTimeoutRef.current = null;
        }, 2000);
      }, 5000);

      toast.success("Sync request sent to optimizer service");
    } catch (error) {
      console.error('Error syncing rules:', error);
      toast.error('Failed to sync rules. Please try again.');
      setIsSyncing(false);
      setSyncStatus('idle');

      if (syncTimeoutRef.current) {
        clearTimeout(syncTimeoutRef.current);
        syncTimeoutRef.current = null;
      }
    }
  };

  // Clean up timeout on unmount
  useEffect(() => {
    return () => {
      if (syncTimeoutRef.current) {
        clearTimeout(syncTimeoutRef.current);
      }
    };
  }, []);

  return (
    <div className="container mx-auto py-6 pl-6 pr-6">
      <div className="mb-6 space-y-4">
        <div className="flex justify-between items-center">
          <h1 className="text-2xl font-bold">Campaign Rules</h1>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              onClick={handleSyncRules}
              disabled={isSyncing}
              className="min-w-[180px]"
            >
              {syncStatus === 'syncing' && (
                <>
                  <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                  Syncing...
                </>
              )}
              {syncStatus === 'synced' && (
                <>
                  <Check className="mr-2 h-4 w-4 text-green-500" />
                  Synced
                </>
              )}
              {syncStatus === 'idle' && 'Sync Campaigns/Adsets'}
            </Button>
            <Button onClick={handleCreate}>+ Create Rule</Button>
          </div>
        </div>

        {/* <div className="flex flex-wrap gap-4">
          <div className="flex-1 min-w-[200px]">
            <Input
              placeholder="Search rules..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full"
            />
          </div>
        </div> */}
      </div>

      {/* {error && (
        <div className="mb-4 p-4 text-red-500 bg-red-50 rounded-md border border-red-200">
          {error}
        </div>
      )} */}

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Rule Name</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Target</TableHead>
              <TableHead>Conditions</TableHead>
              <TableHead>Actions Rule</TableHead>
              <TableHead>Frequency</TableHead>
              <TableHead className="w-[150px]"></TableHead>
              <TableHead className="w-[150px]"></TableHead>
              <TableHead className="w-[100px]"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={9} className="text-center py-8">
                  Loading...
                </TableCell>
              </TableRow>
            ) : currentItems.length === 0 ? (
              <TableRow>
                <TableCell colSpan={9} className="text-center py-8">
                  No rules found
                </TableCell>
              </TableRow>
            ) : (
              currentItems.map((rule) => (
                <TableRow key={rule.id}>
                  <TableCell>{rule.name}</TableCell>
                  <TableCell>
                    <Switch
                      checked={rule.enabled}
                      onCheckedChange={() => toggleStatus(rule)}
                    />
                  </TableCell>
                  <TableCell>{rule.target}</TableCell>
                  <TableCell>{formatCondition(rule)}</TableCell>
                  <TableCell>{formatAction(rule)}</TableCell>
                  <TableCell>{formatFrequency(rule.frequency)}</TableCell>
                  <TableCell className="w-[150px] whitespace-nowrap">
                    <div>
                      <Button className="w-full center"
                        variant="outline"
                        size="sm"
                        onClick={() => handleUpdateTarget(rule)}
                      >
                        Update target {rule.target}
                      </Button>
                    </div>
                  </TableCell>
                  <TableCell className="w-[150px] whitespace-nowrap">
                    <div>
                      <Button className="w-full center"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setSelectedRuleForHistories(rule);
                          setIsHistoriesModalOpen(true);
                        }}
                      >
                        Logs Execution
                      </Button>
                    </div>
                  </TableCell>
                  <TableCell className="w-[100px] whitespace-nowrap">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="outline" className="h-8 w-8 p-0">
                          <MoreVertical className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="center">
                        <DropdownMenuItem onClick={() => handleEdit(rule)}>
                          Edit
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleClone(rule)}>
                          Clone
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => {
                            setRuleToDelete(rule);
                            setIsDeleteDialogOpen(true);
                          }}
                          className="text-red-500"
                        >
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {totalPages > 1 && (
        <div className="mt-4 flex justify-center">
          <Pagination>
            <PaginationContent>
              {currentPage > 1 && (
                <PaginationItem>
                  <PaginationPrevious
                    onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                  />
                </PaginationItem>
              )}

              {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                <PaginationItem key={pageNum}>
                  <PaginationLink
                    onClick={() => setCurrentPage(pageNum)}
                    isActive={currentPage === pageNum}
                  >
                    {pageNum}
                  </PaginationLink>
                </PaginationItem>
              ))}

              {currentPage < totalPages && (
                <PaginationItem>
                  <PaginationNext
                    onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                  />
                </PaginationItem>
              )}
            </PaginationContent>
          </Pagination>
        </div>
      )}

      <div className="mt-2 text-center text-sm text-muted-foreground">
        Showing {((currentPage - 1) * ITEMS_PER_PAGE) + 1} to {Math.min(currentPage * ITEMS_PER_PAGE, data.metadata.total)} of {data.metadata.total} entries
      </div>

      <CreateEditRuleModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setSelectedRule(undefined);
        }}
        onSuccess={handleRuleSuccess}
        initialData={selectedRule}
        mode={modalMode}
      />

      <SelectCampaignModal
        isOpen={isCampaignModalOpen}
        onClose={() => {
          setIsCampaignModalOpen(false);
          setSelectedRuleForTarget(null);
        }}
        ruleName={selectedRuleForTarget?.name || ''}
        ruleId={selectedRuleForTarget?.id || ''}
        targetType={selectedRuleForTarget?.target || ''}
        onSelect={async ({ addCampaigns, removeCampaigns }) => {
          if (addCampaigns.length === 0 && removeCampaigns.length === 0) {
            toast.warning('No campaigns changed');
            return;
          }
          if (!selectedRuleForTarget) return;
          try {
            const updatedRule = await updateRuleMappings(
              selectedRuleForTarget.id,
              addCampaigns,
              removeCampaigns
            );
            // Update the rule in the local state
            setData(prev => ({
              ...prev,
              items: prev.items.map(item =>
                item.id === updatedRule.id ? updatedRule : item
              )
            }));
            toast.success(`Update rule ${selectedRuleForTarget.name} campaign success`);
          } catch (error) {
            console.error('Failed to update rule campaign:', error);
            toast.error('Failed to update rule campaign. Please try again.');
          }
        }}
      />

      <SelectAdsetModal
        isOpen={isAdsetModalOpen}
        onClose={() => {
          setIsAdsetModalOpen(false);
          setSelectedRuleForTarget(null);
        }}
        ruleName={selectedRuleForTarget?.name || ''}
        ruleId={selectedRuleForTarget?.id || ''}
        targetType={selectedRuleForTarget?.target || ''}
        onSelect={async ({ addAdsets, removeAdsets }) => {
          if (addAdsets.length === 0 && removeAdsets.length === 0) {
            toast.warning('No adsets changed');
            return;
          }
          if (!selectedRuleForTarget) return;
          try {
            const updatedRule = await updateRuleMappings(
              selectedRuleForTarget.id,
              addAdsets,
              removeAdsets
            );
            // Update the rule in the local state
            setData(prev => ({
              ...prev,
              items: prev.items.map(item =>
                item.id === updatedRule.id ? updatedRule : item
              )
            }));
            toast.success(`Update rule ${selectedRuleForTarget.name} adset success`);
          } catch (error) {
            console.error('Failed to update rule adset:', error);
            toast.error('Failed to update rule adset. Please try again.');
          }
        }}
      />

      <SelectAdModal
        isOpen={isAdModalOpen}
        onClose={() => {
          setIsAdModalOpen(false);
          setSelectedRuleForTarget(null);
        }}
        ruleName={selectedRuleForTarget?.name || ''}
        ruleId={selectedRuleForTarget?.id || ''}
        targetType={selectedRuleForTarget?.target || ''}
        onSelect={async ({ addAds, removeAds }) => {
          if (addAds.length === 0 && addAds.length === 0) {
            toast.warning('No ads changed');
            return;
          }
          if (!selectedRuleForTarget) return;
          try {
            const updatedRule = await updateRuleMappings(
              selectedRuleForTarget.id,
              addAds,
              removeAds
            );
            // Update the rule in the local state
            setData(prev => ({
              ...prev,
              items: prev.items.map(item =>
                item.id === updatedRule.id ? updatedRule : item
              )
            }));
            toast.success(`Update rule ${selectedRuleForTarget.name} ad success`);
          } catch (error) {
            console.error('Failed to update rule ad:', error);
            toast.error('Failed to update rule ad. Please try again.');
          }
        }}
      />

      <ViewHistoriesModal
        isOpen={isHistoriesModalOpen}
        onClose={() => {
          setIsHistoriesModalOpen(false);
          setSelectedRuleForHistories(null);
        }}
        ruleName={selectedRuleForHistories?.name || ''}
        ruleId={selectedRuleForHistories?.id || ''}
      />

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the rule
              {ruleToDelete?.name} and all associated data.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setRuleToDelete(null)}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (ruleToDelete) {
                  handleDelete(ruleToDelete);
                  setRuleToDelete(null);
                }
              }}
              className="bg-red-600 hover:bg-red-700"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
