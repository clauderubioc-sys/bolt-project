import { createClient } from '@supabase/supabase-js';
import Constants from 'expo-constants';
import 'react-native-url-polyfill/auto';

const supabaseUrl = Constants.expoConfig?.extra?.supabaseUrl || 'https://xqxqveaycglmeclxxqqb.supabase.co';
const supabaseAnonKey = Constants.expoConfig?.extra?.supabaseAnonKey || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhxeHF2ZWF5Y2dsbWVjbHh4cXFiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjI1NzM1ODEsImV4cCI6MjA3ODE0OTU4MX0.Vq-7xXl4kcN22gYYn_UMb7e-vYHdCAHYTsKpTfxhEcY';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type Investment = {
  id: string;
  day: number;
  month: number;
  year: number;
  investment: number;
  reference: string;
  duration: number;
  status: string;
  refund: number;
  interest: number;
  created_at: string;
};
