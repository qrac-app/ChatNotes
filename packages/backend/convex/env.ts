import { z } from "zod";

export const envSchema = z.object({
	SITE_URL: z.url(),
	CONVEX_SITE_URL: z.url().optional(),
	GOOGLE_CLIENT_ID: z.string().optional(),
	GOOGLE_CLIENT_SECRET: z.string().optional(),
	RESEND_API_KEY: z.string(),
});

export const env = envSchema.parse(process.env);
console.log("env", env);
