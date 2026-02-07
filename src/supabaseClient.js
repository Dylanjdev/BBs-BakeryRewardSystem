import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://qxmkmfooihvfopnrmfqi.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InF4bWttZm9vaWh2Zm9wbnJtZnFpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzA0MzIyMjYsImV4cCI6MjA4NjAwODIyNn0.Q9ygOTSh7AyIdhKl1cuSSly_kyjA71EKapoexLyMXnE';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
