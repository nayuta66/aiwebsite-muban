export interface UserInfo {
  id: number
  created_at: string
  username: string
  avatar_url: string
  email: string
  last_login_time: string
  points: number
  membership_status: string
  membership_level: string
  membership_start_date: string | null
  membership_end_date: string | null
  updated_at: string
  is_membership_active: boolean
  membership_days_left: number
}
