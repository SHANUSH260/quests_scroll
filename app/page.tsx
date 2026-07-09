'use client';
export const dynamic = 'force-dynamic';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase, signInWithGoogle, signUpWithEmail, signInWithEmail } from '@/lib/supabase';
import { motion, AnimatePresence } from 'framer-motion';

export default function LoginPage() {
  const router = useRouter();
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => { supabase.auth.getSession().then(({ data }) => { if (data.session) router.push('/dashboard'); }); }, [router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setLoading(true); setError(''); setSuccess('');
    try {
      if (isLogin) { await signInWithEmail(email, password); router.push('/dashboard'); }
      else {
        if (!displayName.trim()) { setError('Please enter a hero name.'); return; }
        await signUpWithEmail(email, password, displayName.trim());
        setSuccess('✅ Account created! Check your email, then sign in.'); setIsLogin(true);
      }
    } catch (err: unknown) { setError(err instanceof Error ? err.message.replace('AuthApiError: ','') : 'Something went wrong'); }
    finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-sky-400 via-emerald-400 to-blue-500 flex items-center justify-center px-4 py-8 relative overflow-hidden">
      <motion.div animate={{x:[0,120,0]}} transition={{duration:22,repeat:Infinity}} className="fixed top-16 -left-10 text-9xl opacity-20 pointer-events-none">☁️</motion.div>
      <motion.div animate={{x:[0,-90,0]}} transition={{duration:28,repeat:Infinity}} className="fixed bottom-28 right-0 text-8xl opacity-20 pointer-events-none">☁️</motion.div>
      <div className="relative z-10 w-full max-w-6xl mx-auto grid lg:grid-cols-2 gap-10 items-center">
        <motion.div initial={{opacity:0,x:-60}} animate={{opacity:1,x:0}} className="hidden lg:block">
          <motion.div animate={{rotate:[0,8,-8,0],y:[0,-12,0]}} transition={{duration:3.5,repeat:Infinity}} className="inline-block text-[7rem] mb-6">🏰</motion.div>
          <h1 className="text-6xl font-black uppercase mb-4 text-amber-900 leading-none" style={{fontFamily:'Righteous',textShadow:'6px 6px 0 rgba(0,0,0,.25)'}}>QuestScroll</h1>
          <p className="text-2xl font-bold text-amber-900/80 mb-10">🗺️ Transform studying into an epic adventure</p>
          {[{e:'⚡',t:'Gamified Learning',d:'Earn XP and level up as you study'},{e:'🤝',t:'Study Together',d:'Collaborate with guild members'},{e:'🏆',t:'Achievements & Dares',d:'Compete, compare, and have fun'}].map((f,i)=>(
            <motion.div key={i} initial={{opacity:0,x:-30}} animate={{opacity:1,x:0}} transition={{delay:.3+i*.15}} className="flex gap-4 items-center p-4 rounded-2xl bg-gradient-to-r from-yellow-300 to-amber-300 border-4 border-amber-800 shadow-xl mb-4">
              <span className="text-3xl">{f.e}</span>
              <div><div className="font-black text-amber-900" style={{fontFamily:'Righteous'}}>{f.t}</div><div className="text-sm text-amber-800 font-semibold">{f.d}</div></div>
            </motion.div>
          ))}
        </motion.div>
        <motion.div initial={{opacity:0,x:60}} animate={{opacity:1,x:0}}>
          <div className="card-retro p-7 sm:p-9 max-w-md mx-auto relative">
            <div className="absolute inset-0 tile-bg opacity-30 rounded-xl" />
            <div className="relative z-10">
              <div className="text-center mb-7">
                <motion.div animate={{y:[0,-8,0]}} transition={{duration:2.2,repeat:Infinity}} className="text-6xl mb-3">🦊</motion.div>
                <h2 className="text-2xl font-black text-amber-900 uppercase" style={{fontFamily:'Righteous'}}>{isLogin?'WELCOME BACK':'JOIN THE QUEST'}</h2>
                <p className="text-amber-700 font-bold text-sm mt-1">{isLogin?'⚔️ Continue your adventure':'🗺️ Create your hero'}</p>
              </div>
              <AnimatePresence>
                {error&&<motion.div key="e" initial={{opacity:0,y:-8}} animate={{opacity:1,y:0}} exit={{opacity:0}} className="mb-4 p-3 rounded-xl bg-red-200 border-2 border-red-500 text-red-800 text-sm font-bold">⚠️ {error}</motion.div>}
                {success&&<motion.div key="s" initial={{opacity:0,y:-8}} animate={{opacity:1,y:0}} exit={{opacity:0}} className="mb-4 p-3 rounded-xl bg-green-200 border-2 border-green-500 text-green-800 text-sm font-bold">{success}</motion.div>}
              </AnimatePresence>
              <form onSubmit={handleSubmit} className="space-y-4 mb-5">
                <AnimatePresence>
                  {!isLogin&&<motion.div initial={{opacity:0,height:0}} animate={{opacity:1,height:'auto'}} exit={{opacity:0,height:0}}>
                    <label className="block text-xs font-black uppercase text-amber-900 mb-1.5" style={{fontFamily:'Righteous'}}>Hero Name</label>
                    <input type="text" value={displayName} onChange={e=>setDisplayName(e.target.value)} placeholder="Your legendary name" className="retro-input" maxLength={30} required={!isLogin}/>
                  </motion.div>}
                </AnimatePresence>
                <div>
                  <label className="block text-xs font-black uppercase text-amber-900 mb-1.5" style={{fontFamily:'Righteous'}}>Email</label>
                  <input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="your@email.com" className="retro-input" required/>
                </div>
                <div>
                  <label className="block text-xs font-black uppercase text-amber-900 mb-1.5" style={{fontFamily:'Righteous'}}>Password</label>
                  <input type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="••••••••" className="retro-input" required minLength={6}/>
                </div>
                <motion.button type="submit" disabled={loading} whileHover={{scale:1.03}} whileTap={{scale:.97}} className="btn-game w-full mt-2 text-base">
                  {loading?'⏳ Loading...':isLogin?'⚔️ SIGN IN':'🗺️ CREATE ACCOUNT'}
                </motion.button>
              </form>
              <div className="flex items-center gap-3 my-5"><div className="flex-1 h-0.5 bg-amber-800/30"/><span className="text-xs font-black text-amber-700">or</span><div className="flex-1 h-0.5 bg-amber-800/30"/></div>
              <motion.button onClick={()=>{setLoading(true);signInWithGoogle().catch(e=>{setError(e.message);setLoading(false)})}} disabled={loading} whileHover={{scale:1.03}} className="w-full py-3 px-4 rounded-xl font-bold uppercase text-amber-900 bg-gradient-to-r from-green-400 to-emerald-400 border-3 border-green-700 shadow-[0_4px_0_#1A7A42] flex items-center justify-center gap-3 text-sm disabled:opacity-50" style={{fontFamily:'Righteous'}}>
                <svg className="w-5 h-5" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>
                CONTINUE WITH GOOGLE
              </motion.button>
              <p className="text-center text-amber-800 text-sm mt-5 font-semibold">{isLogin?"Don't have an account?":"Already a hero?"}
                <button type="button" onClick={()=>{setIsLogin(!isLogin);setError('');setSuccess('');}} className="ml-2 text-orange-600 font-black uppercase text-sm">{isLogin?'SIGN UP':'SIGN IN'}</button>
              </p>
            </div>
          </div>
        </motion.div>
      </div>
      <motion.div animate={{y:[0,-18,0],rotate:[0,5,-5,0]}} transition={{duration:4,repeat:Infinity}} className="fixed bottom-8 right-8 text-6xl cursor-pointer z-20 drop-shadow-xl select-none">🦊</motion.div>
    </div>
  );
}
