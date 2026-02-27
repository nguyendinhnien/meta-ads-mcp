'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import { BotIcon, SendIcon, SquareIcon, SparklesIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { useSearchParams } from "next/navigation";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible'
import { cn } from '@/lib/utils'
import { streamAgentChat, type AgentAction } from '@/lib/api-agent'
import { MarkdownRenderer } from '@/components/custom/markdown-renderer'

interface Message {
  id: string
  role: 'user' | 'agent'
  content: string
  timestamp: Date
  actions?: AgentAction[]
}

const EXAMPLE_MESSAGES: Message[] = [
  {
    id: '1',
    role: 'agent',
    content: 'Xin chào! 👋 Tôi là AI Agent của The Creator. Tôi có thể hỗ trợ bạn quản lý chiến dịch quảng cáo, phân tích hiệu suất, và tối ưu ngân sách. Bạn cần giúp gì hôm nay?',
    timestamp: new Date('2026-02-11T09:00:00'),
  },
  /* {
    id: '2',
    role: 'user',
    content: 'Cho tôi xem tổng quan chiến dịch đang chạy hôm nay',
    timestamp: new Date('2026-02-11T09:00:15'),
  },
  {
    id: '3',
    role: 'agent',
    content: '📊 Tổng quan chiến dịch hôm nay:\n\n• Đang chạy: 12 chiến dịch\n• Tổng chi tiêu: 15,420,000 VNĐ\n• Impressions: 1,234,567\n• Clicks: 45,678\n• CTR trung bình: 3.7%\n• CPC trung bình: 338 VNĐ\n\n⚠️ Có 2 chiến dịch đang vượt ngân sách dự kiến. Bạn muốn tôi phân tích chi tiết không?',
    timestamp: new Date('2026-02-11T09:00:18'),
  },
  {
    id: '4',
    role: 'user',
    content: 'Phân tích 2 chiến dịch vượt ngân sách giúp tôi',
    timestamp: new Date('2026-02-11T09:00:30'),
  },
  {
    id: '5',
    role: 'agent',
    content: '🔍 Chi tiết 2 chiến dịch vượt ngân sách:\n\n1️⃣ "Summer Sale 2026"\n   • Ngân sách: 5,000,000 VNĐ/ngày\n   • Đã chi: 5,890,000 VNĐ (+17.8%)\n   • ROAS: 4.2x → Hiệu quả tốt\n   💡 Đề xuất: Tăng ngân sách lên 7,000,000 vì ROAS cao\n\n2️⃣ "Brand Awareness Q1"\n   • Ngân sách: 3,000,000 VNĐ/ngày\n   • Đã chi: 3,450,000 VNĐ (+15%)\n   • ROAS: 1.1x → Cần tối ưu\n   ⚠️ Đề xuất: Dừng ad set có CPA > 50,000 VNĐ\n\nBạn muốn tôi tự động áp dụng đề xuất nào?',
    timestamp: new Date('2026-02-11T09:00:35'),
  },
  {
    id: '6',
    role: 'user',
    content: 'Tăng ngân sách Summer Sale và tối ưu Brand Awareness theo đề xuất',
    timestamp: new Date('2026-02-11T09:01:00'),
  },
  {
    id: '7',
    role: 'agent',
    content: '✅ Đã thực hiện:\n\n1. "Summer Sale 2026" → Ngân sách đã tăng lên 7,000,000 VNĐ/ngày\n2. "Brand Awareness Q1" → Đã tạm dừng 3 ad sets có CPA > 50,000 VNĐ\n\n📈 Dự kiến tiết kiệm ~800,000 VNĐ/ngày cho Brand Awareness và tăng revenue ~2,000,000 VNĐ/ngày cho Summer Sale.\n\nTôi sẽ theo dõi và báo cáo lại sau 2 giờ nữa nhé! 🚀',
    timestamp: new Date('2026-02-11T09:01:05'),
  }, */
]

function formatTime(date: Date) {
  return date.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
}

function parseThinking(content: string): { thinking: string | null; rest: string } {
  const match = content.match(/<thingking>([\s\S]*?)<\/thingking>([\s\S]*)/)

  if (!match) return { thinking: null, rest: content }
  return { thinking: match[1].trim(), rest: match[2].trim() }
}

function ThinkingIndicator({ text }: { text: string }) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
        <SparklesIcon className="h-3.5 w-3.5 animate-pulse text-primary" />
        <span>Thinking...</span>
        <span className="flex items-center gap-0.5">
          <span className="h-1 w-1 rounded-full bg-muted-foreground/50 animate-bounce [animation-delay:0ms]" />
          <span className="h-1 w-1 rounded-full bg-muted-foreground/50 animate-bounce [animation-delay:150ms]" />
          <span className="h-1 w-1 rounded-full bg-muted-foreground/50 animate-bounce [animation-delay:300ms]" />
        </span>
      </div>
      <blockquote className="border-l-2 border-muted-foreground/30 pl-2.5 text-[11px] text-muted-foreground/70 italic">
        {text}
      </blockquote>
    </div>
  )
}

