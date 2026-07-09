'use client';
export const dynamic = 'force-dynamic';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import Navbar from '@/components/layout/Navbar';
import { useAuth } from '@/hooks/useAuth';
import { getProfile, getUserAchievements, getStudyPlans } from '@/lib/supabase';
import { Profile, Achievement, StudyPlan, ACHIEVEMENT_DEFS } from '@/types';

export default function AchievementsPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [profile, setProfile] = useState<Profile|null>(null);
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [plans, setPlans] = useState<StudyPlan[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(()=>{
    if(authLoading) return;
    if(!user){router.push('/');return;}
    Promise.all([getProfile(user.id),getUserAchievements(user.id),getStudyPlans(user.id)]).then(([p,a,pl])=>{
      setProfile(p);setAchievements(a);setPlans(pl||[]);
    }).finally(()=>setLoading(false));
  },[user,authLoading]);

  if(authLoading||loading) return <div className="min-h-screen bg-gradient-to-b from-sky-400 to-emerald-400 flex items-center justify-center text-7xl">🦊</div>;

  const unlockedKeys=new Set(achievements.map(a=>a.achievement_key));
  const unlockedCount=ACHIEVEMENT_DEFS.filter(d=>unlockedKeys.has(d.key)).length;
  const totalDone=plans.reduce((s,p)=>s+(p.plan_sections?.flatMap(sec=>sec.plan_topics||[]).filter(t=>t.done).length||0),0);

  return (
    <div className="min-h-screen bg-gradient-to-b from-sky-400 via-emerald-300 to-blue-400">
      <Navbar user={profile}/>
      <div className="relative z-10 pt-24 max-w-4xl mx-auto px-4 pb-20">
        <div className="flex items-center gap-3 mb-6"><span className="text-4xl">🏆</span><h1 className="title-retro text-xl text-amber-900">Trophy Room</h1></div>
        <div className="card-retro p-5 mb-6 relative overflow-hidden">
          <div className="absolute inset-0 tile-bg opacity-20"/>
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-3">
              <div><h2 className="font-black text-amber-900 text-lg uppercase" style={{fontFamily:'Righteous'}}>{unlockedCount} / {ACHIEVEMENT_DEFS.length} Unlocked</h2>
                <p className="text-xs text-amber-700 font-semibold mt-0.5">{ACHIEVEMENT_DEFS.length-unlockedCount} more to discover!</p></div>
              <div className="text-5xl">🏆</div>
            </div>
            <div className="progress-retro"><motion.div className="progress-retro-fill" initial={{width:0}} animate={{width:`${Math.round((unlockedCount/ACHIEVEMENT_DEFS.length)*100)}%`}} transition={{duration:1.5,ease:'easeOut'}}/></div>
            <div className="text-xs text-amber-700 font-bold mt-1.5">{Math.round((unlockedCount/ACHIEVEMENT_DEFS.length)*100)}% complete</div>
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
          {[{icon:'✅',label:'Topics Done',val:totalDone},{icon:'🔥',label:'Streak',val:profile?.streak_days||0},{icon:'⭐',label:'Level',val:profile?.level||1},{icon:'📜',label:'Plans',val:plans.length}].map(s=>(
            <div key={s.label} className="card-retro p-3 text-center">
              <div className="text-3xl mb-1">{s.icon}</div>
              <div className="text-lg font-black text-amber-900" style={{fontFamily:'Righteous'}}>{s.val}</div>
              <div className="text-[10px] text-amber-700 font-bold uppercase">{s.label}</div>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
          {ACHIEVEMENT_DEFS.map((def,i)=>{
            const unlocked=unlockedKeys.has(def.key);
            const unlockedAt=achievements.find(a=>a.achievement_key===def.key)?.unlocked_at;
            return (
              <motion.div key={def.key} initial={{opacity:0,scale:.8}} animate={{opacity:1,scale:1}} transition={{delay:i*.04}}
                className={`badge-achievement ${unlocked?'':'locked'} flex flex-col items-center gap-2`}>
                <div className="text-4xl">{def.emoji}</div>
                <div className="font-black text-amber-900 text-xs uppercase text-center leading-tight" style={{fontFamily:'Righteous'}}>{def.title}</div>
                <div className="text-[10px] text-amber-800 text-center leading-tight font-semibold">{def.description}</div>
                {unlocked?<div className="text-[9px] font-bold text-green-700 bg-green-100 px-2 py-0.5 rounded-full border border-green-400">✅ {unlockedAt?new Date(unlockedAt).toLocaleDateString():'Unlocked'}</div>
                  :<div className="text-[9px] font-bold text-amber-600 bg-amber-100 px-2 py-0.5 rounded-full border border-amber-300">+{def.xpReward} XP</div>}
              </motion.div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
