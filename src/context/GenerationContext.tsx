import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'

interface GenerationContextValue {
  isGenerating: boolean
  generatingIdea: string | null
  startGenerating: (idea?: string) => void
  stopGenerating: () => void
  /** @deprecated use startGenerating / stopGenerating */
  setIsGenerating: (value: boolean) => void
}

const GenerationContext = createContext<GenerationContextValue | null>(null)

export function GenerationProvider({ children }: { children: ReactNode }) {
  const [isGenerating, setIsGenerating] = useState(false)
  const [generatingIdea, setGeneratingIdea] = useState<string | null>(null)

  const startGenerating = useCallback((idea?: string) => {
    setGeneratingIdea(idea?.trim() || null)
    setIsGenerating(true)
  }, [])

  const stopGenerating = useCallback(() => {
    setIsGenerating(false)
    setGeneratingIdea(null)
  }, [])

  const value = useMemo(
    () => ({
      isGenerating,
      generatingIdea,
      startGenerating,
      stopGenerating,
      setIsGenerating: (value: boolean) => {
        if (value) startGenerating()
        else stopGenerating()
      },
    }),
    [isGenerating, generatingIdea, startGenerating, stopGenerating],
  )

  return <GenerationContext.Provider value={value}>{children}</GenerationContext.Provider>
}

export function useGeneration() {
  const context = useContext(GenerationContext)
  if (!context) throw new Error('useGeneration must be used within GenerationProvider')
  return context
}
