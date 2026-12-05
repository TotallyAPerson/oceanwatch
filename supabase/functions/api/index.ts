// Entry point for `supabase functions deploy api` from this repository.
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
import { start } from "./app.ts";

start(createClient);
