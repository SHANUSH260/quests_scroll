'use client';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import type { User } from '@supabase/supabase-js';
export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => { setUser(data.session?.user ?? null); setLoading(false); });
    const { data: l } = supabase.auth.onAuthStateChange((_e, s) => { setUser(s?.user ?? null); setLoading(false); });
    return () => l.subscription.unsubscribe();
  }, []);
  return { user, loading };
}
