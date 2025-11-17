import z from "zod";

export const envSchema = z
	.object({
		VITE_CONVEX_URL: z.url(),
		VITE_CONVEX_SITE_URL: z.url(),
		ALCHEMY_PASSWORD: z.string(),
		ENVIRONMENT: z.enum(["development", "production"]).default("development"),
		CLOUDFLARE_API_TOKEN: z.string().optional(),
		CLOUDFLARE_ACCOUNT_ID: z.string().optional(),
		VITE_SENTRY_DSN: z.url(),
		SENTRY_DSN: z.url(),
	})
	.refine(
		(data) => {
			// In production mode, we need to have a CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID
			if (data.ENVIRONMENT === "production") {
				return (
					data.CLOUDFLARE_API_TOKEN &&
					data.CLOUDFLARE_ACCOUNT_ID &&
					data.ALCHEMY_PASSWORD
				);
			}
			return true;
		},
		{
			path: [
				"CLOUDFLARE_API_TOKEN",
				"CLOUDFLARE_ACCOUNT_ID",
				"ALCHEMY_PASSWORD",
			],
			error:
				"In production mode, we need to have a CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID and ALCHEMY_PASSWORD",
		},
	);

export const env = envSchema.parse(process.env);
