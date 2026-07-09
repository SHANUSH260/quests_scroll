'use client';
export const dynamic = 'force-dynamic';
import { useEffect, useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { motion } from 'framer-motion';
import Navbar from '@/components/layout/Navbar';
import { useAuth } from '@/hooks/useAuth';
import { getProfile, createStudyPlan, addXP, unlockAchievement } from '@/lib/supabase';
import { Profile } from '@/types';
import type { ParsedSection } from '@/lib/supabase';

function CreateInner() {
  const router = useRouter();
  const params = useSearchParams();
  const mode = params.get('mode')==='pdf'?'pdf':'text';
  const { user, loading: authLoading } = useAuth();
  const [profile, setProfile] = useState<Profile|null>(null);
  const [planName, setPlanName] = useState('');
  const [textInput, setTextInput] = useState('');
  const [preview, setPreview] = useState<ParsedSection[]|null>(null);
  const [busy, setBusy] = useState(false);
  const [busyMsg, setBusyMsg] = useState('');
  const [error, setError] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const [isCollab, setIsCollab] = useState(false);

  useEffect(()=>{
    if(authLoading) return;
    if(!user){router.push('/');return;}
    getProfile(user.id).then(setProfile);
  },[user,authLoading]);

  const finalizePlan = async (sections: ParsedSection[], source: string) => {
    if(!user) return;
    setBusyMsg('⚔️ Forging your quest...');
    const name = planName.trim()||(source==='pdf'?'PDF Study Plan':'My Study Plan');
    const plan = await createStudyPlan(user.id, name, sections, source, isCollab);
    await addXP(user.id, 150, 'Created a study plan');
    await unlockAchievement(user.id, 'first_plan');
    router.push(`/plan/${plan.id}`);
  };

  const handlePdfFile = async (file: File) => {
    if(file.type!=='application/pdf'){setError('Please upload a valid PDF file.');return;}
    if(file.size>20*1024*1024){setError('PDF too large (max 20MB).');return;}
    setError(''); setBusy(true); setBusyMsg('📄 Reading PDF...');
    try {
      const fd=new FormData(); fd.append('file',file);
      setBusyMsg('🔍 Extracting structure...');
      const res=await fetch('/api/parse-pdf',{method:'POST',body:fd});
      const data=await res.json();
      if(!res.ok) throw new Error(data.error||'Failed to parse PDF');
      if(!data.sections?.length) throw new Error('No readable content found. Try the Type Topics option.');
      setPreview(data.sections); setBusy(false);
    } catch(e:unknown){ setError(e instanceof Error?e.message:'Could not process PDF.'); setBusy(false); }
  };

  const parseTypedText = (text: string): ParsedSection[] => {
    const lines=text.split('\n').map(l=>l.trim()).filter(l=>l.length>1);
    const sections: ParsedSection[]=[];
    let current: ParsedSection|null=null;
    const isHeader=(l:string)=>/^(chapter|unit|section|module|topic|week|day)\s*\d*[:.)\-]?/i.test(l)||/^#{1,3}\s/.test(l)||/^[A-Z].*:$/.test(l)||(/^[A-Z\d][A-Z\d\s&\-\/]{2,50}$/.test(l)&&l.length<60&&!l.includes(','));
    lines.forEach(l=>{
      const clean=l.replace(/^[-•*→>#\s]+/,'').replace(/:$/,'').trim();
      if(!clean) return;
      if(isHeader(l)){current={title:clean,topics:[]};sections.push(current);}
      else{if(!current){current={title:'Topics',topics:[]};sections.push(current);}current.topics.push(clean);}
    });
    const result=sections.filter(s=>s.topics.length>0);
    if(!result.length&&lines.length) return [{title:'Topics',topics:lines}];
    return result;
  };

  const handleSubmit=async()=>{
    if(!preview||!user) return;
    setBusy(true); setError('');
    try{await finalizePlan(preview,mode);}catch(e:unknown){setError(e instanceof Error?e.message:'Could not create plan.');setBusy(false);}
  };

  if(authLoading||!profile) return <div className="min-h-screen bg-gradient-to-b from-sky-400 to-emerald-400 flex items-center justify-center text-7xl">🦊</div>;

  return (
    <div className="min-h-screen bg-gradient-to-b from-sky-400 via-emerald-300 to-blue-400">
      <Navbar user={profile}/>
      {busy&&(
        <div className="fixed inset-0 bg-black/80 z-50 flex flex-col items-center justify-center gap-4 backdrop-blur">
          <motion.div animate={{y:[0,-16,0],rotate:[0,15,-15,0]}} transition={{duration:1.2,repeat:Infinity}} className="text-7xl">⚙️</motion.div>
          <p className="font-black text-yellow-300 uppercase text-lg" style={{fontFamily:'Righteous'}}>{busyMsg}</p>
        </div>
      )}
      <div className="relative z-10 pt-24 max-w-2xl mx-auto px-4 pb-20">
        <button onClick={()=>preview?setPreview(null):router.push('/plans')}
          className="mb-5 px-3 py-1.5 rounded-md text-xs font-bold uppercase text-white bg-gradient-to-b from-gray-500 to-gray-700 border-2 border-gray-900 shadow-[0_4px_0_#111]" style={{fontFamily:'Righteous'}}>
          ← {preview?'BACK TO EDIT':'BACK'}
        </button>
        {preview?(
          <div className="card-retro p-6">
            <div className="flex items-center gap-3 mb-4"><span className="text-4xl">👁️</span><h2 className="font-black text-amber-900 uppercase text-lg" style={{fontFamily:'Righteous'}}>Preview Quest</h2></div>
            <label className="block text-xs font-black uppercase text-amber-900 mb-1.5" style={{fontFamily:'Righteous'}}>Quest Name</label>
            <input type="text" value={planName} onChange={e=>setPlanName(e.target.value)} placeholder={mode==='pdf'?'PDF Study Plan':'My Study Plan'} className="retro-input mb-4"/>
            <label className="flex items-center gap-3 mb-4 cursor-pointer">
              <div onClick={()=>setIsCollab(v=>!v)} className={`w-10 h-5 rounded-full border-2 transition relative ${isCollab?'bg-purple-500 border-purple-700':'bg-gray-300 border-gray-500'}`}>
                <div className={`absolute top-0.5 w-3.5 h-3.5 rounded-full bg-white border border-gray-400 transition-all ${isCollab?'left-5':'left-0.5'}`}/>
              </div>
              <span className="text-sm font-bold text-amber-900">🤝 Make Collaborative</span>
            </label>
            <div className="mb-4 p-3 rounded-xl bg-amber-50 border-2 border-amber-300 text-xs font-bold text-amber-800">
              ✅ {preview.reduce((a,s)=>a+s.topics.length,0)} topics in {preview.length} sections
            </div>
            <div className="space-y-3 max-h-64 overflow-y-auto mb-5">
              {preview.map((sec,i)=>(
                <div key={i}>
                  <div className="font-black text-amber-900 text-sm uppercase flex items-center gap-2 mb-1" style={{fontFamily:'Righteous'}}>📖 {sec.title}</div>
                  <div className="pl-4 space-y-1">
                    {sec.topics.slice(0,5).map((t,j)=><div key={j} className="flex items-start gap-2 text-xs text-amber-800 font-semibold"><span className="mt-0.5 w-4 h-4 rounded border-2 border-amber-400 bg-white flex-shrink-0"/>{t}</div>)}
                    {sec.topics.length>5&&<div className="text-xs text-amber-600 font-semibold pl-6">+{sec.topics.length-5} more...</div>}
                  </div>
                </div>
              ))}
            </div>
            {error&&<div className="mb-4 p-3 rounded-lg bg-red-200 border-2 border-red-500 text-red-800 text-sm font-bold">⚠️ {error}</div>}
            <motion.button onClick={handleSubmit} disabled={busy} whileHover={{scale:1.03}} whileTap={{scale:.97}} className="btn-game w-full text-base">⚔️ CREATE QUEST (+150 XP)</motion.button>
          </div>
        ):mode==='pdf'?(
          <div className="card-retro p-6">
            <div className="flex items-center gap-3 mb-5"><span className="text-4xl">📄</span><h2 className="font-black text-amber-900 uppercase text-lg" style={{fontFamily:'Righteous'}}>Upload PDF</h2></div>
            <input type="text" value={planName} onChange={e=>setPlanName(e.target.value)} placeholder="Quest name (optional)" className="retro-input mb-5"/>
            {error&&<div className="mb-4 p-3 rounded-lg bg-red-200 border-2 border-red-500 text-red-800 text-sm font-bold">⚠️ {error}</div>}
            <div onDragOver={e=>{e.preventDefault();setDragOver(true)}} onDragLeave={()=>setDragOver(false)}
              onDrop={e=>{e.preventDefault();setDragOver(false);const f=e.dataTransfer.files[0];if(f)handlePdfFile(f);}}
              className={`relative border-4 border-dashed rounded-2xl p-10 text-center cursor-pointer transition ${dragOver?'border-yellow-500 bg-yellow-50':'border-amber-600 bg-amber-50/50 hover:border-amber-400'}`}>
              <input type="file" accept=".pdf,application/pdf" onChange={e=>{const f=e.target.files?.[0];if(f)handlePdfFile(f);}} className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"/>
              <div className="text-5xl mb-3">📄</div>
              <p className="font-black text-amber-900 text-base mb-1">Drop PDF here or click to browse</p>
              <p className="text-sm text-amber-700 font-semibold">Chapters & topics auto-detected</p>
              <p className="text-xs text-amber-600 mt-1">Max 20MB · Text-based PDFs work best</p>
            </div>
          </div>
        ):(
          <div className="card-retro p-6">
            <div className="flex items-center gap-3 mb-5"><span className="text-4xl">✍️</span><h2 className="font-black text-amber-900 uppercase text-lg" style={{fontFamily:'Righteous'}}>Type Topics</h2></div>
            <input type="text" value={planName} onChange={e=>setPlanName(e.target.value)} placeholder="Quest name (optional)" className="retro-input mb-4"/>
            <label className="block text-xs font-black uppercase text-amber-900 mb-1.5" style={{fontFamily:'Righteous'}}>Paste Your Topics / Syllabus</label>
            <textarea value={textInput} onChange={e=>setTextInput(e.target.value)}
              placeholder={'Unit 1: Arrays\n- Array basics\n- Two pointers\n\nUnit 2: Linked Lists\n- Singly linked\n- Fast & slow pointers'} rows={10} className="retro-input mb-4"/>
            {error&&<div className="mb-4 p-3 rounded-lg bg-red-200 border-2 border-red-500 text-red-800 text-sm font-bold">⚠️ {error}</div>}
            <motion.button onClick={()=>{if(!textInput.trim()){setError('Please paste some topics first.');return;}setError('');const s=parseTypedText(textInput);if(!s.length){setError('Could not detect topics.');return;}setPreview(s);}}
              disabled={!textInput.trim()} whileHover={{scale:1.02}} className="btn-game w-full disabled:opacity-50">👁️ PREVIEW QUEST</motion.button>
          </div>
        )}
      </div>
    </div>
  );
}
export default function CreatePlanPage() {
  return <Suspense fallback={<div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-sky-400 to-emerald-400 text-7xl">🦊</div>}><CreateInner/></Suspense>;
}
