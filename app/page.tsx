'use client'

import { useState, useRef, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card } from '@/components/ui/card'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Send, Moon, Sun, Loader2 } from 'lucide-react'

interface Message {
  id: string
  type: 'user' | 'bot'
  content: string
  metadata?: {
    confidence?: number
    sources?: string[]
    conversation_context?: string
  }
}

function SkeletonLoader() {
  return (
    <div className="space-y-2">
      <div className="h-3 bg-gray-700 rounded-full w-3/4 animate-pulse"></div>
      <div className="h-3 bg-gray-700 rounded-full w-full animate-pulse"></div>
      <div className="h-3 bg-gray-700 rounded-full w-4/5 animate-pulse"></div>
    </div>
  )
}

function ErrorNotification({ message, onClose }: { message: string; onClose: () => void }) {
  useEffect(() => {
    const timer = setTimeout(onClose, 5000)
    return () => clearTimeout(timer)
  }, [onClose])

  return (
    <div className="fixed top-4 right-4 bg-red-900 text-red-100 px-4 py-3 rounded-lg shadow-lg border border-red-700 animate-fade-in z-50">
      <p className="text-sm">{message}</p>
    </div>
  )
}

function MessageBubble({ message }: { message: Message }) {
  const isUser = message.type === 'user'

  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'} mb-4 animate-fade-in`}>
      <div
        className={`max-w-xs lg:max-w-md xl:max-w-lg px-4 py-3 rounded-lg ${
          isUser
            ? 'bg-blue-600 text-white rounded-br-none'
            : 'bg-gray-700 text-gray-50 rounded-bl-none'
        }`}
      >
        <p className="text-sm leading-relaxed">{message.content}</p>
        {!isUser && message.metadata && (
          <div className="mt-2 pt-2 border-t border-gray-600 text-xs text-gray-300 space-y-1">
            {message.metadata.confidence !== undefined && (
              <p>Confidence: {(message.metadata.confidence * 100).toFixed(0)}%</p>
            )}
            {message.metadata.sources && message.metadata.sources.length > 0 && (
              <div>
                <p className="font-medium mb-1">Sources:</p>
                <ul className="list-disc list-inside space-y-0.5">
                  {message.metadata.sources.map((source, idx) => (
                    <li key={idx} className="text-gray-400">
                      {source.replace(/[\[\]"]/g, '').trim()}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center h-full text-center">
      <div className="mb-4">
        <div className="w-16 h-16 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center mx-auto mb-4">
          <span className="text-2xl">📄</span>
        </div>
      </div>
      <h2 className="text-xl font-semibold text-gray-100 mb-2">Resume Q&A Bot</h2>
      <p className="text-gray-400 max-w-xs">Ask anything about Patel's resume!</p>
    </div>
  )
}

export default function HomePage() {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [darkMode, setDarkMode] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollIntoView({ behavior: 'smooth' })
    }
  }, [messages])

  async function handleSendMessage(e: React.FormEvent) {
    e.preventDefault()

    if (!input.trim()) return

    const userMessage: Message = {
      id: Date.now().toString(),
      type: 'user',
      content: input,
    }

    setMessages((prev) => [...prev, userMessage])
    setInput('')
    setLoading(true)

    try {
      const conversationHistory = messages.map((msg) => ({
        role: msg.type === 'user' ? 'user' : 'assistant',
        content: msg.content,
      }))

      const response = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: input,
          agent_id: '68fdf013058210757bf6435f',
          conversation_history: conversationHistory,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to get response')
      }

      let botContent = ''
      let metadata: Message['metadata'] = undefined

      if (data.success && data.response) {
        const parsedResponse = data.response

        if (typeof parsedResponse === 'object') {
          botContent = parsedResponse.answer || JSON.stringify(parsedResponse)
          metadata = {
            confidence: parsedResponse.confidence,
            sources: parsedResponse.sources,
            conversation_context: parsedResponse.conversation_context,
          }
        } else {
          botContent = String(parsedResponse)
        }
      } else {
        botContent = data.response || 'Unable to generate response'
      }

      const botMessage: Message = {
        id: (Date.now() + 1).toString(),
        type: 'bot',
        content: botContent,
        metadata,
      }

      setMessages((prev) => [...prev, botMessage])
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An unexpected error occurred'
      setError(errorMessage)
      console.error('Error:', err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className={`min-h-screen transition-colors duration-200 ${
      darkMode ? 'bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900' : 'bg-gradient-to-br from-gray-100 via-white to-gray-50'
    }`}>
      {error && <ErrorNotification message={error} onClose={() => setError(null)} />}

      <div className="flex flex-col h-screen max-w-2xl mx-auto">
        {/* Header */}
        <div className={`border-b backdrop-blur-sm ${
          darkMode ? 'border-gray-700 bg-gray-800/50' : 'border-gray-200 bg-white/50'
        }`}>
          <div className="flex items-center justify-between px-4 py-4">
            <div>
              <h1 className={`text-xl font-semibold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                Resume Q&A Bot
              </h1>
              <p className={`text-xs ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                Powered by AI
              </p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setDarkMode(!darkMode)}
              className={darkMode ? 'text-gray-300 hover:text-white' : 'text-gray-700 hover:text-gray-900'}
              aria-label="Toggle dark mode"
            >
              {darkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </Button>
          </div>
        </div>

        {/* Messages Area */}
        <ScrollArea className="flex-1 px-4 py-6">
          {messages.length === 0 ? (
            <EmptyState />
          ) : (
            <>
              {messages.map((message) => (
                <MessageBubble key={message.id} message={message} />
              ))}
              {loading && (
                <div className="flex justify-start mb-4">
                  <div className={`px-4 py-3 rounded-lg rounded-bl-none ${
                    darkMode ? 'bg-gray-700' : 'bg-gray-200'
                  }`}>
                    <SkeletonLoader />
                  </div>
                </div>
              )}
              <div ref={scrollRef} />
            </>
          )}
        </ScrollArea>

        {/* Input Area */}
        <div className={`border-t backdrop-blur-sm ${
          darkMode ? 'border-gray-700 bg-gray-800/50' : 'border-gray-200 bg-white/50'
        } p-4`}>
          <form onSubmit={handleSendMessage} className="flex gap-2">
            <Input
              ref={inputRef}
              type="text"
              placeholder="Ask about Patel's resume..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={loading}
              className={`flex-1 rounded-lg border ${
                darkMode
                  ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400 focus:border-blue-500'
                  : 'bg-white border-gray-300 text-gray-900 placeholder-gray-500 focus:border-blue-500'
              }`}
              aria-label="Message input"
            />
            <Button
              type="submit"
              disabled={loading || !input.trim()}
              className={`rounded-lg transition-all ${
                darkMode
                  ? 'bg-blue-600 hover:bg-blue-700 text-white disabled:bg-gray-600'
                  : 'bg-blue-500 hover:bg-blue-600 text-white disabled:bg-gray-400'
              }`}
              aria-label="Send message"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
            </Button>
          </form>
          <p className={`text-xs mt-2 ${darkMode ? 'text-gray-500' : 'text-gray-600'}`}>
            Keyboard: Enter to send • Shift+Enter for new line
          </p>
        </div>
      </div>

      <style jsx>{`
        @keyframes fade-in {
          from {
            opacity: 0;
            transform: translateY(8px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        :global(.animate-fade-in) {
          animation: fade-in 0.3s ease-out;
        }
      `}</style>
    </div>
  )
}
