export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          display_name: string
          bio: string | null
          riot_name: string | null
          riot_tag: string | null
          rank: string | null
          rank_tier: string | null
          peak_rank: string | null
          agent_mains: string[] | null
          discord_tag: string | null
          region: string
          avatar_url: string | null
          looking_for_rank_min: string | null
          looking_for_rank_max: string | null
          looking_for: string | null
          is_admin: boolean | null
          languages: string[] | null
          playstyle: string | null
          last_synced_at: string | null
          last_seen: string | null
          photo_urls: string[] | null
          instagram_url: string | null
          reddit_url: string | null
          github_url: string | null
          invite_code: string | null
          invited_by: string | null
          vip_until: string | null
          gender: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          display_name: string
          bio?: string | null
          riot_name?: string | null
          riot_tag?: string | null
          rank?: string | null
          rank_tier?: string | null
          peak_rank?: string | null
          agent_mains?: string[] | null
          discord_tag?: string | null
          region?: string
          avatar_url?: string | null
          looking_for_rank_min?: string | null
          looking_for_rank_max?: string | null
          looking_for?: string | null
          is_admin?: boolean | null
          languages?: string[] | null
          playstyle?: string | null
          last_synced_at?: string | null
          last_seen?: string | null
          photo_urls?: string[] | null
          instagram_url?: string | null
          reddit_url?: string | null
          github_url?: string | null
          gender?: string | null
        }
        Update: Partial<Database['public']['Tables']['profiles']['Insert']> & { updated_at?: string }
        Relationships: []
      }
      valorant_stats: {
        Row: {
          id: string
          user_id: string
          wins: number
          losses: number
          kd_ratio: number
          headshot_rate: number
          avg_score: number
          matches_played: number
          playtime_hours: number
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          wins?: number
          losses?: number
          kd_ratio?: number
          headshot_rate?: number
          avg_score?: number
          matches_played?: number
          playtime_hours?: number
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          wins?: number
          losses?: number
          kd_ratio?: number
          headshot_rate?: number
          avg_score?: number
          matches_played?: number
          playtime_hours?: number
          updated_at?: string
        }
        Relationships: []
      }
      swipes: {
        Row: {
          id: string
          from_user_id: string
          to_user_id: string
          direction: 'left' | 'right'
          created_at: string
        }
        Insert: {
          id?: string
          from_user_id: string
          to_user_id: string
          direction: 'left' | 'right'
        }
        Update: {
          id?: string
          from_user_id?: string
          to_user_id?: string
          direction?: 'left' | 'right'
        }
        Relationships: []
      }
      matches: {
        Row: {
          id: string
          user1_id: string
          user2_id: string
          created_at: string
        }
        Insert: {
          id?: string
          user1_id: string
          user2_id: string
        }
        Update: {
          id?: string
          user1_id?: string
          user2_id?: string
        }
        Relationships: []
      }
      messages: {
        Row: {
          id: string
          match_id: string
          sender_id: string
          content: string
          read: boolean
          created_at: string
        }
        Insert: {
          id?: string
          match_id: string
          sender_id: string
          content: string
          read?: boolean
        }
        Update: {
          id?: string
          match_id?: string
          sender_id?: string
          content?: string
          read?: boolean
        }
        Relationships: []
      }
      global_messages: {
        Row: { id: string; user_id: string; content: string; created_at: string }
        Insert: { user_id: string; content: string }
        Update: Partial<{ user_id: string; content: string }>
        Relationships: []
      }
      groups: {
        Row: { id: string; name: string; description: string | null; owner_id: string; region: string | null; max_members: number; created_at: string }
        Insert: { name?: string; description?: string | null; region?: string | null; max_members?: number }
        Update: Partial<{ name?: string; description?: string | null; region?: string | null; max_members?: number }>
        Relationships: []
      }
      group_members: {
        Row: { group_id: string; user_id: string; role: 'owner' | 'member'; joined_at: string }
        Insert: { group_id: string; user_id: string }
        Update: Partial<{ group_id: string; user_id: string }>
        Relationships: []
      }
      group_messages: {
        Row: { id: string; group_id: string; user_id: string; content: string; created_at: string }
        Insert: { group_id: string; user_id: string; content: string }
        Update: Partial<{ group_id: string; user_id: string; content: string }>
        Relationships: []
      }
      ratings: {
        Row: { rater_id: string; rated_id: string; score: number; tags: string[]; created_at: string }
        Insert: { rater_id: string; rated_id: string; score: number; tags?: string[] }
        Update: Partial<{ rater_id: string; rated_id: string; score: number; tags?: string[]; status: string }>
        Relationships: []
      }
      reports: {
        Row: { id: string; reporter_id: string; reported_id: string; reason: string; details: string | null; context: string | null; status: string; created_at: string }
        Insert: { reporter_id: string; reported_id: string; reason: string; details?: string | null; context?: string | null }
        Update: Partial<{ reporter_id: string; reported_id: string; reason: string; details?: string | null; context?: string | null; status: string }>
        Relationships: []
      }
      lfg_posts: {
        Row: { id: string; user_id: string; title: string; body: string | null; region: string | null; mode: string | null; rank_min: string | null; rank_max: string | null; slots: number; created_at: string; expires_at: string }
        Insert: { user_id: string; title: string; body?: string | null; region?: string | null; mode?: string | null; rank_min?: string | null; rank_max?: string | null; slots?: number }
        Update: Partial<{ user_id: string; title: string; body?: string | null; region?: string | null; mode?: string | null; rank_min?: string | null; rank_max?: string | null; slots?: number; status: string }>
        Relationships: []
      }
      lfg_replies: {
        Row: { id: string; post_id: string; user_id: string; content: string; created_at: string }
        Insert: { post_id: string; user_id: string; content: string }
        Update: Partial<{ post_id: string; user_id: string; content: string; status: string }>
        Relationships: []
      }
    }
    Views: {
      reputation: { Row: { user_id: string; up: number; down: number }; Relationships: [] }
    }
    Functions: {
      create_group: { Args: { p_name: string; p_description: string; p_region: string | null; p_max: number }; Returns: string }
      join_group: { Args: { p_group: string }; Returns: undefined }
      claim_invite: { Args: { p_code: string }; Returns: string }
      vip_start_chat: { Args: { p_target: string }; Returns: string }
      total_swipes: { Args: Record<string, never>; Returns: number }
      vip_undo_swipe: { Args: Record<string, never>; Returns: string | null }
      likes_received: { Args: Record<string, never>; Returns: { user_id: string | null; display_name: string | null; avatar_url: string | null; rank: string | null; rank_tier: string | null; agent_mains: string[] | null; liked_at: string }[] }
    }
  }
}

export type Profile = Database['public']['Tables']['profiles']['Row']
export type ValorantStats = Database['public']['Tables']['valorant_stats']['Row']
export type Match = Database['public']['Tables']['matches']['Row']
export type Message = Database['public']['Tables']['messages']['Row']
export type GlobalMessage = Database['public']['Tables']['global_messages']['Row']
export type Group = Database['public']['Tables']['groups']['Row']
export type GroupMessage = Database['public']['Tables']['group_messages']['Row']
export type LfgPost = Database['public']['Tables']['lfg_posts']['Row']
export type Report = Database['public']['Tables']['reports']['Row']
