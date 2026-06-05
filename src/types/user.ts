export interface User {
  id: string
  name: string
  email: string
  createdAt: string
  role?: 'admin' | 'user'
  avatarUrl?: string
  plan?: 'free' | 'builder' | 'studio'
}
