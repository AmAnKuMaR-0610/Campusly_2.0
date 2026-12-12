import "dotenv/config";
import { z } from "zod";

const schema = z.object({
  PORT: z.coerce.number().default(5000),
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  JWT_SECRET: z.string().min(16, "JWT_SECRET must be at least 16 characters"),
  CLIENT_URL: z.string().default("http://localhost:5173"),
  SUPABASE_URL: z.union([z.url(), z.literal("")]).optional(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().optional(),
  SUPABASE_POSTERS_BUCKET: z.string().default("campusly-posters"),
  SUPABASE_CERTS_BUCKET: z.string().default("campusly-certificates"),
}).refine((v) => Boolean(v.SUPABASE_URL) === Boolean(v.SUPABASE_SERVICE_ROLE_KEY), {
  path: ["SUPABASE_URL"], message: "Configure both Supabase storage credentials or leave both blank",
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  console.error("Invalid environment variables:", parsed.error.flatten().fieldErrors);
  process.exit(1);
}
export const env = parsed.data;
