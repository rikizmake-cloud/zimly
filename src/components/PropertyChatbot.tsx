'use client'

import { useState, useRef, useEffect } from 'react'
import type { Property } from '@/types/database'
import { X, Send, Bot } from 'lucide-react'

type Message = { role: 'user' | 'assistant'; content: string }

export default function PropertyChatbot({ property, onClose }: { property: Property; onClose: () => void }) {
  const [messages, setMessages] = useState<Message[]>([
    { role: 'assistant', content: `שלום! אני הבוט של "${property.title}". אשמח לענות על שאלות לגבי הדירה. מה תרצו לדעת?` }
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages])

  async function send() {
    if (!input.trim() || loading) return
    const userMsg = input.trim()
    setInput('')
    setMessages(m => [...m, { role: 'user', content: userMsg }])
    setLoading(true)

    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: userMsg, propertyId: property.id }),
    })
    const data = await res.json()
    setLoading(false)
    setMessages(m => [...m, { role: 'assistant', content: data.reply ?? 'מצטער, לא הצלחתי לענות כרגע.' }])
  }

  return (
    <div className="fixed bottom-4 left-4 z-50 w-80 bg-white rounded-2xl shadow-2xl border border-gray-200 flex flex-col" style={{ height: '420px' }}>
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 bg-green-600 rounded-t-2xl text-white">
        <div className="flex items-center gap-2">
          <Bot size={18} />
          <span className="font-medium text-sm">שאל את הבוט</span>
        </div>
        <button onClick={onClose}><X size={18} /></button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3" dir="rtl">
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === 'user' ? 'justify-start' : 'justify-end'}`}>
            <div className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm leading-relaxed ${
              m.role === 'user'
                ? 'bg-gray-100 text-gray-800'
                : 'bg-green-600 text-white'
            }`}>
              {m.content}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-end">
            <div className="bg-green-100 rounded-2xl px-3 py-2 text-sm text-green-700">כותב...</div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="border-t border-gray-100 p-3 flex gap-2" dir="rtl">
        <input
          type="text"
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && send()}
          placeholder="שאל שאלה..."
          className="flex-1 border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
        />
        <button
          onClick={send}
          disabled={loading || !input.trim()}
          className="bg-green-600 hover:bg-green-700 disabled:bg-gray-200 text-white rounded-xl p-2 transition-colors"
        >
          <Send size={16} />
        </button>
      </div>
    </div>
  )
}