function CollapsedThinking({ text }: { text: string }) {
  const [open, setOpen] = useState(false)
  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <CollapsibleTrigger className="flex items-center gap-1.5 text-[11px] text-muted-foreground/60 hover:text-muted-foreground transition-colors mb-1.5 cursor-pointer">
        <SparklesIcon className="h-3 w-3" />
        <span>{open ? 'Thinking' : 'Thinking'}</span>
        <span className="text-[10px]">{open ? '▲' : '▼'}</span>
      </CollapsibleTrigger>
      <CollapsibleContent>
        <blockquote className="border-l-2 border-muted-foreground/20 pl-2.5 text-[11px] text-muted-foreground/60 italic mb-2">
          {text}
        </blockquote>
      </CollapsibleContent>
    </Collapsible>
  )
}

function MessageBubble({ message, onAction, onSendMessage }: { message: Message; onAction?: (action: AgentAction) => void; onSendMessage?: (msg: string) => void }) {
  const isAgent = message.role === 'agent'

  return (
    <div className={cn('flex gap-2.5 mb-4', isAgent ? 'justify-start' : 'justify-end')}>
      {/* {isAgent && (
        <Avatar className="h-8 w-8 shrink-0 border-2 border-primary/20">
          <AvatarFallback className="bg-primary/10 text-primary text-xs">
            <BotIcon className="h-4 w-4" />
          </AvatarFallback>
        </Avatar>
      )} */}
      <div className={cn('max-w-[80%] space-y-1')}>
        <div
          className={cn(
            'rounded-2xl px-4 py-2.5 text-sm leading-relaxed',
            isAgent
              ? 'bg-muted text-foreground rounded-tl-sm'
              : 'bg-primary text-primary-foreground rounded-tr-sm whitespace-pre-line'
          )}
        >
          {(() => {
            if (!message.content) {
              return (
                <span className="flex items-center gap-1">
                  <span className="h-1.5 w-1.5 text-gray-400 rounded-full bg-current animate-bounce [animation-delay:0ms]" />
                  <span className="h-1.5 w-1.5 text-gray-400 rounded-full bg-current animate-bounce [animation-delay:150ms]" />
                  <span className="h-1.5 w-1.5 text-gray-400 rounded-full bg-current animate-bounce [animation-delay:300ms]" />
                </span>
              )
            }

            const { thinking, rest } = parseThinking(message.content)

            if (!thinking) {
              return isAgent
                ? <MarkdownRenderer content={message.content} onInsightClick={(id) => onSendMessage?.(`Insight campaign #${id}`)} onAdsetAction={() => { }} />
                : message.content
            }

            if (!rest) return <ThinkingIndicator text={thinking} />

            return (
              <>
                <CollapsedThinking text={thinking} />
                {isAgent ? <MarkdownRenderer content={rest} onInsightClick={(id) => onSendMessage?.(`Insight campaign #${id}`)} onAdsetAction={() => { }} /> : rest}

                {/* {isAgent && <small>{rest}</small>} */}
              </>
            )
          })()}
        </div>
        {message.actions && message.actions.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-1">
            {message.actions.map(action => (
              <Button
                key={action.id}
                size="sm"
                variant="outline"
                className="rounded-full text-xs h-8 px-4"
                onClick={() => onAction?.(action)}
              >
                {action.label}
              </Button>
            ))}
          </div>
        )}
        <p className={cn('text-[10px] text-muted-foreground px-1', !isAgent && 'text-right')}>
          {formatTime(message.timestamp)}
        </p>
      </div>
      {!isAgent && (
        <Avatar className="h-8 w-8 shrink-0 border-2 border-primary/20">
          <AvatarFallback className="bg-primary text-primary-foreground text-xs font-semibold">
            U
          </AvatarFallback>
        </Avatar>
      )}
    </div>
  )
}

