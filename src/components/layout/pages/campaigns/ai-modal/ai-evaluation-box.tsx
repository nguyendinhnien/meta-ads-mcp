
import React, { useState, useEffect } from 'react';
import { Skeleton } from './skeleton';
import { ExpandIcon, Loader2Icon, Maximize2Icon, Minimize2Icon, SparklesIcon } from 'lucide-react';
import { useApiCampaign } from '@/lib/hooks/use-api-campaign';
import Particles from '@/components/reactBits/Particles';
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface AIEvaluationBoxProps {
  id: string;
  days: number;
  isExpanded: boolean;
  setIsExpanded: (value: boolean) => void;
}

const loadingMessages = [
  'Analyzing campaign metrics...',
  'Evaluating cost per install (CPI)...',
  'Comparing reach and impressions...',
  'Generating performance insights...',
  'Finalizing recommendations...',
];

export const AIEvaluationBox: React.FC<AIEvaluationBoxProps> = ({ id, days, isExpanded, setIsExpanded }) => {
  const [evaluation, setEvaluation] = useState<string>('');
  const [loadingMessageIndex, setLoadingMessageIndex] = useState(0);
  const [elapsedTime, setElapsedTime] = useState(0);

  const {
    isLoading,
    getCampaignAiAnalysis,
  } = useApiCampaign();

  useEffect(() => {
    const fetchAnalysis = async () => {
      const campaignData = await getCampaignAiAnalysis({
        id, fields: { days }
      });
      const evaluation = campaignData?.evaluation ?? null;
      if (evaluation) {
        setEvaluation(evaluation);
      }
    };
    fetchAnalysis();
  }, [id, days]);

  useEffect(() => {
    let messageInterval: number;
    let timerInterval: number;

    if (isLoading) {
      // Rotate messages every 3 seconds
      messageInterval = window.setInterval(() => {
        setLoadingMessageIndex(prevIndex => (prevIndex + 1) % loadingMessages.length);
      }, 20000);

      // Update elapsed time every second
      timerInterval = window.setInterval(() => {
        setElapsedTime(prevTime => prevTime + 1);
      }, 1000);
    }

    return () => {
      clearInterval(messageInterval);
      clearInterval(timerInterval);
    };
  }, [isLoading]);


  return (
    <div className="bg-indigo-50 p-4 rounded-lg border border-indigo-200 h-full flex flex-col relative overflow-hidden">
      {/* <div className="absolute top-0 left-0 w-full h-[450px] opacity-10 pointer-events-none overflow-hidden rounded-lg">
        <Particles
          particleColors={['#000', '#000']}
          particleCount={200}
          particleSpread={5}
          speed={0.1}
          particleBaseSize={100}
          moveParticlesOnHover={true}
          alphaParticles={false}
          disableRotation={false}
        />
      </div> */}
      <h4 className="text-md font-semibold text-gray-800 mb-3 w-full flex items-center justify-between gap-2">
        <div className='flex items-center gap-2'>
          <SparklesIcon className="w-5 h-5 text-purple-500" />
          <span>AI Performance Evaluation</span>
        </div>
        <Button variant="ghost" size="icon" onClick={() => setIsExpanded(!isExpanded)}>
          {isExpanded ? <Minimize2Icon className="w-3 h-3" /> : <Maximize2Icon className="w-3 h-3 rotate-180" />}
        </Button>
      </h4>
      <div className={cn("flex-grow min-h-[100px] max-h-[150px] overflow-auto", isExpanded && "max-h-[350px]")}>
        {isLoading ? (
          <div className="space-y-2 pt-1">
            {/* <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-3/4" /> */}
            <div className="text-center pt-4 flex flex-col items-center">
              <p className="text-sm text-gray-600 animate-pulse"><span className='flex items-center gap-2'><Loader2Icon role="status" className="h-5 w-5 spinner" /> {loadingMessages[loadingMessageIndex]}</span></p>
              <p className="text-xs text-gray-400 mt-2">Reasoning for {elapsedTime}s</p>
            </div>
          </div>
        ) : (
          <ScrollArea className="h-full w-full"><p className="text-gray-700 text-sm leading-relaxed whitespace-pre-wrap">{evaluation}</p></ScrollArea>
          // <p className="text-gray-700 text-sm leading-relaxed whitespace-pre-wrap">{evaluation}</p>
        )}
      </div>
    </div>
  );
};