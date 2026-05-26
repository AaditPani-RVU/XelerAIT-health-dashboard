import { create } from 'zustand'
import { immer } from 'zustand/middleware/immer'

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: string
  isStreaming?: boolean
}

interface AIState {
  messages: ChatMessage[]
  isStreaming: boolean
  isOpen: boolean
  suggestedQuestions: string[]

  openConcierge: () => void
  closeConcierge: () => void
  addUserMessage: (content: string) => string
  startAssistantMessage: () => string
  appendToMessage: (id: string, chunk: string) => void
  finalizeMessage: (id: string) => void
  clearConversation: () => void
}

const DEFAULT_SUGGESTIONS = [
  'Why did revenue decline last week?',
  'Which department is most profitable this month?',
  'Which insurance provider causes maximum delays?',
  'What is causing delayed discharges?',
  'Predict ICU occupancy for next 7 days.',
  'Which assets are underutilized right now?',
]

export const useAIStore = create<AIState>()(
  immer((set) => ({
    messages: [],
    isStreaming: false,
    isOpen: false,
    suggestedQuestions: DEFAULT_SUGGESTIONS,

    openConcierge: () => set((state) => { state.isOpen = true }),
    closeConcierge: () => set((state) => { state.isOpen = false }),

    addUserMessage: (content) => {
      const id = `msg-${Date.now()}-user`
      set((state) => {
        state.messages.push({ id, role: 'user', content, timestamp: new Date().toISOString() })
      })
      return id
    },

    startAssistantMessage: () => {
      const id = `msg-${Date.now()}-assistant`
      set((state) => {
        state.isStreaming = true
        state.messages.push({ id, role: 'assistant', content: '', timestamp: new Date().toISOString(), isStreaming: true })
      })
      return id
    },

    appendToMessage: (id, chunk) => set((state) => {
      const msg = state.messages.find(m => m.id === id)
      if (msg) msg.content += chunk
    }),

    finalizeMessage: (id) => set((state) => {
      const msg = state.messages.find(m => m.id === id)
      if (msg) msg.isStreaming = false
      state.isStreaming = false
    }),

    clearConversation: () => set((state) => {
      state.messages = []
      state.suggestedQuestions = DEFAULT_SUGGESTIONS
    }),
  }))
)
