import { createClient } from '@supabase/supabase-js';
import type { Profile, StudyPlan, PlanTopic, ParsedSection, FriendEntry, ChatMessage, Achievement, Notification, Dare, Friendship } from '@/types';

export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co',
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder'
);

export async function signInWithEmail(email: string, password: string) {
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
}
export async function signUpWithEmail(email: string, password: string, displayName: string) {
  const { error } = await supabase.auth.signUp({ email, password, options: { data: { display_name: displayName } } });
  if (error) throw error;
}
export async function signInWithGoogle() {
  const { error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: `${window.location.origin}/dashboard` } });
  if (error) throw error;
}
export async function signOut() { await supabase.auth.signOut(); }

export async function getProfile(userId: string): Promise<Profile> {
  const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).single();
  if (error) throw error;
  return data as Profile;
}
export async function updateProfile(userId: string, updates: Partial<Profile>) {
  const { data, error } = await supabase.from('profiles').update(updates).eq('id', userId).select().single();
  if (error) throw error;
  return data as Profile;
}
export async function addXP(userId: string, amount: number, reason: string) {
  const profile = await getProfile(userId);
  let newXP = profile.xp + amount;
  let newLevel = profile.level;
  const xpForLevel = (lvl: number) => lvl * lvl * 100;
  while (newXP >= xpForLevel(newLevel)) newLevel++;
  const { data, error } = await supabase.from('profiles').update({ xp: newXP, level: newLevel }).eq('id', userId).select().single();
  if (error) throw error;
  await supabase.from('xp_log').insert({ user_id: userId, amount, reason });
  return { profile: data as Profile, leveledUp: newLevel > profile.level, newLevel };
}
export async function updateStreak(userId: string) {
  await supabase.rpc('update_streak', { p_user_id: userId });
  return (await getProfile(userId)).streak_days;
}

export async function getStudyPlans(userId: string): Promise<StudyPlan[]> {
  const { data, error } = await supabase.from('study_plans').select('*, plan_sections(*, plan_topics(*))').eq('user_id', userId).order('created_at', { ascending: false });
  if (error) throw error;
  return (data || []) as StudyPlan[];
}
export async function getCollaborativePlans(userId: string): Promise<StudyPlan[]> {
  const { data: rows } = await supabase.from('plan_members').select('plan_id').eq('user_id', userId);
  if (!rows?.length) return [];
  const { data, error } = await supabase.from('study_plans').select('*, plan_sections(*, plan_topics(*))').in('id', rows.map((r: {plan_id: string}) => r.plan_id));
  if (error) throw error;
  return (data || []) as StudyPlan[];
}
export async function getStudyPlan(planId: string): Promise<StudyPlan> {
  const { data, error } = await supabase.from('study_plans').select('*, plan_sections(*, plan_topics(*))').eq('id', planId).single();
  if (error) throw error;
  const plan = data as StudyPlan;
  plan.plan_sections?.sort((a, b) => a.order_index - b.order_index);
  plan.plan_sections?.forEach(s => s.plan_topics?.sort((a, b) => a.order_index - b.order_index));
  return plan;
}
export async function createStudyPlan(userId: string, name: string, sections: ParsedSection[], source: string, isCollaborative = false): Promise<StudyPlan> {
  const { data: plan, error: planErr } = await supabase.from('study_plans').insert({ user_id: userId, name, source, is_collaborative: isCollaborative }).select().single();
  if (planErr) throw planErr;
  for (let si = 0; si < sections.length; si++) {
    const sec = sections[si];
    const { data: section, error: secErr } = await supabase.from('plan_sections').insert({ plan_id: plan.id, title: sec.title, order_index: si }).select().single();
    if (secErr) throw secErr;
    if (sec.topics.length) {
      const { error: topicErr } = await supabase.from('plan_topics').insert(sec.topics.map((t, ti) => ({ section_id: section.id, text: t, order_index: ti, done: false })));
      if (topicErr) throw topicErr;
    }
  }
  return plan as StudyPlan;
}
export async function deleteStudyPlan(planId: string) {
  const { error } = await supabase.from('study_plans').delete().eq('id', planId);
  if (error) throw error;
}
export async function toggleTopic(topicId: string, done: boolean, userId?: string) {
  const { error } = await supabase.from('plan_topics').update({ done, done_by: done ? userId : null, done_at: done ? new Date().toISOString() : null }).eq('id', topicId);
  if (error) throw error;
}
export function calcPlanProgress(plan: StudyPlan): number {
  const all = plan.plan_sections?.flatMap(s => s.plan_topics || []) || [];
  if (!all.length) return 0;
  return Math.round((all.filter(t => t.done).length / all.length) * 100);
}

