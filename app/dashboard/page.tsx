'use client';
export const dynamic = 'force-dynamic';
import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { getProfile, getStudyPlans, calcPlanProgress, updateStreak, checkAndAwardAchievements, deleteStudyPlan, addXP } from '@/lib/supabase';
import { motion, AnimatePresence } from 'framer-motion';
import Navbar from '@/components/layout/Navbar';
import { useAuth } from '@/hooks/useAuth';
import { LEVEL_TITLES, ACHIEVEMENT_DEFS, Profile, StudyPlan } from '@/types';
import { Trash2 } from 'lucide-react';

export default function Dashboard() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [plans, setPlans] = useState<StudyPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [newAchievements, setNewAchievements] = useState<string[]>([]);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!user) return;
    try {
      const [p, pl] = await Promise.all([getProfile(user.id), getStudyPlans(user.id)]);
      setProfile(p); setPlans(pl||[]);
      await updateStreak(user.id);
      const unlocked = await checkAndAwardAchievements(user.id, p);
      if (unlocked.length) setNewAchievements(unlocked);
    } catch(e){console.error(e);}
    finally { setLoading(false); }
  },[user]);

  useEffect(()=>{
    if(authLoading) return;
    if(!user){router.push('/');return;}
    loadData();
  },[user,authLoading,loadData]);

  const handleDelete = async (planId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if(!confirm('Delete this quest?')) return;
    setDeletingId(planId);
    try { await deleteStudyPlan(planId); setPlans(p=>p.filter(x=>x.id!==planId)); }
    finally { setDeletingId(null); }
  };

  if(authLoading||loading) return (
    <div className="min-h-screen bg-gradient-to-b from-sky-400 to-emerald-400 flex flex-col items-center justify-center gap-4">
      <motion.div animate={{rotate:360,y:[0,-20,0]}} transition={{duration:2,repeat:Infinity}} className="text-8xl">🦊</motion.div>
      <p className="font-bold text-xl text-amber-900 uppercase" style={{fontFamily:'Righteous'}}>Loading Quest...</p>
    </div>
  );

  const level=profile?.level||1, xp=profile?.xp||0, nextXP=level*level*100, pct=Math.min(100,Math.round((xp/nextXP)*100));
  const title=LEVEL_TITLES[Math.min(level-1,LEVEL_TITLES.length-1)]||'Divine';
  const totalTopics=plans.reduce((s,p)=>s+(p.plan_sections?.flatMap(sec=>sec.plan_topics||[]).length||0),0);
  const doneTopics=plans.reduce((s,p)=>s+(p.plan_sections?.flatMap(sec=>sec.plan_topics||[]).filter(t=>t.done).length||0),0);

  return (
    <div className="min-h-screen bg-gradient-to-b from-sky-400 via-emerald-300 to-blue-400 relative overflow-x-hidden">
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <motion.div animate={{x:[0,-120,0]}} transition={{duration:18,repeat:Infinity}} className="absolute top-20 left-0 text-9xl opacity-20">☁️</motion.div>
        <motion.div animate={{x:[0,100,0]}} transition={{duration:25,repeat:Infinity}} className="absolute top-40 right-0 text-9xl opacity-20">☁️</motion.div>
      </div>
      <Navbar user={profile}/>
      <AnimatePresence>
        {newAchievements.map((key,i)=>{
          const def=ACHIEVEMENT_DEFS.find(a=>a.key===key); if(!def) return null;
          return (
            <motion.div key={key} initial={{opacity:0,x:100}} animate={{opacity:1,x:0}} exit={{opacity:0,x:100}} transition={{delay:i*.5}}
              className="fixed top-24 right-4 z-50 card-retro p-4 max-w-xs shadow-2xl">
              <div className="flex items-center gap-3">
                <div className="text-4xl">{def.emoji}</div>
                <div><div className="font-black text-amber-900 text-sm uppercase" style={{fontFamily:'Righteous'}}>🏆 Achievement!</div>
                  <div className="text-xs font-bold text-amber-800">{def.title}</div>
                  <div className="text-xs text-green-700 font-bold">+{def.xpReward} XP</div></div>
              </div>
            </motion.div>
          );
        })}
      </AnimatePresence>
      <div className="relative z-10 pt-24 max-w-6xl mx-auto px-4 pb-20">
        <section className="py-6 text-center">
          <motion.div initial={{scale:0}} animate={{scale:1}} transition={{duration:.6,type:'spring'}} className="text-7xl mb-3 inline-block" style={{animation:'floatUp 2s ease-in-out infinite'}}>🦊</motion.div>
          <h1 className="title-retro text-2xl sm:text-3xl mb-2 text-amber-900" style={{textShadow:'4px 4px 0 rgba(0,0,0,.3)'}}>Welcome, {profile?.display_name}!</h1>
          <p className="text-lg font-bold text-amber-900">🗺️ {title} • Your Epic Adventure Awaits</p>
        </section>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
          {[{icon:'🔥',label:'STREAK',value:`${profile?.streak_days||0}d`,c:'from-red-400 to-orange-400'},
            {icon:'⭐',label:'LEVEL',value:level,c:'from-yellow-400 to-amber-400'},
            {icon:'🪙',label:'XP',value:xp.toLocaleString(),c:'from-amber-400 to-yellow-300'},
            {icon:'✅',label:'DONE',value:`${doneTopics}/${totalTopics}`,c:'from-emerald-400 to-green-400'}]
            .map((s,i)=>(
              <motion.div key={i} initial={{opacity:0,y:30}} animate={{opacity:1,y:0}} transition={{delay:i*.08}}
                className={`bg-gradient-to-br ${s.c} rounded-2xl p-4 sm:p-5 text-center border-4 border-amber-900 shadow-xl hover:scale-105 transition`}>
                <div className="text-4xl mb-1">{s.icon}</div>
                <div className="text-[10px] font-black uppercase tracking-widest text-amber-900" style={{fontFamily:'Righteous'}}>{s.label}</div>
                <div className="text-2xl sm:text-3xl font-black text-amber-900 mt-1" style={{fontFamily:'Righteous'}}>{s.value}</div>
              </motion.div>
          ))}
        </div>
        <motion.div initial={{opacity:0,scale:.95}} animate={{opacity:1,scale:1}} transition={{delay:.3}} className="card-retro p-6 mb-8 relative overflow-hidden">
          <div className="absolute inset-0 tile-bg"/>
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-3">
              <div><h3 className="text-xl font-black text-amber-900" style={{fontFamily:'Righteous'}}>Level {level} • {title}</h3>
                <p className="text-xs text-amber-700 font-bold mt-0.5">⚔️ {pct}% to Level {level+1}</p></div>
              <div className="text-5xl" style={{animation:'floatUp 2s ease-in-out infinite'}}>🛡️</div>
            </div>
            <div className="progress-retro mb-2"><motion.div className="progress-retro-fill" initial={{width:0}} animate={{width:`${pct}%`}} transition={{duration:1.5,ease:'easeOut'}}/></div>
            <div className="text-xs text-amber-800 font-bold">🪙 {xp.toLocaleString()} / {nextXP.toLocaleString()} XP</div>
          </div>
        </motion.div>
        <div className="grid sm:grid-cols-3 gap-4 mb-8">
          {[{e:'➕',l:'NEW QUEST',s:'Start a study plan',a:()=>router.push('/plans/create?mode=text'),c:'from-green-400 to-emerald-500'},
            {e:'📄',l:'UPLOAD PDF',s:'Auto-parse chapters',a:()=>router.push('/plans/create?mode=pdf'),c:'from-blue-400 to-blue-600'},
            {e:'🤝',l:'FIND FRIENDS',s:'Challenge & compare',a:()=>router.push('/friends'),c:'from-purple-400 to-purple-600'}]
            .map((q,i)=>(
              <motion.div key={i} initial={{opacity:0,y:20}} animate={{opacity:1,y:0}} transition={{delay:.4+i*.1}}
                whileHover={{scale:1.03,y:-4}} whileTap={{scale:.97}} onClick={q.a}
                className={`bg-gradient-to-br ${q.c} rounded-2xl p-5 cursor-pointer border-4 border-amber-900 shadow-xl text-center`}>
                <div className="text-4xl mb-2">{q.e}</div>
                <div className="font-black text-white text-sm uppercase" style={{fontFamily:'Righteous'}}>{q.l}</div>
                <div className="text-white/80 text-xs mt-1">{q.s}</div>
              </motion.div>
          ))}
        </div>
        <div>
          <div className="flex items-center gap-3 mb-6">
            <span className="text-4xl">🗺️</span>
            <h2 className="title-retro text-xl text-amber-900" style={{textShadow:'3px 3px 0 rgba(0,0,0,.3)'}}>Active Quests</h2>
            <button onClick={()=>router.push('/plans')} className="ml-auto btn-game btn-game-sm">VIEW ALL</button>
          </div>
          {plans.length>0?(
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {plans.slice(0,6).map((plan,i)=>{
                const progress=calcPlanProgress(plan);
                const tc=plan.plan_sections?.reduce((a,s)=>a+(s.plan_topics?.length||0),0)||0;
                const dc=plan.plan_sections?.reduce((a,s)=>a+(s.plan_topics?.filter(t=>t.done).length||0),0)||0;
                return (
                  <motion.div key={plan.id} initial={{opacity:0,y:20}} animate={{opacity:1,y:0}} transition={{delay:i*.07}}
                    whileHover={{scale:1.03}} onClick={()=>router.push(`/plan/${plan.id}`)}
                    className="card-retro p-5 cursor-pointer relative overflow-hidden group">
                    <button onClick={e=>handleDelete(plan.id,e)} disabled={deletingId===plan.id}
                      className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition p-1.5 rounded-md bg-red-500 border border-red-700 text-white z-10"><Trash2 size={12}/></button>
                    <div className="relative z-10">
                      <div className="flex items-start gap-2 mb-2">
                        <span className="text-2xl">{progress>=100?'🏆':progress>=75?'🔥':'📦'}</span>
                        <h3 className="font-black text-amber-900 text-base uppercase leading-tight flex-1" style={{fontFamily:'Righteous'}}>{plan.name}</h3>
                      </div>
                      <div className="text-xs text-amber-700 mb-3 font-semibold">{plan.plan_sections?.length||0} sections • {dc}/{tc} topics</div>
                      <div className="progress-retro mb-2"><motion.div className="progress-retro-fill" initial={{width:0}} animate={{width:`${progress}%`}} transition={{duration:1,delay:.3}}/></div>
                      <div className="flex justify-between items-center">
                        <span className="font-black text-amber-900 text-sm" style={{fontFamily:'Righteous'}}>{progress}%</span>
                        {progress>=100&&<span className="text-xs font-bold text-green-700 bg-green-100 px-2 py-0.5 rounded-full border border-green-400">✅ COMPLETE</span>}
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          ):(
            <motion.div initial={{opacity:0,scale:.95}} animate={{opacity:1,scale:1}} className="card-retro p-10 text-center">
              <div className="text-6xl mb-4" style={{animation:'floatUp 2s ease-in-out infinite'}}>📜</div>
              <h3 className="text-xl font-black text-amber-900 mb-2 uppercase" style={{fontFamily:'Righteous'}}>No Quests Yet!</h3>
              <p className="text-amber-700 mb-5 font-semibold text-sm">Begin your legendary adventure now!</p>
              <motion.button whileHover={{scale:1.05}} onClick={()=>router.push('/plans')} className="btn-game">⚔️ CREATE YOUR FIRST QUEST</motion.button>
            </motion.div>
          )}
        </div>
      </div>
      <motion.div animate={{y:[0,-20,0],rotate:[0,5,-5,0]}} transition={{duration:4,repeat:Infinity}}
        className="fixed bottom-8 right-6 text-6xl cursor-pointer z-20 drop-shadow-xl hover:scale-125 transition select-none"
        onClick={()=>router.push('/achievements')}>🦊</motion.div>
    </div>
  );
}
