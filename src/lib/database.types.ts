// Tipos gerados à mão no formato do supabase-js. Use `type`, não `interface`:
// interfaces não têm index signature implícita e fazem o cliente resolver
// as linhas das tabelas/RPCs como `never` (typecheck quebra).
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type IntentionDb = 'relacionamento-serio' | 'conhecer-com-calma' | 'amizade-primeiro';
export type SwipeActionDb = 'like' | 'pass' | 'super';
export type MatchStatusDb = 'active' | 'blocked' | 'closed';
export type PlanDb = 'free' | 'daily' | 'monthly' | 'annual';
export type SubscriptionStatusDb = 'active' | 'inactive' | 'expired' | 'cancelled';
export type ReportStatusDb = 'open' | 'reviewing' | 'resolved' | 'rejected';

export type ProfileRow = {
  id: string;
  display_name: string;
  birth_date: string;
  bio: string;
  occupation: string;
  intention: IntentionDb;
  interests: string[];
  values: string[];
  prompts: string[];
  photo_url: string | null;
  photo_urls: string[];
  city: string;
  state: string;
  country: string;
  latitude_approx: number | null;
  longitude_approx: number | null;
  is_adult_verified: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type PreferencesRow = {
  user_id: string;
  min_age: number;
  max_age: number;
  max_distance_km: number;
  intention: IntentionDb | 'todas';
  interest: string;
  discovery_city: string;
  discovery_state: string;
  discovery_country: string;
  updated_at: string;
};

export type SwipeRow = {
  id: string;
  from_user_id: string;
  to_user_id: string;
  action: SwipeActionDb;
  created_at: string;
};

export type MatchRow = {
  id: string;
  user_a_id: string;
  user_b_id: string;
  status: MatchStatusDb;
  created_at: string;
};

export type MessageRow = {
  id: string;
  match_id: string;
  sender_id: string;
  body: string;
  created_at: string;
  read_at: string | null;
};

export type SubscriptionRow = {
  user_id: string;
  plan: PlanDb;
  status: SubscriptionStatusDb;
  store: string | null;
  store_transaction_id: string | null;
  current_period_end: string | null;
  updated_at: string;
};

export type BlockRow = {
  blocker_id: string;
  blocked_id: string;
  created_at: string;
};

export type ReportRow = {
  id: string;
  reporter_id: string;
  reported_user_id: string;
  reason: string;
  details: string;
  status: ReportStatusDb;
  created_at: string;
};

export type DiscoveryProfileRow = {
  id: string;
  display_name: string;
  age: number;
  bio: string;
  occupation: string;
  intention: IntentionDb;
  interests: string[];
  values: string[];
  prompts: string[];
  city: string;
  state: string;
  country: string;
  distance_km: number | null;
  is_adult_verified: boolean;
  photo_url?: string | null;
  photo_urls?: string[] | null;
};

export type RecordSwipeRow = {
  matched: boolean;
  match_id: string | null;
  remaining_likes: number | null;
  already_recorded: boolean;
};

export type MatchListRow = {
  match_id: string;
  status: MatchStatusDb;
  created_at: string;
  unread_count: number;
  other_user_id: string;
  display_name: string;
  age: number;
  bio: string;
  occupation: string;
  intention: IntentionDb;
  interests: string[];
  values: string[];
  prompts: string[];
  city: string;
  state: string;
  country: string;
  is_adult_verified: boolean;
  photo_url?: string | null;
  photo_urls?: string[] | null;
};

type Table<Row, Insert, Update> = {
  Row: Row;
  Insert: Insert;
  Update: Update;
  Relationships: [];
};

export type Database = {
  public: {
    Tables: {
      profiles: Table<
        ProfileRow,
        Omit<ProfileRow, 'created_at' | 'updated_at' | 'is_adult_verified' | 'is_active'> &
          Partial<Pick<ProfileRow, 'is_active'>>,
        Partial<Omit<ProfileRow, 'id' | 'created_at' | 'updated_at' | 'is_adult_verified'>>
      >;
      preferences: Table<
        PreferencesRow,
        Omit<PreferencesRow, 'updated_at'>,
        Partial<Omit<PreferencesRow, 'user_id' | 'updated_at'>>
      >;
      swipes: Table<SwipeRow, Omit<SwipeRow, 'id' | 'created_at'>, Partial<SwipeRow>>;
      matches: Table<MatchRow, Omit<MatchRow, 'id' | 'created_at'>, Partial<MatchRow>>;
      messages: Table<
        MessageRow,
        Pick<MessageRow, 'match_id' | 'sender_id' | 'body'>,
        Partial<Pick<MessageRow, 'read_at'>>
      >;
      subscriptions: Table<SubscriptionRow, SubscriptionRow, Partial<SubscriptionRow>>;
      blocks: Table<BlockRow, Omit<BlockRow, 'created_at'>, Partial<BlockRow>>;
      reports: Table<
        ReportRow,
        Pick<ReportRow, 'reporter_id' | 'reported_user_id' | 'reason' | 'details'>,
        Partial<ReportRow>
      >;
    };
    Views: Record<string, never>;
    Functions: {
      get_discovery_profiles: {
        Args: {
          p_min_age?: number;
          p_max_age?: number;
          p_max_distance_km?: number;
          p_intention?: string;
          p_interest?: string;
          p_city?: string | null;
          p_state?: string | null;
          p_country?: string | null;
          p_limit?: number;
        };
        Returns: DiscoveryProfileRow[];
      };
      record_swipe: {
        Args: { p_to_user_id: string; p_action: SwipeActionDb };
        Returns: RecordSwipeRow[];
      };
      get_my_matches: {
        Args: Record<string, never>;
        Returns: MatchListRow[];
      };
      get_who_liked_me: { Args: Record<string, never>; Returns: DiscoveryProfileRow[] };
      mark_messages_read: {
        Args: { p_match_id: string };
        Returns: number;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
