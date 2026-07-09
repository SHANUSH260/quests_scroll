'use client';
export const dynamic = 'force-dynamic';
import { useEffect, useState, useCallback } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import Navbar from '@/components/layout/Navbar';
import { useAuth } from '@/hooks/useAuth';
import { getProfile, getStudyPlan, toggleTopic, calcPlanProgress, addXP, unlockAchievement, checkAndAwardAchievements, subscribeToTopicChanges, supabase } from '@/lib/supabase';
import { Profile, StudyPlan, ACHIEVEMENT_DEFS } from '@/types';
import { RefreshCw } from 'lucide-react';

interface XpPopup { id:number; x:number; y:number; text:string }

export default function PlanDetailPage() {
  const router = useRouter();
  const params = useParams();
  const planId = params.id as string;
  const { user, loading: authLoading } = useAuth();
  const [profile, setProfile] = useState<Profile|null>(null);
  const [plan, setPlan] = useState<StudyPlan|null>(null);
  const [loading, setLoading] = useState(true);
  const [xpPopups, setXpPopups] = useState<XpPopup[]>([]);
  const [newAchievements, setNewAchievements] = useState<string[]>([]);

  const loadPlan = useCallback(async()=>{
    if(!user) return;
    try{setPlan(await getStudyPlan(planId));}catch(e){console.error(e);}
  },[planId,user]);

  useEffect(()=>{
    if(authLoading) return;
    if(!user){router.push('/');return;}
    (async()=>{
      try{const [p,pl]=await Promise.all([getProfile(user.id),getStudyPlan(planId)]);setProfile(p);setPlan(pl);}
      finally{setLoading(false);}
    })();
  },[user,authLoading,planId]);

  useEffect(()=>{
    if(!plan?.is_collaborative) return;
    return subscribeToTopicChanges(planId,()=>loadPlan());
  },[plan?.is_collaborative,planId,loadPlan]);

  const handleToggle=async(si:number,ti:number,e:React.MouseEvent)=>{
    if(!plan||!user||!profile) return;
    const topic=plan.plan_sections![si].plan_topics![ti];
    const newDone=!topic.done;
    setPlan(prev=>{
      if(!prev) return prev;
      const next=structuredClone(prev) as StudyPlan;
      next.plan_sections![si].plan_topics![ti].done=newDone;
      return next;
    });
    try{
      await toggleTopic(topic.id,newDone,user.id);
      if(newDone){
        const id=Date.now();
        setXpPopups(p=>[...p,{id,x:e.clientX,y:e.clientY,text:'+20 XP!'}]);
        setTimeout(()=>setXpPopups(p=>p.filter(x=>x.id!==id)),1500);
        const {profile:up}=await addXP(user.id,20,`Topic: ${topic.text}`);
        setProfile(up);
        await supabase.from('profiles').update({total_topics_done:(up.total_topics_done||0)+1}).eq('id',user.id);
        const refreshed=await getProfile(user.id);
        const unlocked=await checkAndAwardAchievements(user.id,refreshed);
        if(unlocked.length) setNewAchievements(p=>[...p,...unlocked]);
        const updated=await getStudyPlan(planId);
        if(calcPlanProgress(updated)===100){
          const was=await unlockAchievement(user.id,'plan_complete');
          if(was){await addXP(user.id,500,'Plan complete!');setNewAchievements(p=>[...p,'plan_complete']);}
        }
      }
    }catch(err){
      setPlan(prev=>{if(!prev) return prev;const next=structuredClone(prev) as StudyPlan;next.plan_sections![si].plan_topics![ti].done=!newDone;return next;});
      console.error(err);
    }
  };

  if(authLoading||loading||!plan) return (
    <div className="min-h-screen bg-gradient-to-b from-sky-400 to-emerald-400 flex flex-col items-center justify-center gap-4">
      <motion.div animate={{rotate:360}} transition={{duration:2,repeat:Infinity}} className="text-7xl">🦊</motion.div>
    </div>
  );

  const progress=calcPlanProgress(plan);
  const total=plan.plan_sections?.flatMap(s=>s.plan_topics||[]).length||0;
  const done=plan.plan_sections?.flatMap(s=>s.plan_topics||[]).filter(t=>t.done).length||0;

  return (
    <div className="min-h-screen bg-gradient-to-b from-sky-400 via-emerald-300 to-blue-400 relative overflow-x-hidden">
      <Navbar user={profile}/>
      {xpPopups.map(p=><div key={p.id} className="xp-text" style={{left:p.x,top:p.y}}>{p.text}</div>)}
      <AnimatePresence>
        {newAchievements.map((key,i)=>{
          const def=ACHIEVEMENT_DEFS.find(a=>a.key===key);if(!def) return null;
          return <motion.div key={`${key}-${i}`} initial={{opacity:0,x:100}} animate={{opacity:1,x:0}} exit={{opacity:0,x:100}} transition={{delay:i*.4}}
            className="fixed top-24 right-4 z-50 card-retro p-3 max-w-xs">
            <div className="flex items-center gap-3"><div className="text-3xl">{def.emoji}</div>
              <div><div className="font-black text-amber-900 text-xs uppercase" style={{fontFamily:'Righteous'}}>🏆 Achievement!</div>
                <div className="text-xs font-bold text-amber-800">{def.title}</div></div>
            </div>
          </motion.div>;
        })}
      </AnimatePresence>
      <div className="relative z-10 pt-24 max-w-3xl mx-auto px-4 pb-20">
        <button onClick={()=>router.push('/plans')} className="mb-5 px-3 py-1.5 rounded-md text-xs font-bold uppercase text-white bg-gradient-to-b from-gray-500 to-gray-700 border-2 border-gray-900 shadow-[0_4px_0_#111]" style={{fontFamily:'Righteous'}}>← BACK</button>
        <div className="card-retro p-6 mb-5 relative overflow-hidden">
          <div className="absolute inset-0 tile-bg"/>
          <div className="relative z-10">
            <div className="flex items-start justify-between gap-4 mb-4">
              <div className="flex-1">
                <h1 className="title-retro text-lg sm:text-xl text-amber-900 break-words">{plan.name.toUpperCase()}</h1>
                <div className="flex flex-wrap gap-2 mt-2">
                  <span className="text-xs font-bold text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full border border-amber-300">{plan.source==='pdf'?'📄 PDF':plan.source==='text'?'✍️ Text':'🔧 Manual'}</span>
                  {plan.is_collaborative&&<span className="text-xs font-bold text-purple-700 bg-purple-100 px-2 py-0.5 rounded-full border border-purple-300">🤝 Collaborative</span>}
                  <span className="text-xs font-bold text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full border border-amber-300">{done}/{total} topics</span>
                </div>
              </div>
              <button onClick={loadPlan} className="btn-game btn-game-sm flex-shrink-0"><RefreshCw size={12}/></button>
            </div>
            <div className="text-xs font-black uppercase text-amber-700 mb-1.5" style={{fontFamily:'Righteous'}}>{progress}% Complete</div>
            <div className="progress-retro"><motion.div className="progress-retro-fill" initial={{width:0}} animate={{width:`${progress}%`}} transition={{duration:1.2,ease:'easeOut'}}/></div>
            {progress===100&&<motion.div initial={{scale:0}} animate={{scale:1}} className="mt-4 p-3 bg-gradient-to-r from-yellow-300 to-amber-300 border-2 border-amber-700 rounded-xl text-center font-black text-amber-900 uppercase" style={{fontFamily:'Righteous'}}>🏆 QUEST COMPLETE! LEGENDARY! 🏆</motion.div>}
          </div>
        </div>
        <div className="card-retro p-6 space-y-6 relative overflow-hidden">
          <div className="absolute inset-0 tile-bg opacity-30"/>
          <div className="relative z-10 space-y-6">
            {plan.plan_sections?.map((section,si)=>{
              const sd=section.plan_topics?.filter(t=>t.done).length||0, st=section.plan_topics?.length||0;
              return (
                <motion.div key={section.id} initial={{opacity:0,x:-20}} animate={{opacity:1,x:0}} transition={{delay:si*.05}}>
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-black text-amber-900 uppercase text-sm flex items-center gap-2" style={{fontFamily:'Righteous'}}>📖 {section.title}</h3>
                    <span className="text-xs font-bold text-amber-600">{sd}/{st} {sd===st&&st>0?'✅':''}</span>
                  </div>
                  <div className="space-y-1.5">
                    {section.plan_topics?.map((topic,ti)=>(
                      <motion.label key={topic.id} whileTap={{scale:.98}} onClick={e=>handleToggle(si,ti,e)}
                        className={`flex items-start gap-3 px-3 py-2 rounded-xl cursor-pointer transition select-none ${topic.done?'bg-green-50 border-2 border-green-300':'hover:bg-amber-50 border-2 border-transparent hover:border-amber-200'}`}>
                        <div className={`mt-0.5 w-5 h-5 rounded-md border-2 flex-shrink-0 flex items-center justify-center transition ${topic.done?'bg-green-500 border-green-700':'bg-white border-amber-400'}`}>
                          {topic.done&&<span className="text-white text-xs font-black">✓</span>}
                        </div>
                        <span className={`text-sm font-semibold leading-snug ${topic.done?'line-through text-amber-500/60':'text-amber-900'}`}>{topic.text}</span>
                      </motion.label>
                    ))}
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
