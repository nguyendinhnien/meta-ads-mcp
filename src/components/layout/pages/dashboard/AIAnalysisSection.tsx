import { useState, useRef, useEffect } from 'react';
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
import { kpiMetrics, campaignTableData } from '@/lib/mockData';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

interface Insight {
  type: 'positive' | 'negative' | 'warning' | 'suggestion';
  title: string;
  description: string;
  action?: string;
}

// const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/ua-ai-analysis`; // Commented out - not available in this project

const AIAnalysisSection = () => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [insights, setInsights] = useState<Insight[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Generate insights on mount
  useEffect(() => {
    generateInsights();
  }, []);

  const generateInsights = async () => {
    setIsAnalyzing(true);

    // Prepare performance data summary
    const performanceData = {
      kpis: kpiMetrics.map(k => ({
        label: k.label,
        value: k.value,
        change: ((k.value - k.previousValue) / k.previousValue * 100).toFixed(1)
      })),
      topCampaign: campaignTableData.reduce((a, b) => a.roas7 > b.roas7 ? a : b),
      worstCampaign: campaignTableData.reduce((a, b) => a.roas7 < b.roas7 ? a : b),
    };

    try {
      // Supabase integration not available - using fallback
      // const response = await fetch(CHAT_URL, {
      //   method: 'POST',
      //   headers: {
      //     'Content-Type': 'application/json',
      //     'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
      //   },
      //   body: JSON.stringify({
      //     type: 'insights',
      //     performanceData
      //   }),
      // });

      // if (!response.ok) {
      //   throw new Error('Failed to get insights');
      // }

      // const data = await response.json();
      // if (data.insights) {
      //   setInsights(data.insights);
      // }

      // Fallback to static insights
      setInsights([
        {
          type: 'positive',
          title: 'Strong ROAS 7 Performance',
          description: 'Your D7 ROAS increased by 9.7% compared to last period, indicating improved user monetization.',
          action: 'Consider scaling high-performing campaigns'
        },
        {
          type: 'negative',
          title: 'Rising CPD in Germany',
          description: 'Cost per device in DE market increased by 12% while ROAS remained flat.',
          action: 'Review DE targeting and creative strategy'
        },
        {
          type: 'warning',
          title: 'Brand Awareness Campaign Paused',
          description: 'This campaign had the lowest ROAS but contributed to overall brand visibility.',
          action: 'Evaluate long-term impact before permanent pause'
        },
        {
          type: 'suggestion',
          title: 'Optimize TikTok Spend',
          description: 'TikTok shows the lowest CPD ($1.95) with decent ROAS. Potential for efficient scaling.',
          action: 'Increase TikTok budget by 20-30%'
        }
      ]);
    } catch (error) {
      console.error('Error generating insights:', error);
      // Fallback to static insights
      setInsights([
        {
          type: 'positive',
          title: 'Strong ROAS 7 Performance',
          description: 'Your D7 ROAS increased by 9.7% compared to last period, indicating improved user monetization.',
          action: 'Consider scaling high-performing campaigns'
        },
        {
          type: 'negative',
          title: 'Rising CPD in Germany',
          description: 'Cost per device in DE market increased by 12% while ROAS remained flat.',
          action: 'Review DE targeting and creative strategy'
        },
        {
          type: 'warning',
          title: 'Brand Awareness Campaign Paused',
          description: 'This campaign had the lowest ROAS but contributed to overall brand visibility.',
          action: 'Evaluate long-term impact before permanent pause'
        },
        {
          type: 'suggestion',
          title: 'Optimize TikTok Spend',
          description: 'TikTok shows the lowest CPD ($1.95) with decent ROAS. Potential for efficient scaling.',
          action: 'Increase TikTok budget by 20-30%'
        }
      ]);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSendMessage = async () => {
    if (!inputValue.trim() || isLoading) return;

    const userMessage: Message = { role: 'user', content: inputValue };
    setMessages(prev => [...prev, userMessage]);
    setInputValue('');
    setIsLoading(true);

    // Prepare context for AI
    const context = {
      kpis: kpiMetrics,
      campaigns: campaignTableData,
      currentInsights: insights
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

  const getInsightIcon = (type: Insight['type']) => {
    switch (type) {
      case 'positive': return <TrendingUpIcon className="w-4 h-4 text-[hsl(var(--positive))]" />;
      case 'negative': return <TrendingDownIcon className="w-4 h-4 text-[hsl(var(--negative))]" />;
      case 'warning': return <AlertTriangleIcon className="w-4 h-4 text-[hsl(var(--spending))]" />;
      case 'suggestion': return <LightbulbIcon className="w-4 h-4 text-[hsl(var(--primary))]" />;
    }
  };

  const getInsightBadge = (type: Insight['type']) => {
    const variants: Record<Insight['type'], string> = {
      positive: 'bg-[hsl(var(--positive))]/10 text-[hsl(var(--positive))] border-[hsl(var(--positive))]/20',
      negative: 'bg-[hsl(var(--negative))]/10 text-[hsl(var(--negative))] border-[hsl(var(--negative))]/20',
      warning: 'bg-[hsl(var(--spending))]/10 text-[hsl(var(--spending))] border-[hsl(var(--spending))]/20',
      suggestion: 'bg-[hsl(var(--primary))]/10 text-[hsl(var(--primary))] border-[hsl(var(--primary))]/20',
    };
    return variants[type];
  };

  return (
    <div className="glass-card rounded-lg p-5 animate-slide-up" style={{ animationDelay: '350ms' }}>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-gradient-to-br from-[hsl(var(--primary))]/20 to-[hsl(var(--accent))]/20">
            <BrainIcon className="w-5 h-5 text-[hsl(var(--primary))]" />
          </div>
          <div>
            <h3 className="font-semibold text-foreground/90 flex items-center gap-2">
              AI Performance Analysis
              <SparklesIcon className="w-4 h-4 text-[hsl(var(--accent))]" />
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
        {isAnalyzing ? (
          <div className="col-span-2 flex items-center justify-center py-8">
            <Loader2Icon className="w-6 h-6 animate-spin text-[hsl(var(--primary))]" />
            <span className="ml-2 text-sm text-muted-foreground">Analyzing performance data...</span>
          </div>
        ) : (
          insights.map((insight, idx) => (
            <div
              key={idx}
              className="p-3 rounded-lg bg-secondary/30 border border-border/50 hover:border-border transition-colors"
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
                    <Button variant="link" size="sm" className="h-auto p-0 mt-1 text-xs text-[hsl(var(--primary))]">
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
        <div className="border-t border-border/50 pt-4">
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
                          ? 'bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))]'
                          : 'bg-secondary/50 text-foreground/90'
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
  );
};

export default AIAnalysisSection;
