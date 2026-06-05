export type ProfilePlan = 'free' | 'builder' | 'studio'
export type ProfileRole = 'user' | 'admin'

export interface Profile {
  id: string
  email: string | null
  full_name: string | null
  avatar_url: string | null
  plan: ProfilePlan
  role: ProfileRole
  created_at: string
  updated_at: string
}
