import { useState } from 'react'
import { Textarea } from '../ui/Textarea'
import { Button } from '../ui/Button'
import { DEFAULT_IDEA } from '../../constants/defaultIdea'

interface IdeaInputProps {
  onSubmit: (idea: string) => void
  isLoading?: boolean
  error?: string | null
  buttonText?: string
  placeholder?: string
  useDefaultIfEmpty?: boolean
}

export function IdeaInput({
  onSubmit,
  isLoading = false,
  error,
  buttonText = 'Generate execution system',
  placeholder = 'What do you want to make exist?',
  useDefaultIfEmpty = true,
}: IdeaInputProps) {
  const [idea, setIdea] = useState('')

  const handleSubmit = () => {
    const value = idea.trim()
    onSubmit(value || (useDefaultIfEmpty ? DEFAULT_IDEA : ''))
  }

  return (
    <div className="w-full max-w-2xl space-y-4">
      <Textarea
        value={idea}
        onChange={(e) => setIdea(e.target.value)}
        placeholder={placeholder}
        rows={4}
        disabled={isLoading}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault()
            if (!isLoading && (idea.trim() || useDefaultIfEmpty)) handleSubmit()
          }
        }}
      />
      {error && (
        <p className="rounded-lg border border-red-500/20 bg-red-500/5 px-4 py-3 text-sm text-red-400">
          {error}
        </p>
      )}
      <div className="flex justify-end">
        <Button onClick={handleSubmit} disabled={isLoading || (!idea.trim() && !useDefaultIfEmpty)} size="lg">
          {isLoading ? (
            <>
              <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
              Generating...
            </>
          ) : (
            buttonText
          )}
        </Button>
      </div>
    </div>
  )
}
