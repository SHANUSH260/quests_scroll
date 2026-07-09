export interface Profile {
  id: string; display_name: string; avatar_url?: string;
  level: number; xp: number; streak_days: number;
  last_active: string; total_topics_done: number; created_at: string;
}
export interface StudyPlan {
  id: string; user_id: string; name: string;
  source: string; is_collaborative: boolean; created_at: string;
  plan_sections?: PlanSection[];
}
export interface PlanSection {
  id: string; plan_id: string; title: string; order_index: number;
  plan_topics?: PlanTopic[];
}
export interface PlanTopic {
  id: string; section_id: string; text: string; done: boolean;
  done_by?: string; done_at?: string; order_index: number;
}
export interface Friendship {
  id: string; requester_id: string; recipient_id: string;
  status: 'pending' | 'accepted'; created_at: string;
}
export interface FriendEntry { friendshipId: string; profile: Profile; }
export interface ChatMessage {
  id: string; sender_id: string; recipient_id: string;
  text: string; created_at: string;
}
export interface Achievement {
  id: string; user_id: string; achievement_key: string; unlocked_at: string;
}
export interface Notification {
  id: string; user_id: string; type: string; message: string;
  data: Record<string, unknown>; read: boolean; created_at: string;
}
export interface Dare {
  id: string; challenger_id: string; challenged_id: string;
  plan_id: string; dare_text: string; winner_id?: string;
  status: string; created_at: string;
}
export interface ParsedSection { title: string; topics: string[]; }
export interface AchievementDef {
  key: string; emoji: string; title: string; description: string; xpReward: number;
}
export const ACHIEVEMENT_DEFS: AchievementDef[] = [
  { key: 'first_topic', emoji: '🌟', title: 'First Steps', description: 'Complete your first topic', xpReward: 50 },
  { key: 'first_plan', emoji: '📜', title: 'Quest Begun', description: 'Create your first study plan', xpReward: 100 },
  { key: 'streak_3', emoji: '🔥', title: 'On Fire', description: '3-day streak', xpReward: 150 },
  { key: 'streak_7', emoji: '⚡', title: 'Lightning', description: '7-day streak', xpReward: 300 },
  { key: 'streak_30', emoji: '💎', title: 'Diamond', description: '30-day streak', xpReward: 1000 },
  { key: 'topics_10', emoji: '⭐', title: 'Rising Scholar', description: '10 topics done', xpReward: 200 },
  { key: 'topics_50', emoji: '🏆', title: 'Champion', description: '50 topics done', xpReward: 500 },
  { key: 'topics_100', emoji: '🌠', title: 'Legend', description: '100 topics done', xpReward: 1000 },
  { key: 'first_friend', emoji: '🤝', title: 'Guild Member', description: 'First friend added', xpReward: 100 },
  { key: 'plan_complete', emoji: '🏰', title: 'Quest Master', description: 'Complete a full plan', xpReward: 500 },
  { key: 'level_5', emoji: '🛡️', title: 'Knight', description: 'Reach Level 5', xpReward: 300 },
  { key: 'level_10', emoji: '👑', title: 'Champion', description: 'Reach Level 10', xpReward: 500 },
];
export const LEVEL_TITLES = ['Initiate','Scholar','Warrior','Knight','Champion','Master','Grandmaster','Legend','Mythic','Divine'];
export const FUNNY_DARES = [
  'Drink a full glass of water right now! 💧',
  'Do 10 jumping jacks! 🏃','Stand up and stretch for 30 seconds! 🧘',
  'Do 5 push-ups! 💪','Read one motivational quote aloud! 📖',
  'Take a 2-minute walk! 🚶','Do 10 squats! 🦵',
  'Write 3 things you\'re grateful for! 📝',
  'Take 5 deep breaths! 🌊','Do 20 seconds of victory dancing! 🕺',
];