export default function AgentBox() {
  const [isOpen, setIsOpen] = useState(false)
  const [messages, setMessages] = useState<Message[]>(EXAMPLE_MESSAGES)
  const [inputValue, setInputValue] = useState('')
  const [isTyping, setIsTyping] = useState(false)
  const [chatId, setChatId] = useState<string | undefined>()
  const scrollRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const params = useSearchParams();

  const workspaceCode = params.get("workspaceCode") ?? "";
  const adAccountId = params.get("adAccountId") ?? "";

  const scrollToBottom = useCallback(() => {
    if (scrollRef.current) {
      const scrollContainer = scrollRef.current.querySelector('[data-radix-scroll-area-viewport]')
      if (scrollContainer) {
        scrollContainer.scrollTop = scrollContainer.scrollHeight
      }
    }
  }, [])

  useEffect(() => {
    if (isOpen) {
      setTimeout(scrollToBottom, 100)
      setTimeout(() => inputRef.current?.focus(), 200)
    }
  }, [isOpen, scrollToBottom])

  useEffect(() => {
    scrollToBottom()
  }, [messages, scrollToBottom])

  const abortRef = useRef<AbortController | null>(null)

  const handleSend = useCallback(async (overrideMessage?: string) => {
    const trimmed = (overrideMessage ?? inputValue).trim()
    if (!trimmed || isTyping) return

    const userMsg: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: trimmed,
      timestamp: new Date(),
    }

    setMessages(prev => [...prev, userMsg])
    setInputValue('')
    setIsTyping(true)

    const agentMsgId = (Date.now() + 1).toString()
    setMessages(prev => [
      ...prev,
      { id: agentMsgId, role: 'agent', content: '', timestamp: new Date() },
    ])

    try {
      abortRef.current?.abort()
      const controller = new AbortController()
      abortRef.current = controller

      const responseId = await streamAgentChat(
        workspaceCode,
        adAccountId,
        trimmed,
        (content) => {
          setMessages(prev =>
            prev.map(msg =>
              msg.id === agentMsgId
                ? { ...msg, content: msg.content + content }
                : msg
            )
          )
        },
        controller.signal,
        (actions) => {
          setMessages(prev =>
            prev.map(msg =>
              msg.id === agentMsgId
                ? { ...msg, actions }
                : msg
            )
          )
        },
        chatId
      )
      if (responseId) {
        setChatId(responseId)
      }
    } catch (err: any) {
      if (err?.name === 'AbortError') return
      setMessages(prev =>
        prev.map(msg =>
          msg.id === agentMsgId && !msg.content
            ? { ...msg, content: '⚠️ Không thể kết nối đến Agent. Vui lòng thử lại sau.' }
            : msg
        )
      )
    } finally {
      setIsTyping(false)
      abortRef.current = null
    }
  }, [inputValue, isTyping])

  const handleStop = useCallback(() => {
    abortRef.current?.abort()
    abortRef.current = null
    setIsTyping(false)
  }, [])

  const handleAction = useCallback((action: AgentAction) => {
    handleSend(action.data)
  }, [handleSend])

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault()
        handleSend()
      }
    },
    [handleSend]
  )

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button
          size="icon"
          className="fixed bottom-6 right-6 z-50 h-14 w-14 rounded-full shadow-lg shadow-primary/25 hover:shadow-xl hover:shadow-primary/30 hover:scale-110 transition-all duration-300 group"
          aria-label="Open AI Agent"
        >
          <BotIcon className="h-6 w-6 group-hover:hidden transition-all" />
          <SparklesIcon className="h-6 w-6 hidden group-hover:block animate-pulse transition-all" />
        </Button>
      </DialogTrigger>

      <DialogContent className="sm:max-w-[720px] p-0 gap-0 overflow-hidden h-[700px] max-h-[90vh] flex flex-col rounded-2xl">
        {/* Header */}
        <DialogHeader className="px-5 py-4 border-b bg-primary/5 shrink-0">
          <div className="flex items-center gap-3">
            <div className="relative">
              <Avatar className="h-10 w-10 border-2 border-primary/20">
                <AvatarFallback className="bg-primary text-primary-foreground">
                  <BotIcon className="h-5 w-5" />
                </AvatarFallback>
              </Avatar>
              <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-green-500 border-2 border-background" />
            </div>
            <div>
              <DialogTitle className="text-base font-semibold">
                The Creator Agent
              </DialogTitle>
              <p className="text-xs text-muted-foreground flex items-center gap-1">
                <span className="h-1.5 w-1.5 rounded-full bg-green-500 inline-block" />
                Online • Sẵn sàng hỗ trợ
              </p>
            </div>
          </div>
        </DialogHeader>

        {/* Messages */}
        <div className="flex-1 min-h-0 overflow-hidden">
          <ScrollArea ref={scrollRef} className="h-full px-4 py-4">
            {messages.map(msg => (
              <MessageBubble key={msg.id} message={msg} onAction={handleAction} onSendMessage={handleSend} />
            ))}
            <ScrollBar orientation="horizontal" />
          </ScrollArea>
        </div>

        {/* Input */}
        <div className="px-4 py-3 border-t bg-background shrink-0">
          <div className="flex items-center gap-2">
            <Input
              ref={inputRef}
              value={inputValue}
              onChange={e => setInputValue(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Nhập tin nhắn..."
              className="flex-1 rounded-full border-muted-foreground/20 focus-visible:ring-primary/30 h-10"
            />
            {isTyping ? (
              <div className="relative shrink-0 h-10 w-10">
                <div className="absolute inset-0 rounded-full animate-rainbow-border p-[2.5px] animate-spin [animation-duration:2s]">
                  <div className="h-full w-full rounded-full bg-background" />
                </div>
                <Button
                  size="icon"
                  variant="destructive"
                  onClick={handleStop}
                  className="absolute inset-[3px] h-auto w-auto rounded-full"
                  aria-label="Stop generating"
                >
                  <SquareIcon className="h-4 w-4" />
                </Button>
              </div>
            ) : (
              <Button
                size="icon"
                onClick={() => handleSend()}
                disabled={!inputValue.trim()}
                className="h-10 w-10 rounded-full shrink-0"
              >
                <SendIcon className="h-4 w-4" />
              </Button>
            )}
          </div>
          <p className="text-[10px] text-muted-foreground text-center mt-2">
            Powered by ZPS AI Team
          </p>
        </div>
      </DialogContent>
    </Dialog>
  )
}
