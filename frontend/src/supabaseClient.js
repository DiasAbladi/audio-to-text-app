// frontend/src/supabaseClient.js
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://mcgwgrqwcblbsaknupwm.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_dsGvPFEjyQAbaxj-KXGhow_sJ11MYmt'; // eyJ... деп басталады

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);