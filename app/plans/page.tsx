'use client';
export const dynamic = 'force-dynamic';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import Navbar from '@/components/layout/Navbar';
import { useAuth } from '@/hooks/useAuth';
import { getProfile, getStudyPlans, calcPlanProgress, deleteStudyPlan, getCollaborativePlans } from '@/lib/supabase';
import { Profile, StudyPlan } from '@/types';
import { Trash2 } from 'lucide-react';

export default function PlansPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [profile, setProfile] = useState<Profile|null>(null);
  const [plans, setPlans] = useState<StudyPlan[]>([]);
  const [collabPlans, setCollabPlans] = useState<StudyPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'mine'|'collab'>('mine');
  const [deletingId, setDeletingId] = useState<string|null>(null);

  useEffect(()=>{
    if(authLoading) return;
    if(!user){router.push('/');return;}
    (async()=>{
      const [p,pl,cp]=await Promise.all([getProfile(user.id),getStudyPlans(user.id),getCollaborativePlans(user.id)]);
      setProfile(p); setPlans(pl||[]); setCollabPlans((cp||[]).filter(x=>x.user_id!==user.id));
      setLoading(false);
    })();
  },[user,authLoading]);

  const handleDelete=async(planId:string,e:React.MouseEvent)=>{
    e.stopPropagation(); if(!confirm('Delete this quest?')) return;
    setDeletingId(planId);
    try{await deleteStudyPlan(planId);setPlans(p=>p.filter(x=>x.id!==planId));}finally{setDeletingId(null);}
  };

  if(authLoading||loading) return <div className="min-h-screen bg-gradient-to-b from-sky-400 to-emerald-400 flex items-center justify-center text-7xl">🦊</div>;
  const displayed=tab==='mine'?plans:collabPlans;

  return (
    <div className="min-h-screen bg-gradient-to-b from-sky-400 via-emerald-300 to-blue-400">
      <Navbar user={profile}/>
      <div className="relative z-10 pt-24 max-w-6xl mx-auto px-4 pb-20">
        <div className="flex items-center gap-3 mb-6"><span className="text-4xl">🗺️</span><h1 className="title-retro text-xl sm:text-2xl text-amber-900">Study Quests</h1></div>
        <div className="grid sm:grid-cols-2 gap-4 mb-8">
          {[{e:'📄',t:'Upload PDF',s:'Auto-extract chapters into a quest',m:'pdf',c:'from-blue-400 to-blue-600'},
            {e:'✍️',t:'Type Topics',s:'Paste your syllabus and format it',m:'text',c:'from-emerald-400 to-green-600'}].map(c=>(
            <motion.div key={c.m} whileHover={{y:-5,scale:1.02}} whileTap={{scale:.98}} onClick={()=>router.push(`/plans/create?mode=${c.m}`)}
              className={`bg-gradient-to-br ${c.c} rounded-2xl p-6 text-center cursor-pointer border-4 border-amber-900 shadow-xl`}>
              <div className="text-5xl mb-3">{c.e}</div>
              <h3 className="font-black text-white uppercase mb-1 text-lg" style={{fontFamily:'Righteous'}}>{c.t}</h3>
              <p className="text-white/80 text-sm font-semibold">{c.s}</p>
            </motion.div>
          ))}
        </div>
        {collabPlans.length>0&&(
          <div className="flex gap-2 mb-5">
            {[{k:'mine',l:'🗺️ My Plans'},{k:'collab',l:`🤝 Collaborative (${collabPlans.length})`}].map(t=>(
              <button key={t.k} onClick={()=>setTab(t.k as 'mine'|'collab')}
                className={`px-4 py-2 rounded-lg font-bold text-sm border-2 transition ${tab===t.k?'bg-amber-700 border-amber-900 text-yellow-200':'border-amber-400 text-amber-800 bg-amber-100'}`} style={{fontFamily:'Righteous'}}>{t.l}</button>
            ))}
          </div>
        )}
        {displayed.length>0?(
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {displayed.map((plan,i)=>{
              const progress=calcPlanProgress(plan);
              const total=plan.plan_sections?.reduce((a,s)=>a+(s.plan_topics?.length||0),0)||0;
              const done=plan.plan_sections?.reduce((a,s)=>a+(s.plan_topics?.filter(t=>t.done).length||0),0)||0;
              return (
                <motion.div key={plan.id} initial={{opacity:0,y:20}} animate={{opacity:1,y:0}} transition={{delay:i*.06}}
                  whileHover={{scale:1.03}} onClick={()=>router.push(`/plan/${plan.id}`)}
                  className="card-retro p-5 cursor-pointer relative overflow-hidden group">
                  {tab==='mine'&&<button onClick={e=>handleDelete(plan.id,e)} disabled={deletingId===plan.id}
                    className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 p-1.5 rounded-md bg-red-500 border border-red-700 text-white z-10 transition"><Trash2 size={12}/></button>}
                  <div className="relative z-10">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-2xl">{progress>=100?'🏆':progress>=75?'🔥':progress>=25?'⚡':'📦'}</span>
                      <h3 className="font-black text-amber-900 text-sm uppercase leading-tight flex-1" style={{fontFamily:'Righteous'}}>{plan.name}</h3>
                    </div>
                    <div className="text-xs text-amber-700 mb-3 font-semibold">{plan.plan_sections?.length||0} sections · {done}/{total} topics</div>
                    <div className="progress-retro mb-2"><div className="progress-retro-fill" style={{width:`${progress}%`}}/></div>
                    <div className="flex justify-between items-center">
                      <span className="font-black text-amber-900 text-sm" style={{fontFamily:'Righteous'}}>{progress}%</span>
                      {progress>=100&&<span className="text-xs font-bold text-green-700 bg-green-100 px-2 py-0.5 rounded-full border border-green-400">COMPLETE ✅</span>}
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        ):(
          <motion.div initial={{opacity:0,scale:.95}} animate={{opacity:1,scale:1}} className="card-retro p-10 text-center">
            <div className="text-6xl mb-4">📜</div>
            <h3 className="text-xl font-black text-amber-900 mb-2 uppercase" style={{fontFamily:'Righteous'}}>No Quests Yet!</h3>
            <p className="text-amber-700 mb-5 font-semibold text-sm">Create your first quest above!</p>
          </motion.div>
        )}
      </div>
    </div>
  );
}
