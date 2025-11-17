import { v } from "convex/values";
import { internalMutation, internalQuery } from "./_generated/server";

/**
 * Generate a unique 8-character alphanumeric code (A-Z, 0-9)
 */
function generateJoinCode(): string {
	const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
	let code = "";
	for (let i = 0; i < 8; i++) {
		code += chars.charAt(Math.floor(Math.random() * chars.length));
	}
	return code;
}

/**
 * Internal mutation to create a group/channel
 * This is called from the action after validation
 */
export const createInternal = internalMutation({
	args: {
		name: v.string(),
		description: v.optional(v.string()),
		type: v.optional(v.union(v.literal("group"), v.literal("channel"))),
		isPrivate: v.optional(v.boolean()),
		ownerId: v.string(),
	},
	handler: async (ctx, args) => {
		// Generate a unique join code
		let joinCode = generateJoinCode();
		let attempts = 0;
		const maxAttempts = 10;

		while (attempts < maxAttempts) {
			const existing = await ctx.db
				.query("groups")
				.withIndex("by_joinCode", (q) => q.eq("joinCode", joinCode))
				.first();

			if (!existing) {
				break;
			}

			joinCode = generateJoinCode();
			attempts++;
		}

		if (attempts === maxAttempts) {
			throw new Error("Failed to generate unique join code. Please try again.");
		}

		const now = Date.now();
		const groupId = await ctx.db.insert("groups", {
			name: args.name,
			description: args.description,
			type: args.type ?? "group",
			ownerId: args.ownerId,
			joinCode,
			createdAt: now,
			updatedAt: now,
			isPrivate: args.isPrivate ?? true,
			allowMessageHistory: true,
			messageCount: 0,
		});

		// Add creator as owner member
		await ctx.db.insert("channelMembers", {
			channelId: groupId,
			userId: args.ownerId,
			role: "owner",
			joinedAt: now,
		});

		return await ctx.db.get(groupId);
	},
});

/**
 * Internal query to get a group
 */
export const getGroup = internalQuery({
	args: {
		groupId: v.id("groups"),
	},
	handler: async (ctx, args) => {
		return await ctx.db.get(args.groupId);
	},
});

/**
 * Internal mutation to delete a channel
 */
export const deleteChannelInternal = internalMutation({
	args: {
		groupId: v.id("groups"),
	},
	handler: async (ctx, args) => {
		const now = Date.now();
		await ctx.db.patch(args.groupId, {
			deletedAt: now,
			updatedAt: now,
		});

		return { success: true };
	},
});
