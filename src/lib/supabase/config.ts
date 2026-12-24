// Both values are public identifiers. Authorization is enforced by Supabase RLS.
// Override them with NEXT_PUBLIC_* variables when deploying to another project.
export const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL || "https://zmcyyuarqaoyjcyodvxi.supabase.co";
export const SUPABASE_PUBLISHABLE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "sb_publishable_9ATpA4WdBVjnxXptV_B0wQ_5Et6LU7n";
