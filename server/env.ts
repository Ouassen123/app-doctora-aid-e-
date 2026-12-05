function required(name: string, value: string | undefined): string {
  if (!value) {
    throw new Error(`Missing environment variable: ${name}`);
  }

  return value;
}

// Les variables NEXT_PUBLIC_* doivent être lues par accès littéral
// (process.env.NEXT_PUBLIC_X) pour être inlinées dans le bundle client.
export const appEnv = {
  supabaseUrl: () => required("NEXT_PUBLIC_SUPABASE_URL", process.env.NEXT_PUBLIC_SUPABASE_URL),
  supabaseAnonKey: () => required("NEXT_PUBLIC_SUPABASE_ANON_KEY", process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
  supabaseServiceRoleKey: () => required("SUPABASE_SERVICE_ROLE_KEY", process.env.SUPABASE_SERVICE_ROLE_KEY),
  siteUrl: () => process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  contactEmail: () => process.env.CONTACT_EMAIL ?? "doctoral-hub@example.com",
  semanticScholarApiKey: () => process.env.SEMANTIC_SCHOLAR_API_KEY,
};
