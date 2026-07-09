'use client';
export const dynamic = 'force-dynamic';
import { useEffect, useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { motion } from 'framer-motion';
import Navbar from '@/components/layout/Navbar';
import { useAuth } from '@/hooks/useAuth';
import { getProfile, getStudyPlans, calcPlanProgress, getFriendshipsForUser, createDare, getDaresForUser } from '@/lib/supabase';
import { Profile, StudyPlan, Dare, FUNNY_DARES } from '@/types';
import { RadarChart, PolarGrid, PolarAngleAxis, Radar, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts';

function CompareInner() {
  const router = useRouter();
  const params = useSearchParams();
  const { user, loading: authLoading } = useAuth();
  const [myProfile, setMyProfile] = useState<Profile|null>(null);
  const [friendProfile, setFriendProfile] = useState<Profile|null>(null);
  const [myPlans, setMyPlans] = useState<StudyPlan[]>([]);
  const [friendPlans, setFriendPlans] = useState<StudyPlan[]>([]);
  const [dares, setDares] = useState<Dare[]>([]);
  const [loading, setLoading] = useState(true);
  const [daringLoading, setDaringLoading] = useState(false);
  const [friends, setFriends] = useState<Profile[]>([]);
  const [selectedFriendId, setSelectedFriendId] = useState(params.get('friendId')||'');

  useEffect(()=>{
    if(authLoading) return;
    if(!user){router.push('/');return;}
    loadData();
  },[user,authLoading,selectedFriendId]);

  const loadData=async()=>{
    if(!user) return;
    setLoading(true);
    try{
      const [me,myPl,friendships]=await Promise.all([getProfile(user.id),getStudyPlans(user.id),getFriendshipsForUser(user.id)]);
      setMyProfile(me); setMyPlans(myPl||[]);
      const fr=friendships.accepted.map(f=>f.profile).filter(Boolean);
      setFriends(fr);
      const fId=selectedFriendId||fr[0]?.id;
      if(fId){
        setSelectedFriendId(fId);
        const [fProf,fPl,myDares]=await Promise.all([getProfile(fId),getStudyPlans(fId),getDaresForUser(user.id)]);
        setFriendProfile(fProf); setFriendPlans(fPl||[]);
        setDares(myDares.filter(d=>d.challenger_id===user.id||d.challenged_id===user.id));
      }
    }finally{setLoading(false);}
  };

  const handleDare=async()=>{
    if(!user||!friendProfile||!myPlans[0]) return;
    setDaringLoading(true);
    try{
      const dare=FUNNY_DARES[Math.floor(Math.random()*FUNNY_DARES.length)];
      await createDare(user.id,friendProfile.id,myPlans[0].id,dare);
      alert(`🎲 Dare sent!\n\n"${dare}"`);
      await loadData();
    }finally{setDaringLoading(false);}
  };

  if(authLoading||loading) return <div className="min-h-screen bg-gradient-to-b from-sky-400 to-emerald-400 flex items-center justify-center"><motion.div animate={{rotate:360}} transition={{duration:2,repeat:Infinity}} className="text-7xl">🦊</motion.div></div>;

  const myDone=myPlans.reduce((s,p)=>s+(p.plan_sections?.flatMap(sec=>sec.plan_topics||[]).filter(t=>t.done).length||0),0);
  const fDone=friendPlans.reduce((s,p)=>s+(p.plan_sections?.flatMap(sec=>sec.plan_topics||[]).filter(t=>t.done).length||0),0);
  const myAvg=myPlans.length?Math.round(myPlans.reduce((s,p)=>s+calcPlanProgress(p),0)/myPlans.length):0;
  const fAvg=friendPlans.length?Math.round(friendPlans.reduce((s,p)=>s+calcPlanProgress(p),0)/friendPlans.length):0;
  const myScore=(myProfile?.xp||0)+myDone*20+(myProfile?.streak_days||0)*10;
  const fScore=(friendProfile?.xp||0)+fDone*20+(friendProfile?.streak_days||0)*10;
  const winner=myScore>fScore?'me':myScore<fScore?'friend':'tie';
  const myName=myProfile?.display_name||'You';
  const fName=friendProfile?.display_name||'Friend';

  const radarData=[
    {stat:'Level',me:myProfile?.level||0,friend:friendProfile?.level||0},
    {stat:'Streak',me:myProfile?.streak_days||0,friend:friendProfile?.streak_days||0},
    {stat:'Topics',me:myDone,friend:fDone},
    {stat:'Plans',me:myPlans.length,friend:friendPlans.length},
    {stat:'Avg%',me:myAvg,friend:fAvg},
  ];
  const barData=[
    {name:'XP',me:myProfile?.xp||0,friend:friendProfile?.xp||0},
    {name:'Topics',me:myDone,friend:fDone},
    {name:'Streak',me:myProfile?.streak_days||0,friend:friendProfile?.streak_days||0},
    {name:'Plans',me:myPlans.length,friend:friendPlans.length},
  ];

  return (
    <div className="min-h-screen bg-gradient-to-b from-sky-400 via-emerald-300 to-blue-400">
      <Navbar user={myProfile}/>
      <div className="relative z-10 pt-24 max-w-4xl mx-auto px-4 pb-20">
        <button onClick={()=>router.push('/friends')} className="mb-5 px-3 py-1.5 rounded-md text-xs font-bold uppercase text-white bg-gradient-to-b from-gray-500 to-gray-700 border-2 border-gray-900 shadow-[0_4px_0_#111]" style={{fontFamily:'Righteous'}}>← BACK</button>
        <div className="flex items-center gap-3 mb-6"><span className="text-4xl">📊</span><h1 className="title-retro text-xl text-amber-900">Progress Duel</h1></div>

        {friends.length>1&&(
          <div className="card-retro p-4 mb-6">
            <label className="block text-xs font-black uppercase text-amber-900 mb-2" style={{fontFamily:'Righteous'}}>Compare with:</label>
            <select value={selectedFriendId} onChange={e=>setSelectedFriendId(e.target.value)} className="retro-input">
              {friends.map(f=><option key={f.id} value={f.id}>{f.display_name}</option>)}
            </select>
          </div>
        )}

        {!friendProfile?(
          <div className="card-retro p-10 text-center">
            <div className="text-5xl mb-4">🤝</div>
            <h3 className="font-black text-amber-900 uppercase mb-2" style={{fontFamily:'Righteous'}}>No Friends Yet</h3>
            <button onClick={()=>router.push('/friends')} className="btn-game">FIND FRIENDS</button>
          </div>
        ):(
          <>
            <motion.div initial={{scale:.9,opacity:0}} animate={{scale:1,opacity:1}} className="card-retro p-5 mb-6 text-center relative overflow-hidden">
              <div className="absolute inset-0 tile-bg opacity-20"/>
              <div className="relative z-10">
                {winner==='tie'?<><div className="text-5xl mb-2">🤝</div><div className="font-black text-amber-900 text-xl uppercase" style={{fontFamily:'Righteous'}}>IT&apos;S A TIE!</div></>:
                  <><div className="text-5xl mb-2">{winner==='me'?'🏆':'😤'}</div>
                    <div className="font-black text-amber-900 text-xl uppercase" style={{fontFamily:'Righteous'}}>{winner==='me'?`${myName} is WINNING!`:`${fName} is AHEAD!`}</div>
                    <div className="text-sm text-amber-700 font-bold mt-1">Score: {myName} {myScore.toLocaleString()} vs {fName} {fScore.toLocaleString()}</div></>}
              </div>
            </motion.div>

            <div className="grid grid-cols-2 gap-4 mb-6">
              {[{label:myName,profile:myProfile,done:myDone,avg:myAvg,isMe:true},{label:fName,profile:friendProfile,done:fDone,avg:fAvg,isMe:false}].map(side=>(
                <motion.div key={side.label} initial={{opacity:0,y:20}} animate={{opacity:1,y:0}} className={`card-retro p-4 text-center ${side.isMe?'border-yellow-400':'border-blue-400'}`}>
                  <div className={`w-14 h-14 rounded-full border-4 mx-auto mb-3 flex items-center justify-center font-black text-2xl ${side.isMe?'bg-gradient-to-br from-yellow-400 to-orange-500 border-amber-700 text-amber-900':'bg-gradient-to-br from-blue-400 to-purple-500 border-blue-700 text-white'}`}>{side.label[0]?.toUpperCase()}</div>
                  <div className="font-black text-amber-900 uppercase text-sm mb-3" style={{fontFamily:'Righteous'}}>{side.label}{side.isMe?' (You)':''}</div>
                  {[{icon:'⭐',l:'Level',v:side.profile?.level||0},{icon:'🪙',l:'XP',v:(side.profile?.xp||0).toLocaleString()},{icon:'🔥',l:'Streak',v:`${side.profile?.streak_days||0}d`},{icon:'✅',l:'Topics',v:side.done},{icon:'📊',l:'Avg%',v:`${side.avg}%`}].map(s=>(
                    <div key={s.l} className="flex justify-between items-center py-1 border-b border-amber-200/50 last:border-0">
                      <span className="text-xs text-amber-700 font-semibold">{s.icon} {s.l}</span>
                      <span className="text-xs font-black text-amber-900" style={{fontFamily:'Righteous'}}>{s.v}</span>
                    </div>
                  ))}
                </motion.div>
              ))}
            </div>

            <div className="card-retro p-5 mb-6">
              <h3 className="font-black text-amber-900 uppercase mb-4 text-sm" style={{fontFamily:'Righteous'}}>📡 Stats Radar</h3>
              <ResponsiveContainer width="100%" height={260}>
                <RadarChart data={radarData}>
                  <PolarGrid stroke="#8B7500" opacity={0.3}/>
                  <PolarAngleAxis dataKey="stat" tick={{fontSize:11,fontWeight:700,fill:'#6B4F3A'}}/>
                  <Radar name={myName} dataKey="me" stroke="#F4C430" fill="#F4C430" fillOpacity={0.35}/>
                  <Radar name={fName} dataKey="friend" stroke="#4DA6FF" fill="#4DA6FF" fillOpacity={0.35}/>
                  <Legend wrapperStyle={{fontSize:11,fontWeight:700}}/>
                </RadarChart>
              </ResponsiveContainer>
            </div>

            <div className="card-retro p-5 mb-6">
              <h3 className="font-black text-amber-900 uppercase mb-4 text-sm" style={{fontFamily:'Righteous'}}>📊 Side-by-Side</h3>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={barData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#8B7500" opacity={0.2}/>
                  <XAxis dataKey="name" tick={{fontSize:10,fontWeight:700,fill:'#6B4F3A'}}/>
                  <YAxis tick={{fontSize:10,fill:'#6B4F3A'}}/>
                  <Tooltip contentStyle={{background:'#FFF8E7',border:'2px solid #8B7500',borderRadius:8,fontSize:12,fontWeight:700}}/>
                  <Legend wrapperStyle={{fontSize:11,fontWeight:700}}/>
                  <Bar dataKey="me" name={myName} fill="#F4C430" radius={[4,4,0,0]}/>
                  <Bar dataKey="friend" name={fName} fill="#4DA6FF" radius={[4,4,0,0]}/>
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="card-retro p-5">
              <h3 className="font-black text-amber-900 uppercase mb-2 text-sm" style={{fontFamily:'Righteous'}}>🎲 Funny Dare Mode</h3>
              <p className="text-xs text-amber-700 font-semibold mb-4">Send a fun family-friendly dare! Loser (lower score) has to do it.</p>
              {dares.filter(d=>d.status==='active').length>0&&(
                <div className="mb-4 space-y-2">
                  {dares.filter(d=>d.status==='active').map(d=>(
                    <div key={d.id} className="p-2 rounded-lg bg-yellow-100 border-2 border-yellow-400 text-xs text-amber-900 font-semibold">🎯 {d.dare_text}</div>
                  ))}
                </div>
              )}
              <motion.button onClick={handleDare} disabled={daringLoading||myPlans.length===0} whileHover={{scale:1.02}} className="btn-game w-full disabled:opacity-50">
                {daringLoading?'🎲 Sending...':`🎲 SEND DARE TO ${fName.toUpperCase()}`}
              </motion.button>
              {myPlans.length===0&&<p className="text-xs text-red-600 font-semibold mt-2 text-center">Create a plan first to send dares!</p>}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default function ComparePage() {
  return <Suspense fallback={<div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-sky-400 to-emerald-400 text-7xl">🦊</div>}><CompareInner/></Suspense>;
}
