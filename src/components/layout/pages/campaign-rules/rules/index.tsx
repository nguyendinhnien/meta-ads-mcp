"use client";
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
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useApiRule } from "@/lib/hooks/use-api-rule";
import { DecreaseBudgetParams, GeneralFilter, IncreaseBudgetParams, PaginatedResponse, RebalanceBudgetParams, Rule, RuleAction } from "@/lib/types-rule";

import { OptimizerFilter, OptimizerFilterOptions, OptimizerFilterType, OptimizerFilters, createDefaultFilters } from "@/components/custom/campaign-rules/rule-filter";
import { getEnabledOptions } from "@/lib/campaign-rules";
import { useKeys } from "@/providers/keys-provider";
import { CopyIcon, PencilIcon, PlayIcon, SlidersHorizontalIcon, Trash2Icon } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import CreateEditRuleModal from "./create-edit-rule-modal";
import SelectAdModal from "./select-ad-modal";
import SelectAdsetModal from "./select-adset-modal";
import SelectCampaignModal from "./select-campaign-modal";
import { ViewHistoriesModal } from "./view-histories-modal";

const ITEMS_PER_PAGE = 50;

export default function ManageRules() {

  const { keys } = useKeys();
  const games = keys.games || [];
  const user = keys.userInfo || { username: "unknown" };
  const members = keys.workspace?.members || [];

  const { getRules, updateRuleStatus, deleteRule, updateRuleMappings, updateRuleMappingsByFilter, triggerRule } = useApiRule();
  const [data, setData] = useState<PaginatedResponse<Rule>>({ items: [], metadata: { page: 1, page_size: 20, total: 0, pages: 0, has_next: false, has_prev: false } });
  const [isLoading, setIsLoading] = useState(true);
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

  // State for filter visibility toggle
  const [showFilters, setShowFilters] = useState(true);

  // State for new reusable filter component
  const [ruleFilters, setRuleFilters] = useState<OptimizerFilters>(createDefaultFilters);

  // State for show target popup
  const [attachedTargets, setAttachedTargets] = useState([]);
  const [targetFilter, setTargetFilter] = useState("");

  useEffect(() => {
    const fetchRules = async () => {
      setIsLoading(true);
      try {
        // Build filters object for multi-select arrays
        const activeFilters: GeneralFilter = {};
        if (ruleFilters.ruleName && ruleFilters.ruleName.length > 0) {
          activeFilters.ruleNamesOrIds = [ruleFilters.ruleName];
        }
        if (ruleFilters.target.length > 0) activeFilters.target = ruleFilters.target;
        if (ruleFilters.status.length > 0) {
          activeFilters.enabled = ruleFilters.status.map(status => status === 'enabled');
        }
        if (ruleFilters.createdBy.length > 0) activeFilters.created_by = ruleFilters.createdBy;
        if (ruleFilters.updatedBy.length > 0) activeFilters.updated_by = ruleFilters.updatedBy;
        //if (ruleFilters.game.length > 0) activeFilters.game = ruleFilters.game;
        //if (ruleFilters.campaign.length > 0) activeFilters.campaign = ruleFilters.campaign;

        const response = await getRules({
          page: currentPage,
          page_size: ITEMS_PER_PAGE,
          sort_by: "created_at",
          sort_order: "desc",
          filters: activeFilters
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
    const timeoutId = setTimeout(fetchRules, ruleFilters.ruleName ? 300 : 0);
    return () => clearTimeout(timeoutId);
  }, [currentPage, getRules, ruleFilters]);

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

  const handleEditRuleSuccess = (updatedRule: Rule) => {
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

  // Server handles filtering, no client-side filtering needed
  // Get unique values for filter options
  const getMembersOptions = () => {
    return members.map(member => ({
      value: member.username,
      label: member.username
    }));
  }

  const getFilterStatusOptions = () => {
    return [
      { value: 'enabled', label: 'Enabled' },
      { value: 'disabled', label: 'Disabled' }
    ];
  }

  const filterOptions: OptimizerFilterOptions = {
    gameOptions: games.map(game => ({
      value: game.appNameID,
      label: `${game.appNameID} (${game.appName})`
    })),
    targetOptions: getEnabledOptions('typeTarget'),
    statusOptions: getFilterStatusOptions(),
    createdByOptions: getMembersOptions(),
    updatedByOptions: getMembersOptions(),
    campaignOptions: [],
  };

  const enabledFilters: OptimizerFilterType[] = [
    'ruleName', 'target', 'status', 'createdBy', 'updatedBy'
    //, 'game', 'campaign'
  ];

  // Check if any filters are active (check array lengths)
  const hasActiveFilters = () => {
    return ruleFilters.ruleName.length > 0 ||
      Object.entries(ruleFilters)
        .filter(([key]) => key !== 'ruleName')
        .some(([, value]) => Array.isArray(value) && value.length > 0);
  };

  // Handle filter changes from the reusable component
  const handleFiltersChange = useCallback((newFilters: OptimizerFilters) => {
    setRuleFilters(newFilters);
  }, []);

  // Server handles filtering and pagination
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

  const handleRun = async (rule: Rule) => {
    try {
      if (rule.enabled) {
        const triggerData = await triggerRule(rule.id);
        toast.success(`Trigger rule ${rule.name} success ${triggerData.message}`);
      } else {
        toast.error(`Rule ${rule.name} is disabled. Please enable it before triggering.`);
      }
    } catch (error) {
      console.error('Failed to trigger rule:', error);
      toast.error('Failed to trigger rule. Please try again.');
    }
  };

  const formatCondition = (rule: Rule): string => {
    if (rule.format === 'switch_budget') {
      const srcConditions = rule.conditions.filter(c => c.group === 'src')
        .map(c => `${c.metric} ${c.operator} ${c.value}`)
      const destConditions = rule.conditions.filter(c => c.group === 'dst')
        .map(c => `${c.metric} ${c.operator} ${c.value}`)
      return `Src: ${srcConditions.join(" AND ")}\nDst: ${destConditions.join(" AND ")}`;
    }
    return rule.conditions.map(condition =>
      `${condition.metric} ${condition.operator} ${condition.value}`
    ).join(" AND ");
  };

  const formatAction = (rule: Rule): string => {
    return rule.actions.map((action: RuleAction) => {
      let valueText = "";
      const value = action.params?.value;
      const params = action.params as (IncreaseBudgetParams | DecreaseBudgetParams | RebalanceBudgetParams | null);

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

        case 'rebalance_budget':
          if (params?.method === 'shift') {
            return `Switch Budget: Shift`;
          } else if (params?.method === 'percentage') {
            return `Switch Budget: ${value}%`;
          } else if (params?.method === 'value') {
            return `Switch Budget: ${value}`;
          } else {
            return '[Invalid Value]';
          }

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

  const handleShowTarget = async (rule: Rule) => {
    setSelectedRuleForTarget(rule);
    if (rule.target === 'adset') {
      setIsAdsetModalOpen(true);
    } else if (rule.target === 'ad') {
      setIsAdModalOpen(true);
    } else {
      setIsCampaignModalOpen(true);
    }
  };

  return (
    <TooltipProvider>
      <div className="container mx-auto py-6 pl-6 pr-6">
        <div className="mb-6 space-y-4">
          {/* Header with Filter Toggle */}
          <div className="flex justify-between items-center">
            <h1 className="text-2xl font-bold">Campaign Rules</h1>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                onClick={() => setShowFilters(!showFilters)}
              >
                <SlidersHorizontalIcon className="mr-2 h-4 w-4" />
                Filters
              </Button>
              <Button onClick={handleCreate}>+ Create Rule</Button>
            </div>
          </div>

          <OptimizerFilter
            filters={ruleFilters}
            onFiltersChange={handleFiltersChange}
            enabledFilters={enabledFilters}
            filterOptions={filterOptions}
            isVisible={showFilters}
            onToggleVisibility={() => setShowFilters(!showFilters)}
            onSearch={() => {
              if (currentPage !== 1) setCurrentPage(1);
            }}
            onClear={() => {
              setCurrentPage(1);
            }}
          />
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
                <TableHead>Rule</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Target</TableHead>
                <TableHead>Conditions</TableHead>
                <TableHead>Actions Rule</TableHead>
                <TableHead>Frequency</TableHead>
                <TableHead>Created By</TableHead>
                <TableHead>Updated By</TableHead>
                <TableHead className="w-[150px]"></TableHead>
                <TableHead className="w-[150px]"></TableHead>
                <TableHead className="w-[120px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={11} className="text-center py-8">
                    Loading...
                  </TableCell>
                </TableRow>
              ) : currentItems.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={11} className="text-center py-8">
                    {hasActiveFilters() ? 'No rules match the current filters' : 'No rules found'}
                  </TableCell>
                </TableRow>
              ) : (
                currentItems.map((rule) => (
                  <TableRow key={rule.id}>
                    <TableCell>
                      <div className="font-medium">{rule.name}</div>
                      <div className="text-xs text-muted-foreground">ID: {rule.id}</div>
                    </TableCell>
                    <TableCell>
                      <Switch
                        checked={rule.enabled}
                        onCheckedChange={() => toggleStatus(rule)}
                      />
                    </TableCell>
                    <TableCell>{rule.target}</TableCell>
                    <TableCell className="whitespace-pre-line">{formatCondition(rule)}</TableCell>
                    <TableCell>{formatAction(rule)}</TableCell>
                    <TableCell>{formatFrequency(rule.frequency)}</TableCell>
                    <TableCell>{rule.created_by}</TableCell>
                    <TableCell>{rule.updated_by}</TableCell>
                    <TableCell className="w-[150px] whitespace-nowrap">
                      <div>
                        <Button
                          className="w-full center"
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            rule.filter_mode === "FILTER"
                              ? handleShowTarget(rule)
                              : handleUpdateTarget(rule)
                          }
                          disabled={false}
                          tabIndex={0}
                          title={
                            rule.filter_mode === "FILTER"
                              ? undefined
                              : rule.filter_mode === "FILTER"
                              ? "Update target is disabled when filter mode is FILTER"
                              : undefined
                          }
                        >
                          {rule.filter_mode === "FILTER"
                            ? `Show target ${rule.target}`
                            : `Update target ${rule.target}`}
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
                    <TableCell className="w-[120px] whitespace-nowrap">
                      <div className="flex gap-1">
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleEdit(rule)}
                              aria-label="Edit rule"
                              disabled={rule.created_by != user.username}
                            >
                              <PencilIcon className="h-4 w-4" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>
                            <p>Edit</p>
                          </TooltipContent>
                        </Tooltip>

                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleClone(rule)}
                              aria-label="Clone rule"
                            >
                              <CopyIcon className="h-4 w-4" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>
                            <p>Clone</p>
                          </TooltipContent>
                        </Tooltip>

                        {process.env.NEXT_PUBLIC_ENVIRONMENT !== "production" && (
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleRun(rule)}
                                aria-label="Run rule"
                              >
                                <PlayIcon className="h-4 w-4" />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>
                              <p>Run</p>
                            </TooltipContent>
                          </Tooltip>
                        )}

                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setRuleToDelete(rule);
                                setIsDeleteDialogOpen(true);
                              }}
                              className="text-red-500 hover:text-red-600"
                              aria-label="Delete rule"
                            >
                              <Trash2Icon className="h-4 w-4" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>
                            <p>Delete</p>
                          </TooltipContent>
                        </Tooltip>
                      </div>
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
          {hasActiveFilters() && <span className="text-blue-600"> (filtered)</span>}
        </div>

        <CreateEditRuleModal
          isOpen={isModalOpen}
          onClose={() => {
            setIsModalOpen(false);
            setSelectedRule(undefined);
          }}
          onSuccess={handleEditRuleSuccess}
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
          filterMode={selectedRuleForTarget?.filter_mode}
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
          onToggleAll={async ({ filters, isSelect }) => {
            if (!selectedRuleForTarget) return;
            try {
              const updatedRule = await updateRuleMappingsByFilter(
                selectedRuleForTarget.id,
                selectedRuleForTarget.target,
                isSelect ? 'select' : 'deselect',
                filters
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
          filterMode={selectedRuleForTarget?.filter_mode}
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
          onToggleAll={async ({ filters, isSelect }) => {
            if (!selectedRuleForTarget) return;
            try {
              const updatedRule = await updateRuleMappingsByFilter(
                selectedRuleForTarget.id,
                selectedRuleForTarget.target,
                isSelect ? 'select' : 'deselect',
                filters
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
          onToggleAll={async ({ filters, isSelect }) => {
            if (!selectedRuleForTarget) return;
            try {
              const updatedRule = await updateRuleMappingsByFilter(
                selectedRuleForTarget.id,
                selectedRuleForTarget.target,
                isSelect ? 'select' : 'deselect',
                filters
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
    </TooltipProvider>
  );
}

