import { z } from "zod";

export const envSchema = z.object({
	SITE_URL: z.url(),
	CONVEX_SITE_URL: z.url().optional(),
	GOOGLE_CLIENT_ID: z.string().optional(),
	GOOGLE_CLIENT_SECRET: z.string().optional(),
});

export const env = envSchema.parse(process.env);
