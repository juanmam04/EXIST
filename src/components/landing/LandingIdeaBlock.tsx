import { IdeaConsole } from './IdeaConsole'

interface LandingIdeaBlockProps {
  onSubmit: (idea: string) => void
  isLoading?: boolean
  error?: string | null
}

export function LandingIdeaBlock(props: LandingIdeaBlockProps) {
  return <IdeaConsole {...props} id="landing-idea" />
}
