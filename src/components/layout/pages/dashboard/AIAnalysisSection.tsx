import { useState, useRef, useEffect, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import {
  BrainIcon,
  SendIcon,
  SparklesIcon,
  TrendingUpIcon,
  TrendingDownIcon,
  AlertTriangleIcon,
  LightbulbIcon,
  MessageSquareIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  Loader2Icon
} from 'lucide-react';
import { toast } from 'sonner';
import { useDashboardApi, buildUaDashboardRequest, type DashboardFilters } from '@/lib/hooks/use-api-dashboard';
import { useKeys } from '@/providers/keys-provider';
import { getTrackingSummaryApi, getTrackingCampaignsApi } from '@/lib/api';
import type { UaDashboardAiAnalysisInsight } from '@/lib/type-dashboard';
import type { DateRange } from 'react-day-picker';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

interface AIAnalysisSectionProps {
  filters: DashboardFilters;
  dateRange: DateRange | undefined;
}

const AIAnalysisSection = ({ filters, dateRange }: AIAnalysisSectionProps) => {
  const { keys } = useKeys();
  const { getUaAiAnalysisApi } = useDashboardApi();
  const [isExpanded, setIsExpanded] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [insights, setInsights] = useState<UaDashboardAiAnalysisInsight[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(true);
  const [insightError, setInsightError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const request = useMemo(
    () =>
      buildUaDashboardRequest(
        filters,
        dateRange,
      ),
    [filters, dateRange, keys.workspace?.workspaceCode, keys.adAccounts]
  );

  const [kpisState, setKpisState] = useState<any[]>([]);
  const [campaignsState, setCampaignsState] = useState<any[]>([]);

  useEffect(() => {
    const cancelled = false;
    setIsAnalyzing(true);
    setInsightError(null);
    // getUaAiAnalysisApi(request)
    //   .then((res) => {
    //     if (!cancelled) setInsights(res.insights ?? []);
    //   })
    //   .catch((err) => {
    //     if (!cancelled) {
    //       setInsightError(err?.message ?? 'Failed to load AI insights');
    //       setInsights([]);
    //     }
    //   })
    //   .finally(() => {
    //     if (!cancelled) setIsAnalyzing(false);
    //   });
    // return () => {
    //   cancelled = true;
    // };
  }, [request]);

  // Fetch tracking summary and campaigns to replace mock data usage
  useEffect(() => {
    let cancelled = false;
    const fetchTrackingData = async () => {
      try {
        const startDate = request.start_date;
        const endDate = request.end_date;

        // const summary = await getTrackingSummaryApi({
        //   startDate,
        //   endDate,
        //   compareStartDate: startDate,
        //   compareEndDate: endDate,
        //   app: request.app_name || undefined,
        //   platform: request.platform === 'All' ? undefined : request.platform,
        //   country: request.geo === 'All' ? undefined : request.geo,
        //   adAccountIds: undefined,
        // });

        // const campaignsResp = await getTrackingCampaignsApi({
        //   startDate,
        //   endDate,
        //   app: request.app_name || undefined,
        //   platform: request.platform === 'All' ? undefined : request.platform,
        //   country: request.geo === 'All' ? undefined : request.geo,
        //   page: 1,
        //   pageSize: 10,
        //   adAccountIds: undefined,
        // });

        // if (cancelled) return;

        // // Map summary.metrics to KPI-like array
        // const metrics = summary?.metrics ?? {};
        // const kpis = Object.keys(metrics).map((key) => {
        //   const metric = metrics[key] || { value: 0, change_ratio: 0 };
        //   const change = metric.change_ratio ?? 0;
        //   const value = metric.value ?? 0;
        //   const previousValue = change ? value / (1 + change / 100) : 0;
        //   const format = key.toLowerCase().includes('spend') || key.toLowerCase().includes('spending') || key.toLowerCase().includes('spend')
        //     ? 'currency'
        //     : key.toLowerCase().includes('roas')
        //       ? 'percentage'
        //       : 'number';

        //   return {
        //     label: key,
        //     value,
        //     previousValue,
        //     format,
        //   };
        // });

        // // Campaigns list could be in data, results or items depending on API shape
        // const campaigns = campaignsResp?.data ?? campaignsResp?.results ?? campaignsResp?.items ?? campaignsResp?.campaigns ?? [];

        // setKpisState(kpis);
        // setCampaignsState(campaigns);
      } catch (error) {
        console.error('Error fetching tracking data for AIAnalysisSection', error);
      }
    };

    fetchTrackingData();

    return () => {
      cancelled = true;
    };
  }, [request]);

  const handleSendMessage = async () => {
    if (!inputValue.trim() || isLoading) return;

    const userMessage: Message = { role: 'user', content: inputValue };
    setMessages(prev => [...prev, userMessage]);
    setInputValue('');
    setIsLoading(true);

    // Prepare context for AI (use real tracking data when available)
    const context = {
      kpis: kpisState,
      campaigns: campaignsState,
      currentInsights: insights,
    };

    let assistantContent = '';

    try {
      // Supabase integration not available - using fallback
      // const response = await fetch(CHAT_URL, {
      //   method: 'POST',
      //   headers: {
      //     'Content-Type': 'application/json',
      //     'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
      //   },
      //   body: JSON.stringify({
      //     type: 'chat',
      //     messages: [...messages, userMessage],
      //     context
      //   }),
      // });

      // if (!response.ok) {
      //   if (response.status === 429) {
      //     toast.error('Rate limit exceeded. Please try again later.');
      //     throw new Error('Rate limit exceeded');
      //   }
      //   if (response.status === 402) {
      //     toast.error('AI credits exhausted. Please add credits to continue.');
      //     throw new Error('Payment required');
      //   }
      //   throw new Error('Failed to get response');
      // }

      // const reader = response.body?.getReader();
      // const decoder = new TextDecoder();

      // if (!reader) throw new Error('No reader available');

      // // Add empty assistant message that we'll update
      // setMessages(prev => [...prev, { role: 'assistant', content: '' }]);

      // while (true) {
      //   const { done, value } = await reader.read();
      //   if (done) break;

      //   const text = decoder.decode(value, { stream: true });
      //   const lines = text.split('\n');

      //   for (const line of lines) {
      //     if (line.startsWith('data: ')) {
      //       const jsonStr = line.slice(6).trim();
      //       if (jsonStr === '[DONE]') continue;

      //       try {
      //         const parsed = JSON.parse(jsonStr);
      //         const content = parsed.choices?.[0]?.delta?.content;
      //         if (content) {
      //           assistantContent += content;
      //           setMessages(prev => {
      //             const updated = [...prev];
      //             updated[updated.length - 1] = { role: 'assistant', content: assistantContent };
      //             return updated;
      //           });
      //         }
      //       } catch {
      //         // Ignore parse errors
      //       }
      //     }
      //   }
      // }

      // Fallback response
      setTimeout(() => {
        assistantContent = 'I can help you analyze your UA performance. Based on your current data, I see strong ROAS 7 performance with a 9.7% increase. Consider scaling high-performing campaigns and reviewing DE market targeting.';
        setMessages(prev => [...prev, { role: 'assistant', content: assistantContent }]);
        setIsLoading(false);
      }, 1000);
    } catch (error) {
      console.error('Error sending message:', error);
      if (!assistantContent) {
        setMessages(prev => [
          ...prev,
          { role: 'assistant', content: 'I apologize, but I encountered an error. Please try again.' }
        ]);
      }
      setIsLoading(false);
    }
  };

  const getInsightIcon = (type: UaDashboardAiAnalysisInsight['type']) => {
    switch (type) {
      case 'positive': return <TrendingUpIcon className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />;
      case 'negative': return <TrendingDownIcon className="w-4 h-4 text-destructive" />;
      case 'warning': return <AlertTriangleIcon className="w-4 h-4 text-amber-600 dark:text-amber-400" />;
      case 'suggestion': return <LightbulbIcon className="w-4 h-4 text-primary" />;
    }
  };

  const getInsightBadge = (type: UaDashboardAiAnalysisInsight['type']) => {
    const variants: Record<UaDashboardAiAnalysisInsight['type'], string> = {
      positive: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
      negative: 'bg-destructive/10 text-destructive border-destructive/20',
      warning: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
      suggestion: 'bg-primary/10 text-primary border-primary/20',
    };
    return variants[type];
  };

  return (
    <section hidden id="ai-analysis" className="mb-8 scroll-mt-20">
      <div className="rounded-lg border border-border bg-card p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-primary/10">
              <BrainIcon className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h3 className="font-semibold text-foreground/90 flex items-center gap-2">
                AI Performance Analysis
                <SparklesIcon className="w-4 h-4 text-primary" />
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">Powered by AI insights and recommendations</p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsExpanded(!isExpanded)}
            className="gap-2"
          >
            <MessageSquareIcon className="w-4 h-4" />
            Chat
            {isExpanded ? <ChevronUpIcon className="w-3 h-3" /> : <ChevronDownIcon className="w-3 h-3" />}
          </Button>
        </div>

        {/* Insights Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4">
          {insightError && (
            <div className="col-span-2 rounded-lg border border-border bg-card p-3 text-destructive text-sm">
              {insightError}
            </div>
          )}
          {isAnalyzing ? (
            <div className="col-span-2 flex items-center justify-center py-8">
              <Loader2Icon className="w-6 h-6 animate-spin text-primary" />
              <span className="ml-2 text-sm text-muted-foreground">Analyzing performance data...</span>
            </div>
          ) : (
            insights.map((insight, idx) => (
              <div
                key={idx}
                className="p-3 rounded-lg border border-border bg-card hover:border-primary/30 transition-colors"
              >
                <div className="flex items-start gap-2">
                  {getInsightIcon(insight.type)}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-sm font-medium text-foreground/90 truncate">{insight.title}</span>
                      <Badge variant="outline" className={`text-[10px] px-1.5 py-0 ${getInsightBadge(insight.type)}`}>
                        {insight.type}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground line-clamp-2">{insight.description}</p>
                    {insight.action && (
                      <Button variant="link" size="sm" className="h-auto p-0 mt-1 text-xs text-primary">
                        {insight.action} →
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Chat Interface */}
        {isExpanded && (
          <div className="border-t border-border pt-4">
            <ScrollArea className="h-[200px] pr-4 mb-3" ref={scrollRef}>
              {messages.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground text-sm">
                  <MessageSquareIcon className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  Ask me anything about your UA performance...
                </div>
              ) : (
                <div className="space-y-3">
                  {messages.map((msg, idx) => (
                    <div
                      key={idx}
                      className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[80%] px-3 py-2 rounded-lg text-sm ${msg.role === 'user'
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-secondary text-secondary-foreground'
                          }`}
                      >
                        {msg.content || (isLoading && idx === messages.length - 1 && (
                          <span className="flex items-center gap-2">
                            <Loader2Icon className="w-3 h-3 animate-spin" />
                            Thinking...
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </ScrollArea>

            <div className="flex gap-2">
              <Input
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                placeholder="Ask about campaign performance, optimization tips..."
                className="flex-1 h-9 text-sm"
                disabled={isLoading}
              />
              <Button
                size="sm"
                onClick={handleSendMessage}
                disabled={!inputValue.trim() || isLoading}
                className="px-3"
              >
                <SendIcon className="w-4 h-4" />
              </Button>
            </div>

            <div className="flex flex-wrap gap-2 mt-2">
              {['Why is CPD rising?', 'Best performing geo?', 'Budget optimization tips'].map((suggestion) => (
                <Button
                  key={suggestion}
                  variant="outline"
                  size="sm"
                  className="text-xs h-6 px-2"
                  onClick={() => setInputValue(suggestion)}
                >
                  {suggestion}
                </Button>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

export default AIAnalysisSection;
