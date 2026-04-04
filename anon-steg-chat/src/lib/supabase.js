import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://ggzdgtivrvhjplxztxnr.supabase.co';
const supabaseAnonKey = 'sb_publishable_f7QDuIbm3QSkE4TOBptDGw_pZcXqHmH';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);