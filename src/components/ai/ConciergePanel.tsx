import { useRef, useEffect, useState } from 'react'
import { useAIStore } from '@/store/aiStore'
import { cn } from '@/lib/utils'
import { hospitalData } from '@/data/dataEngine'
import { buildConciergeContext } from '@/lib/conciergeContext'
import { X, Send, Bot, User, Trash2, Sparkles } from 'lucide-react'
import Groq from 'groq-sdk'

const groq = new Groq({
  apiKey: import.meta.env.VITE_GROQ_API_KEY ?? '',
  dangerouslyAllowBrowser: true,
})

export function ConciergePanel() {
  const { isOpen, closeConcierge, messages, isStreaming, suggestedQuestions,
    addUserMessage, startAssistantMessage, appendToMessage, finalizeMessage, clearConversation } = useAIStore()
  const [input, setInput] = useState('')
  const bottomRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  useEffect(() => {
    if (isOpen) inputRef.current?.focus()
  }, [isOpen])

  async function handleSend(text?: string) {
    const query = (text ?? input).trim()
    if (!query || isStreaming) return
    setInput('')
    addUserMessage(query)
    const assistantId = startAssistantMessage()

    try {
      const context = buildConciergeContext(hospitalData)
      const stream = await groq.chat.completions.create({
        model: 'llama-3.3-70b-versatile',
        messages: [
          { role: 'system', content: context },
          ...messages.map(m => ({ role: m.role as 'user' | 'assistant', content: m.content })),
          { role: 'user', content: query },
        ],
        stream: true,
        max_tokens: 800,
        temperature: 0.3,
      })

      for await (const chunk of stream) {
        const delta = chunk.choices[0]?.delta?.content ?? ''
        if (delta) appendToMessage(assistantId, delta)
      }
    } catch (err) {
      appendToMessage(assistantId, '⚠️ Unable to reach AI advisor. Please check your GROQ_API_KEY and try again.')
    } finally {
      finalizeMessage(assistantId)
    }
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-y-0 right-0 w-96 flex flex-col bg-surface border-l border-border z-50 animate-slide-in-right shadow-2xl">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border shrink-0">
        <div className="flex items-center gap-2.5">
          <div className={cn('p-1.5 rounded-lg bg-accent/10 border border-accent/20', isStreaming && 'pulse-accent')}>
            <Sparkles className="w-4 h-4 text-accent" />
          </div>
          <div>
            <p className="text-sm font-semibold text-text-primary">AI Advisor</p>
            <p className="text-[10px] text-text-muted">Powered by Groq · llama-3.3-70b</p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          {messages.length > 0 && (
            <button onClick={clearConversation} className="p-1.5 rounded text-text-muted hover:text-text-secondary hover:bg-elevated transition-colors">
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
          <button onClick={closeConcierge} className="p-1.5 rounded text-text-muted hover:text-text-secondary hover:bg-elevated transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 && (
          <div className="space-y-3">
            <div className="flex items-center gap-2 p-3 rounded-xl bg-elevated/60 border border-border">
              <Bot className="w-4 h-4 text-accent shrink-0" />
              <p className="text-xs text-text-secondary">
                Hello. I have full context of <strong className="text-text-primary">Apex Hospitals</strong> today — revenue, beds, claims, ER status, and active alerts. What would you like to know?
              </p>
            </div>
            <p className="text-[10px] text-text-muted uppercase tracking-wider font-medium">Suggested questions</p>
            <div className="space-y-1.5">
              {suggestedQuestions.map(q => (
                <button
                  key={q}
                  onClick={() => handleSend(q)}
                  className="w-full text-left px-3 py-2 rounded-lg text-xs text-text-secondary hover:text-text-primary hover:bg-elevated border border-border hover:border-accent/20 transition-all"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map(msg => (
          <div key={msg.id} className={cn('flex gap-2.5', msg.role === 'user' ? 'flex-row-reverse' : 'flex-row')}>
            <div className={cn('w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-0.5',
              msg.role === 'user' ? 'bg-accent/10 border border-accent/20' : 'bg-elevated border border-border')}>
              {msg.role === 'user'
                ? <User className="w-3 h-3 text-accent" />
                : <Bot className="w-3 h-3 text-text-secondary" />
              }
            </div>
            <div className={cn('max-w-[85%] rounded-xl px-3 py-2.5 text-xs leading-relaxed',
              msg.role === 'user'
                ? 'bg-accent/10 border border-accent/20 text-text-primary'
                : 'bg-elevated border border-border text-text-secondary',
            )}>
              {msg.content || (msg.isStreaming && <span className="inline-block w-2 h-3 bg-accent/60 animate-pulse rounded-sm" />)}
              {msg.role === 'assistant' && !msg.isStreaming && (
                <div className="mt-1.5 pt-1.5 border-t border-border flex items-center gap-1">
                  <span className="text-[9px] text-text-muted px-1 py-0.5 rounded bg-accent/5 border border-accent/10 text-accent">AI</span>
                  <span className="text-[9px] text-text-muted">Generated by Groq</span>
                </div>
              )}
            </div>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="p-3 border-t border-border shrink-0">
        <div className="flex gap-2 items-end">
          <textarea
            ref={inputRef}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask anything about hospital performance..."
            rows={2}
            className="flex-1 bg-elevated border border-border rounded-lg px-3 py-2 text-xs text-text-primary placeholder:text-text-muted resize-none outline-none focus:border-accent/40 transition-colors"
          />
          <button
            onClick={() => handleSend()}
            disabled={!input.trim() || isStreaming}
            className="p-2.5 rounded-lg bg-accent/10 border border-accent/20 text-accent hover:bg-accent/20 disabled:opacity-40 disabled:cursor-not-allowed transition-colors shrink-0"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
        <p className="text-[10px] text-text-muted mt-1.5 text-center">Enter to send · Shift+Enter for new line</p>
      </div>
    </div>
  )
}
