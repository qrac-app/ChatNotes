import { v } from "convex/values";
import { query } from "./_generated/server";
import { authComponent } from "./auth";

/**
 * Get user info by ID (from Better Auth)
 * Note: Better Auth stores user data, we'll fetch it from the session/user table
 */
export const getById = query({
	args: {
		userId: v.string(),
	},
	returns: v.union(
		v.object({
			id: v.string(),
			name: v.union(v.string(), v.null()),
			email: v.union(v.string(), v.null()),
			image: v.union(v.string(), v.null()),
		}),
		v.null(),
	),
	handler: async (ctx, args) => {
		try {
			// Try to get user from Better Auth
			// Better Auth stores users in the betterAuth component
			// const user = await authComponent.getUserById(ctx, args.userId);
			const user = await authComponent.getAnyUserById(ctx, args.userId);
			if (!user) {
				return null;
			}

			return {
				id: user._id,
				name: user.name ?? null,
				email: user.email ?? null,
				image: user.image ?? null,
			};
		} catch {
			return null;
		}
	},
});
