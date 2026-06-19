export interface BuilderPlanParams {
  accentColor?: string
  backgroundColor?: string
  screen?: string
  email?: string
  url?: string
  previewRoute?: string
  pageIds?: string[]
  previewError?: import('../../types/studio').StudioPreviewError | null
}
