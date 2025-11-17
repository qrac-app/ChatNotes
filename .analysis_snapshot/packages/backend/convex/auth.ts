import { createClient, type GenericCtx } from "@convex-dev/better-auth";
import { convex } from "@convex-dev/better-auth/plugins";
import { EmailClient } from "@tanstack-convex-hackaton/email/client";
import { EMAIL_TEMPLATE_VALUES } from "@tanstack-convex-hackaton/email/templates";
import { betterAuth } from "better-auth";
import { lastLoginMethod } from "better-auth/plugins";
import { v } from "convex/values";
import { components } from "./_generated/api";
import type { DataModel } from "./_generated/dataModel";
import { query } from "./_generated/server";

const siteUrl = process.env.SITE_URL ?? "";

export const authComponent = createClient<DataModel>(components.betterAuth);

function createAuth(
	ctx: GenericCtx<DataModel>,
	{ optionsOnly }: { optionsOnly?: boolean } = { optionsOnly: false },
) {
	const googleEnabled =
		!!process.env.GOOGLE_CLIENT_ID && !!process.env.GOOGLE_CLIENT_SECRET;

	return betterAuth({
		logger: {
			disabled: optionsOnly,
		},
		baseURL: siteUrl,
		trustedOrigins: [siteUrl],
		database: authComponent.adapter(ctx),
		emailAndPassword: {
			enabled: true,
			requireEmailVerification: true,
		},
		emailVerification: {
			sendVerificationEmail: async ({ user, url }) => {
				try {
					const resendApiKey = process.env.RESEND_API_KEY ?? "";
					const defaultFrom = "ChatNotes <noreply@updates.niway.dev>";

					const emailClient = new EmailClient(resendApiKey, defaultFrom);

					await emailClient.sendEmail(
						EMAIL_TEMPLATE_VALUES.VERIFY_EMAIL,
						[user.email],
						"ChatNotes: Verify your email address",
						{ url },
					);
				} catch (error) {
					console.error("Error sending verification email", error);
				}
			},
			sendOnSignIn: true,
			autoSignInAfterVerification: true,
		},
		...(googleEnabled && {
			socialProviders: {
				google: {
					clientId: process.env.GOOGLE_CLIENT_ID ?? "",
					clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
					enabled: true,
				},
			},
		}),
		plugins: [convex(), lastLoginMethod()],
	});
}

export { createAuth };

export const getCurrentUser = query({
	args: {},
	returns: v.any(),
	handler: async (ctx) => authComponent.getAuthUser(ctx),
});

export const getCurrentUserId = query({
	args: {},
	returns: v.union(v.string(), v.null()),
	handler: async (ctx) => {
		const identity = await ctx.auth.getUserIdentity();
		return identity?.subject ?? null;
	},
});
