import z from "zod";

export const envSchema = z.object({
	VITE_CONVEX_URL: z.url(),
	VITE_CONVEX_SITE_URL: z.url(),
	ALCHEMY_PASSWORD: z.string(),
	ENVIRONMENT: z.enum(["development", "production"]).default("development"),
	CLOUDFLARE_API_TOKEN: z.string().optional(),
	CLOUDFLARE_ACCOUNT_ID: z.string().optional(),
});

export const env = envSchema.parse(process.env);
