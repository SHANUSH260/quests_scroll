'use client';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { useState, useEffect } from 'react';
import { signOut, getNotifications, markAllNotificationsRead, subscribeToNotifications } from '@/lib/supabase';
import { Profile, Notification } from '@/types';
import { Bell } from 'lucide-react';

export default function Navbar({ user }: { user: Profile | null }) {
  const router = useRouter();
  const pathname = usePathname();
  const [showNotifs, setShowNotifs] = useState(false);
  const [notifs, setNotifs] = useState<Notification[]>([]);
  const [unread, setUnread] = useState(0);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!user?.id) return;
    getNotifications(user.id).then(n => { setNotifs(n); setUnread(n.filter(x=>!x.read).length); });
    const unsub = subscribeToNotifications(user.id, n => { setNotifs(p=>[n,...p]); setUnread(c=>c+1); });
    return unsub;
  }, [user?.id]);

  const handleOpenNotifs = async () => {
    setShowNotifs(v=>!v);
    if (unread>0 && user?.id) { await markAllNotificationsRead(user.id); setUnread(0); setNotifs(n=>n.map(x=>({...x,read:true}))); }
  };

  const tabs = [
    {href:'/dashboard',full:'🏠 Home'},{href:'/plans',full:'🗺️ Plans'},
    {href:'/friends',full:'🤝 Friends'},{href:'/achievements',full:'🏆 Trophies'},
  ];

  return (
    <>
      <nav className="fixed top-0 left-0 right-0 z-50 bg-gradient-to-r from-[#0a1628] to-[#0d2137] border-b-4 border-[#8B7500] shadow-2xl">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center gap-3">
          <Link href="/dashboard" className="flex items-center gap-2 flex-shrink-0">
            <span className="text-2xl" style={{animation:'floatUp 2s ease-in-out infinite'}}>🦊</span>
            <span className="font-pixel text-[9px] sm:text-xs text-yellow-300 hidden sm:block" style={{textShadow:'2px 2px 0 #8B7500'}}>QUESTSCROLL</span>
          </Link>
          <div className="hidden md:flex gap-1 flex-1 ml-3">
            {tabs.map(t=>(
              <Link key={t.href} href={t.href} className={`px-3 py-1.5 rounded-md text-xs font-bold uppercase tracking-wide border-2 transition ${pathname===t.href?'bg-gradient-to-b from-yellow-300 to-yellow-500 text-[#1F1F1F] border-[#C4A000] shadow-[0_3px_0_#8B7500]':'border-yellow-500/30 text-yellow-100/70 hover:border-yellow-400 hover:text-yellow-300'}`} style={{fontFamily:'Righteous'}}>{t.full}</Link>
            ))}
          </div>
          <div className="flex items-center gap-2 ml-auto">
            <div className="hidden sm:flex bg-gradient-to-br from-[#8B7500] to-[#5a4a00] border-2 border-yellow-500 rounded-full px-3 py-1 text-xs font-bold text-yellow-300 items-center gap-1" style={{fontFamily:'Righteous'}}>🪙 {(user?.xp||0).toLocaleString()}</div>
            <div className="hidden sm:flex bg-gradient-to-br from-purple-700 to-purple-900 border-2 border-purple-400 rounded-full px-2 py-1 text-xs font-bold text-purple-200 items-center gap-1" style={{fontFamily:'Righteous'}}>⭐ {user?.level||1}</div>
            <div className="relative">
              <button onClick={handleOpenNotifs} className="relative p-2 rounded-md border-2 border-yellow-500/30 hover:border-yellow-400 text-yellow-300 transition">
                <Bell size={16}/>
                {unread>0&&<span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 border border-red-700 rounded-full text-white text-[9px] flex items-center justify-center font-bold">{unread>9?'9+':unread}</span>}
              </button>
              {showNotifs&&(
                <div className="absolute right-0 top-10 w-72 bg-[#0d1f35] border-2 border-yellow-600 rounded-xl shadow-2xl z-50 overflow-hidden">
                  <div className="px-4 py-2 border-b border-yellow-600/30 font-bold text-yellow-300 text-xs uppercase" style={{fontFamily:'Righteous'}}>🔔 Notifications</div>
                  <div className="max-h-60 overflow-y-auto">
                    {notifs.length===0?<p className="p-4 text-center text-yellow-400/60 text-xs">All clear!</p>:notifs.slice(0,10).map(n=>(
                      <div key={n.id} className={`px-4 py-3 border-b border-yellow-600/20 text-xs ${n.read?'opacity-50':''}`}>
                        <p className="text-yellow-200 font-semibold">{n.message}</p>
                        <p className="text-yellow-500/60 mt-0.5">{new Date(n.created_at).toLocaleDateString()}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <button onClick={()=>{signOut().then(()=>router.push('/'))}} className="px-3 py-1.5 rounded-md text-xs font-bold uppercase text-white bg-gradient-to-b from-red-500 to-red-700 border-2 border-red-900 shadow-[0_3px_0_#7B241C] hidden sm:block" style={{fontFamily:'Righteous'}}>🚪 OUT</button>
            <button onClick={()=>setMobileOpen(v=>!v)} className="md:hidden p-2 rounded-md border-2 border-yellow-500/30 text-yellow-300">{mobileOpen?'✕':'☰'}</button>
          </div>
        </div>
        {mobileOpen&&(
          <div className="md:hidden border-t border-yellow-600/30 bg-[#0a1628] px-4 py-3 flex flex-col gap-2">
            {tabs.map(t=>(
              <Link key={t.href} href={t.href} onClick={()=>setMobileOpen(false)} className={`px-3 py-2 rounded-md text-sm font-bold uppercase border-2 transition ${pathname===t.href?'bg-gradient-to-b from-yellow-300 to-yellow-500 text-[#1F1F1F] border-[#C4A000]':'border-yellow-500/30 text-yellow-100/70'}`} style={{fontFamily:'Righteous'}}>{t.full}</Link>
            ))}
            <div className="flex items-center justify-between mt-2 pt-2 border-t border-yellow-600/30">
              <span className="text-yellow-300 text-xs font-bold">🪙 {(user?.xp||0).toLocaleString()} XP • Lv.{user?.level||1}</span>
              <button onClick={()=>{signOut().then(()=>router.push('/'))}} className="px-3 py-1 rounded text-xs font-bold text-white bg-red-600 border border-red-800" style={{fontFamily:'Righteous'}}>🚪 LOGOUT</button>
            </div>
          </div>
        )}
      </nav>
      {showNotifs&&<div className="fixed inset-0 z-40" onClick={()=>setShowNotifs(false)}/>}
    </>
  );
}
