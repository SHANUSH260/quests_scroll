'use client';
import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { getChatMessages, sendChatMessage, subscribeToChatMessages } from '@/lib/supabase';
import { ChatMessage } from '@/types';

export default function ChatModal({myId,otherId,otherName,onClose}:{myId:string;otherId:string;otherName:string;onClose:()=>void}) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(()=>{
    let unsub: (()=>void)|undefined;
    (async()=>{
      const msgs=await getChatMessages(myId,otherId); setMessages(msgs); setLoading(false);
      unsub=subscribeToChatMessages(myId,otherId,msg=>{setMessages(p=>{if(p.some(m=>m.id===msg.id)) return p;return [...p,msg];});});
    })();
    return ()=>unsub?.();
  },[myId,otherId]);

  useEffect(()=>{if(scrollRef.current) scrollRef.current.scrollTop=scrollRef.current.scrollHeight;},[messages]);

  const handleSend=async()=>{
    const text=input.trim(); if(!text||sending) return;
    setSending(true); setInput('');
    try{
      await sendChatMessage(myId,otherId,text);
      setMessages(p=>[...p,{id:`opt-${Date.now()}`,sender_id:myId,recipient_id:otherId,text,created_at:new Date().toISOString()}]);
    }finally{setSending(false);}
  };

  return (
    <div className="fixed inset-0 bg-black/75 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 backdrop-blur-sm" onClick={e=>{if(e.target===e.currentTarget)onClose();}}>
      <motion.div initial={{opacity:0,y:40}} animate={{opacity:1,y:0}} exit={{opacity:0,y:40}} className="card-retro p-0 w-full sm:max-w-md overflow-hidden sm:rounded-2xl rounded-t-2xl rounded-b-none" style={{maxHeight:'85vh'}}>
        <div className="bg-gradient-to-r from-amber-700 to-amber-900 px-4 py-3 flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-yellow-400 to-orange-500 border-2 border-amber-300 flex items-center justify-center font-black text-amber-900">{otherName[0]?.toUpperCase()}</div>
          <div className="flex-1"><div className="font-black text-yellow-200 text-sm uppercase" style={{fontFamily:'Righteous'}}>{otherName}</div><div className="text-xs text-yellow-400">💬 Direct Message</div></div>
          <button onClick={onClose} className="bg-red-600 border-2 border-red-800 rounded-lg text-white text-xs font-bold px-2.5 py-1">✕</button>
        </div>
        <div ref={scrollRef} className="overflow-y-auto p-4 flex flex-col gap-2 bg-amber-50/30" style={{height:'320px'}}>
          {loading?<p className="text-center text-amber-700 text-sm m-auto font-bold">⏳ Loading...</p>:
           messages.length===0?<div className="text-center m-auto"><div className="text-4xl mb-2">⚔️</div><p className="text-amber-700 text-sm font-bold">Say hello!</p></div>:
           messages.map(m=>(
            <div key={m.id} className={`flex flex-col ${m.sender_id===myId?'items-end':'items-start'}`}>
              <div className={`max-w-[78%] px-3 py-2 rounded-2xl text-sm font-semibold shadow-sm ${m.sender_id===myId?'bg-gradient-to-br from-yellow-400 to-orange-400 border-2 border-amber-600 text-amber-950 rounded-br-sm':'bg-white border-2 border-amber-300 text-amber-900 rounded-bl-sm'}`}>{m.text}</div>
              <span className="text-[10px] text-amber-500 mt-0.5 px-1">{new Date(m.created_at).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})}</span>
            </div>
          ))}
        </div>
        <div className="p-3 border-t-2 border-amber-200 bg-amber-50 flex gap-2">
          <input type="text" value={input} onChange={e=>setInput(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();handleSend();}}} placeholder="Type a message..." maxLength={500} className="retro-input flex-1 text-sm py-2"/>
          <button onClick={handleSend} disabled={sending||!input.trim()} className="btn-game btn-game-sm disabled:opacity-50">{sending?'...':'SEND'}</button>
        </div>
      </motion.div>
    </div>
  );
}
