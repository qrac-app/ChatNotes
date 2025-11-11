import z from "zod";

export const envSchema = z.object({
	VITE_CONVEX_URL: z.url(),
	VITE_CONVEX_SITE_URL: z.url(),
	ALCHEMY_PASSWORD: z.string(),
	ENVIRONMENT: z.enum(["development", "production"]).default("development"),
});

export const env = envSchema.parse(process.env);