export async function inviteFriendToPlan(planId: string, friendId: string) {
  const { error } = await supabase.from('plan_members').insert({ plan_id: planId, user_id: friendId });
  if (error && error.code !== '23505') throw error;
}
export async function getPlanMembers(planId: string): Promise<Profile[]> {
  const { data, error } = await supabase.from('plan_members').select('user_id, profiles(*)').eq('plan_id', planId);
  if (error) throw error;
  return ((data || []).map((r: {profiles: unknown}) => r.profiles as Profile)).filter(Boolean) as Profile[];
}
export function subscribeToTopicChanges(planId: string, onUpdate: () => void): () => void {
  const ch = supabase.channel(`plan-${planId}`).on('postgres_changes', { event: '*', schema: 'public', table: 'plan_topics' }, () => onUpdate()).subscribe();
  return () => { supabase.removeChannel(ch); };
}

export async function getUserAchievements(userId: string): Promise<Achievement[]> {
  const { data, error } = await supabase.from('achievements').select('*').eq('user_id', userId);
  if (error) throw error;
  return (data || []) as Achievement[];
}
export async function unlockAchievement(userId: string, key: string): Promise<boolean> {
  const { error } = await supabase.from('achievements').insert({ user_id: userId, achievement_key: key });
  if (error) { if (error.code === '23505') return false; throw error; }
  return true;
}
export async function checkAndAwardAchievements(userId: string, profile: Profile) {
  const existing = await getUserAchievements(userId);
  const keys = new Set(existing.map(a => a.achievement_key));
  const unlocked: string[] = [];
  const check = async (key: string) => { if (keys.has(key)) return false; return unlockAchievement(userId, key); };
  if (profile.total_topics_done >= 1) if (await check('first_topic')) unlocked.push('first_topic');
  if (profile.total_topics_done >= 10) if (await check('topics_10')) unlocked.push('topics_10');
  if (profile.total_topics_done >= 50) if (await check('topics_50')) unlocked.push('topics_50');
  if (profile.total_topics_done >= 100) if (await check('topics_100')) unlocked.push('topics_100');
  if (profile.streak_days >= 3) if (await check('streak_3')) unlocked.push('streak_3');
  if (profile.streak_days >= 7) if (await check('streak_7')) unlocked.push('streak_7');
  if (profile.streak_days >= 30) if (await check('streak_30')) unlocked.push('streak_30');
  if (profile.level >= 5) if (await check('level_5')) unlocked.push('level_5');
  if (profile.level >= 10) if (await check('level_10')) unlocked.push('level_10');
  return unlocked;
}

export async function getNotifications(userId: string): Promise<Notification[]> {
  const { data, error } = await supabase.from('notifications').select('*').eq('user_id', userId).order('created_at', { ascending: false }).limit(30);
  if (error) throw error;
  return (data || []) as Notification[];
}
export async function markAllNotificationsRead(userId: string) {
  await supabase.from('notifications').update({ read: true }).eq('user_id', userId);
}
export async function createNotification(userId: string, type: string, message: string, data: Record<string, unknown> = {}) {
  await supabase.from('notifications').insert({ user_id: userId, type, message, data });
}
export function subscribeToNotifications(userId: string, onInsert: (n: Notification) => void): () => void {
  const ch = supabase.channel(`notifs-${userId}`).on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications', filter: `user_id=eq.${userId}` }, p => onInsert(p.new as Notification)).subscribe();
  return () => { supabase.removeChannel(ch); };
}

