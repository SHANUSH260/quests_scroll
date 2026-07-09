'use client';
export const dynamic = 'force-dynamic';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import Navbar from '@/components/layout/Navbar';
import { useAuth } from '@/hooks/useAuth';
import { getProfile, searchProfiles, sendFriendRequest, acceptFriendRequest, declineFriendRequest, removeFriend, getFriendshipsForUser, unlockAchievement } from '@/lib/supabase';
import { Profile, FriendEntry } from '@/types';
import ChatModal from '@/components/ChatModal';

export default function FriendsPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [profile, setProfile] = useState<Profile|null>(null);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Profile[]>([]);
  const [friendships, setFriendships] = useState<{sentPending:FriendEntry[];receivedPending:FriendEntry[];accepted:FriendEntry[]}>({sentPending:[],receivedPending:[],accepted:[]});
  const [loading, setLoading] = useState(true);
  const [chatTarget, setChatTarget] = useState<{id:string;name:string}|null>(null);
  const [actionLoading, setActionLoading] = useState<string|null>(null);
  const [tab, setTab] = useState<'friends'|'search'>('friends');

  const loadAll = async () => {
    if(!user) return;
    const [p,f] = await Promise.all([getProfile(user.id), getFriendshipsForUser(user.id)]);
    setProfile(p); setFriendships(f);
  };

  useEffect(()=>{
    if(authLoading) return;
    if(!user){router.push('/');return;}
    loadAll().finally(()=>setLoading(false));
  },[user,authLoading]);

  useEffect(()=>{
    if(!user||query.trim().length<2){setResults([]);return;}
    const t=setTimeout(async()=>{ try{setResults(await searchProfiles(query.trim(),user.id));}catch(e){console.error(e);}},300);
    return ()=>clearTimeout(t);
  },[query,user]);

  const statusFor=(id:string)=>{
    if(friendships.accepted.some(f=>f.profile?.id===id)) return 'accepted';
    if(friendships.sentPending.some(f=>f.profile?.id===id)) return 'sent';
    if(friendships.receivedPending.some(f=>f.profile?.id===id)) return 'received';
    return 'none';
  };

  const withLoading=async(key:string,fn:()=>Promise<void>)=>{
    setActionLoading(key); try{await fn();await loadAll();}finally{setActionLoading(null);}
  };

  if(authLoading||loading) return <div className="min-h-screen bg-gradient-to-b from-sky-400 to-emerald-400 flex items-center justify-center text-7xl">🦊</div>;

  return (
    <div className="min-h-screen bg-gradient-to-b from-sky-400 via-emerald-300 to-blue-400">
      <Navbar user={profile}/>
      <div className="relative z-10 pt-24 max-w-2xl mx-auto px-4 pb-20">
        <div className="flex items-center gap-3 mb-6">
          <span className="text-4xl">🤝</span>
          <h1 className="title-retro text-xl text-amber-900">Guild Hall</h1>
          {friendships.receivedPending.length>0&&<span className="bg-red-500 text-white text-xs font-black px-2 py-0.5 rounded-full border border-red-700">{friendships.receivedPending.length}</span>}
        </div>
        <div className="flex gap-2 mb-6">
          {[{k:'friends',l:`🤝 My Guild (${friendships.accepted.length})`},{k:'search',l:'🔍 Find Players'}].map(t=>(
            <button key={t.k} onClick={()=>setTab(t.k as 'friends'|'search')}
              className={`px-4 py-2 rounded-lg font-bold text-sm border-2 transition flex-1 ${tab===t.k?'bg-amber-700 border-amber-900 text-yellow-200':'border-amber-400 text-amber-800 bg-amber-100'}`} style={{fontFamily:'Righteous'}}>{t.l}</button>
          ))}
        </div>

        {tab==='search'?(
          <div>
            <input type="text" value={query} onChange={e=>setQuery(e.target.value)} placeholder="🔎 Search by username (min 2 chars)..." className="retro-input mb-4" autoFocus/>
            <AnimatePresence mode="wait">
              {query.trim().length>=2&&results.length===0&&(
                <motion.p key="none" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="text-center py-8 text-amber-700 font-semibold">No players found for &quot;{query}&quot;</motion.p>
              )}
              {results.map(u=>(
                <motion.div key={u.id} initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} exit={{opacity:0}} className="card-retro p-4 mb-3 flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-yellow-400 to-orange-500 border-2 border-amber-700 flex items-center justify-center font-black text-amber-900 text-lg flex-shrink-0">{u.display_name?.[0]?.toUpperCase()}</div>
                  <div className="flex-1 min-w-0">
                    <div className="font-black text-amber-900 uppercase text-sm truncate" style={{fontFamily:'Righteous'}}>{u.display_name}</div>
                    <div className="text-xs text-amber-700 font-semibold">⭐Lv.{u.level} · 🪙{(u.xp||0).toLocaleString()} · 🔥{u.streak_days||0}d</div>
                  </div>
                  {statusFor(u.id)==='accepted'?(
                    <div className="flex gap-1.5">
                      <button onClick={()=>setChatTarget({id:u.id,name:u.display_name})} className="btn-game btn-game-sm">💬</button>
                      <button onClick={()=>router.push(`/compare?friendId=${u.id}`)} className="btn-game btn-game-sm">📊</button>
                    </div>
                  ):statusFor(u.id)==='sent'?(
                    <span className="text-xs font-bold text-amber-600 bg-amber-100 px-2 py-1 rounded-full border border-amber-300">📨 Pending</span>
                  ):statusFor(u.id)==='received'?(
                    <div className="flex gap-1.5">
                      <button onClick={()=>withLoading(`accept-${u.id}`,async()=>{const f=friendships.receivedPending.find(x=>x.profile?.id===u.id);if(f)await acceptFriendRequest(f.friendshipId);})} className="btn-game btn-game-green btn-game-sm">✅</button>
                      <button onClick={()=>withLoading(`decline-${u.id}`,async()=>{const f=friendships.receivedPending.find(x=>x.profile?.id===u.id);if(f)await declineFriendRequest(f.friendshipId);})} className="btn-game btn-game-red btn-game-sm">✕</button>
                    </div>
                  ):(
                    <button onClick={()=>withLoading(`send-${u.id}`,async()=>{if(!user)return;await sendFriendRequest(user.id,u.id);})} disabled={actionLoading===`send-${u.id}`} className="btn-game btn-game-sm">
                      {actionLoading===`send-${u.id}`?'...':'➕ ADD'}
                    </button>
                  )}
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        ):(
          <div>
            {friendships.receivedPending.length>0&&(
              <div className="mb-6">
                <h2 className="title-retro text-sm text-amber-900 mb-3">📬 Incoming Requests</h2>
                {friendships.receivedPending.map(f=>(
                  <div key={f.friendshipId} className="card-retro p-4 mb-3 flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-yellow-400 to-orange-500 border-2 border-amber-700 flex items-center justify-center font-black text-amber-900 text-lg flex-shrink-0">{f.profile?.display_name?.[0]?.toUpperCase()}</div>
                    <div className="flex-1"><div className="font-black text-amber-900 uppercase text-sm" style={{fontFamily:'Righteous'}}>{f.profile?.display_name}</div><div className="text-xs text-amber-700">⭐ Lv.{f.profile?.level}</div></div>
                    <button onClick={()=>withLoading(`accept-${f.friendshipId}`,async()=>{await acceptFriendRequest(f.friendshipId);if(!user)return;if(friendships.accepted.length>=0)await unlockAchievement(user.id,'first_friend');})} disabled={actionLoading===`accept-${f.friendshipId}`} className="btn-game btn-game-green btn-game-sm">✅ ACCEPT</button>
                    <button onClick={()=>withLoading(`decline-${f.friendshipId}`,()=>declineFriendRequest(f.friendshipId))} disabled={actionLoading===`decline-${f.friendshipId}`} className="btn-game btn-game-red btn-game-sm">✕</button>
                  </div>
                ))}
              </div>
            )}
            {friendships.sentPending.length>0&&(
              <div className="mb-6">
                <h2 className="title-retro text-sm text-amber-900 mb-3">📨 Sent Requests</h2>
                {friendships.sentPending.map(f=>(
                  <div key={f.friendshipId} className="card-retro p-4 mb-3 flex items-center gap-3 opacity-75">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-gray-300 to-gray-400 border-2 border-gray-500 flex items-center justify-center font-black text-gray-700">{f.profile?.display_name?.[0]?.toUpperCase()}</div>
                    <div className="flex-1"><div className="font-black text-amber-900 text-sm" style={{fontFamily:'Righteous'}}>{f.profile?.display_name}</div></div>
                    <span className="text-xs font-bold text-amber-600 bg-amber-100 px-2 py-1 rounded-full border border-amber-300">📨 Pending</span>
                  </div>
                ))}
              </div>
            )}
            <h2 className="title-retro text-sm text-amber-900 mb-3">🤝 Guild Members</h2>
            {friendships.accepted.length===0?(
              <motion.div initial={{opacity:0,scale:.95}} animate={{opacity:1,scale:1}} className="card-retro p-8 text-center">
                <div className="text-5xl mb-3">🤝</div>
                <h3 className="font-black text-amber-900 uppercase mb-1" style={{fontFamily:'Righteous'}}>No Guild Members Yet!</h3>
                <p className="text-amber-700 text-sm font-semibold mb-4">Switch to Find Players to add friends.</p>
                <button onClick={()=>setTab('search')} className="btn-game btn-game-sm">🔍 FIND PLAYERS</button>
              </motion.div>
            ):(
              friendships.accepted.map((f,i)=>(
                <motion.div key={f.friendshipId} initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{delay:i*.05}} className="card-retro p-4 mb-3 flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-yellow-400 to-orange-500 border-2 border-amber-700 flex items-center justify-center font-black text-amber-900 text-lg flex-shrink-0">{f.profile?.display_name?.[0]?.toUpperCase()}</div>
                  <div className="flex-1 min-w-0">
                    <div className="font-black text-amber-900 uppercase text-sm truncate" style={{fontFamily:'Righteous'}}>{f.profile?.display_name}</div>
                    <div className="text-xs text-amber-700 font-semibold">⭐Lv.{f.profile?.level} · 🪙{(f.profile?.xp||0).toLocaleString()} · 🔥{f.profile?.streak_days||0}d</div>
                  </div>
                  <div className="flex gap-1.5 flex-wrap justify-end">
                    <button onClick={()=>setChatTarget({id:f.profile.id,name:f.profile.display_name})} className="btn-game btn-game-sm">💬</button>
                    <button onClick={()=>router.push(`/compare?friendId=${f.profile.id}`)} className="btn-game btn-game-sm">📊</button>
                    <button onClick={()=>withLoading(`remove-${f.friendshipId}`,async()=>{if(!confirm('Remove friend?'))return;await removeFriend(f.friendshipId);})} disabled={actionLoading===`remove-${f.friendshipId}`} className="btn-game btn-game-red btn-game-sm">✕</button>
                  </div>
                </motion.div>
              ))
            )}
          </div>
        )}
      </div>
      {chatTarget&&user&&<ChatModal myId={user.id} otherId={chatTarget.id} otherName={chatTarget.name} onClose={()=>setChatTarget(null)}/>}
    </div>
  );
}
