import { z } from "zod";

export const envSchema = z.object({
	SITE_URL: z.url(),
	CONVEX_SITE_URL: z.url().optional(),
});

export const env = envSchema.parse(process.env);