export async function searchProfiles(query: string, excludeId: string): Promise<Profile[]> {
  const { data, error } = await supabase.from('profiles').select('*').ilike('display_name', `%${query}%`).neq('id', excludeId).limit(20);
  if (error) throw error;
  return (data || []) as Profile[];
}
export async function sendFriendRequest(requesterId: string, recipientId: string) {
  const { error } = await supabase.from('friendships').insert({ requester_id: requesterId, recipient_id: recipientId, status: 'pending' });
  if (error && error.code !== '23505') throw error;
  await createNotification(recipientId, 'friend_request', 'Someone sent you a friend request!', { from: requesterId });
}
export async function acceptFriendRequest(friendshipId: string) {
  const { data, error } = await supabase.from('friendships').update({ status: 'accepted' }).eq('id', friendshipId).select().single();
  if (error) throw error;
  if (data) await createNotification(data.requester_id, 'friend_accepted', 'Your friend request was accepted! 🎉', { by: data.recipient_id });
}
export async function declineFriendRequest(friendshipId: string) {
  await supabase.from('friendships').delete().eq('id', friendshipId);
}
export async function removeFriend(friendshipId: string) {
  await supabase.from('friendships').delete().eq('id', friendshipId);
}
export async function getFriendshipsForUser(userId: string): Promise<{ sentPending: FriendEntry[]; receivedPending: FriendEntry[]; accepted: FriendEntry[] }> {
  const { data, error } = await supabase.from('friendships').select('*').or(`requester_id.eq.${userId},recipient_id.eq.${userId}`);
  if (error) throw error;
  const otherIds = (data || []).map((f: Friendship) => f.requester_id === userId ? f.recipient_id : f.requester_id);
  let profilesById: Record<string, Profile> = {};
  if (otherIds.length) {
    const { data: profs } = await supabase.from('profiles').select('*').in('id', otherIds);
    profilesById = Object.fromEntries((profs || []).map((p: Profile) => [p.id, p]));
  }
  const sentPending: FriendEntry[] = [], receivedPending: FriendEntry[] = [], accepted: FriendEntry[] = [];
  (data || []).forEach((f: Friendship) => {
    const isRequester = f.requester_id === userId;
    const otherId = isRequester ? f.recipient_id : f.requester_id;
    const entry = { friendshipId: f.id, profile: profilesById[otherId] };
    if (f.status === 'accepted') accepted.push(entry);
    else if (isRequester) sentPending.push(entry);
    else receivedPending.push(entry);
  });
  return { sentPending, receivedPending, accepted };
}

export async function getChatMessages(myId: string, otherId: string): Promise<ChatMessage[]> {
  const { data, error } = await supabase.from('chat_messages').select('*').or(`and(sender_id.eq.${myId},recipient_id.eq.${otherId}),and(sender_id.eq.${otherId},recipient_id.eq.${myId})`).order('created_at', { ascending: true }).limit(200);
  if (error) throw error;
  return (data || []) as ChatMessage[];
}
export async function sendChatMessage(senderId: string, recipientId: string, text: string) {
  const { error } = await supabase.from('chat_messages').insert({ sender_id: senderId, recipient_id: recipientId, text });
  if (error) throw error;
}
export function subscribeToChatMessages(myId: string, otherId: string, onInsert: (msg: ChatMessage) => void): () => void {
  const ch = supabase.channel(`chat-${[myId, otherId].sort().join('-')}`).on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'chat_messages' }, p => {
    const m = p.new as ChatMessage;
    if ((m.sender_id === myId && m.recipient_id === otherId) || (m.sender_id === otherId && m.recipient_id === myId)) onInsert(m);
  }).subscribe();
  return () => { supabase.removeChannel(ch); };
}

export async function createDare(challengerId: string, challengedId: string, planId: string, dareText: string): Promise<Dare> {
  const { data, error } = await supabase.from('dares').insert({ challenger_id: challengerId, challenged_id: challengedId, plan_id: planId, dare_text: dareText }).select().single();
  if (error) throw error;
  return data as Dare;
}
export async function getDaresForUser(userId: string): Promise<Dare[]> {
  const { data, error } = await supabase.from('dares').select('*').or(`challenger_id.eq.${userId},challenged_id.eq.${userId}`);
  if (error) throw error;
  return (data || []) as Dare[];
}
export { type ParsedSection };
