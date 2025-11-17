import { v } from "convex/values";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { action, mutation, query } from "./_generated/server";

const CHANNEL_FEATURE_ID = "max_channels_for_users";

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
 * Get all groups where user is a member
 */
export const list = query({
	args: {},
	handler: async (ctx) => {
		const identity = await ctx.auth.getUserIdentity();
		if (!identity) {
			return null;
		}

		// Get all channels where user is a member
		const memberships = await ctx.db
			.query("channelMembers")
			.withIndex("by_userId", (q) => q.eq("userId", identity.subject))
			.collect();

		// Get the full channel details for each membership
		const groups = await Promise.all(
			memberships.map(async (membership) => {
				return await ctx.db.get(membership.channelId);
			}),
		);

		// Filter out any null values (deleted channels) and soft-deleted channels, then sort by most recent
		return groups
			.filter((g): g is NonNullable<typeof g> => g !== null && !g.deletedAt)
			.sort((a, b) => b.updatedAt - a.updatedAt);
	},
});

/**
 * Get a group by ID (only if user is a member)
 */
export const getById = query({
	args: {
		groupId: v.id("groups"),
	},
	handler: async (ctx, args) => {
		const identity = await ctx.auth.getUserIdentity();
		if (!identity) {
			return null;
		}

		// Check if user is a member
		const membership = await ctx.db
			.query("channelMembers")
			.withIndex("by_channelId_userId", (q) =>
				q.eq("channelId", args.groupId).eq("userId", identity.subject),
			)
			.first();

		if (!membership) {
			return null;
		}

		const group = await ctx.db.get(args.groupId);

		// Don't return deleted channels
		if (group?.deletedAt) {
			return null;
		}

		return group;
	},
});

/**
 * Get groups by owner
 */
export const getByOwner = query({
	args: {},
	handler: async (ctx) => {
		const identity = await ctx.auth.getUserIdentity();
		if (!identity) {
			return null;
		}

		return await ctx.db
			.query("groups")
			.withIndex("by_ownerId", (q) => q.eq("ownerId", identity.subject))
			.collect();
	},
});

/**
 * Create a new group/channel
 * This is an action because it needs to call Autumn's check which uses fetch()
 */
export const create = action({
	args: {
		name: v.string(),
		description: v.optional(v.string()),
		type: v.optional(v.union(v.literal("group"), v.literal("channel"))),
		isPrivate: v.optional(v.boolean()),
	},
	handler: async (ctx, args): Promise<{ _id: Id<"groups"> }> => {
		try {
			const identity = await ctx.auth.getUserIdentity();
			if (!identity) {
				throw new Error("Not authenticated");
			}

			// Check channel limit using Autumn action
			let checkResult: { allowed: boolean; unlimited: boolean; data?: unknown };
			try {
				checkResult = await ctx.runAction(internal.autumnActions.checkFeature, {
					featureId: CHANNEL_FEATURE_ID,
				});
				console.log("[groups.create] Channel limit check result:", {
					userId: identity.subject,
					allowed: checkResult.allowed,
					unlimited: checkResult.unlimited,
				});
			} catch (error) {
				console.error("[groups.create] Failed to check channel limit:", {
					userId: identity.subject,
					error: error instanceof Error ? error.message : String(error),
				});
				throw new Error(
					`Unable to verify channel limit: ${error instanceof Error ? error.message : "Service unavailable"}`,
				);
			}

			if (!checkResult.allowed && !checkResult.unlimited) {
				throw new Error(
					"Channel limit reached. Upgrade to Pro to create unlimited channels.",
				);
			}

			// Create the channel using internal mutation
			const newChannel = await ctx.runMutation(
				internal.groupsInternal.createInternal,
				{
					name: args.name,
					description: args.description,
					type: args.type,
					isPrivate: args.isPrivate,
					ownerId: identity.subject,
				},
			);

			if (!newChannel) {
				throw new Error("Failed to create channel: No channel data returned");
			}

			// Track the usage in Autumn to decrement credits
			try {
				await ctx.runAction(internal.autumnActions.trackFeatureUsage, {
					featureId: CHANNEL_FEATURE_ID,
					value: 1,
				});
			} catch (error) {
				console.error(
					"[groups.create] Error tracking feature usage in Autumn:",
					{
						userId: identity.subject,
						channelId: newChannel._id,
						error: error instanceof Error ? error.message : String(error),
					},
				);
				// Don't fail the channel creation if tracking fails
			}

			console.log("[groups.create] Channel created successfully:", {
				userId: identity.subject,
				channelId: newChannel._id,
				channelName: args.name,
			});

			return { _id: newChannel._id };
		} catch (error) {
			// Log the full error for debugging
			console.error("[groups.create] Error:", {
				userId: (await ctx.auth.getUserIdentity())?.subject,
				channelName: args.name,
				error: error instanceof Error ? error.message : String(error),
				stack: error instanceof Error ? error.stack : undefined,
			});
			// Re-throw the original error to preserve the message
			throw error;
		}
	},
});

/**
 * Update a group/channel
 */
export const update = mutation({
	args: {
		groupId: v.id("groups"),
		name: v.optional(v.string()),
		description: v.optional(v.string()),
		isPrivate: v.optional(v.boolean()),
	},
	handler: async (ctx, args) => {
		const identity = await ctx.auth.getUserIdentity();
		if (!identity) {
			throw new Error("Not authenticated");
		}

		const group = await ctx.db.get(args.groupId);
		if (!group) {
			throw new Error("Group not found");
		}

		// Check if user has permission to update (owner or admin)
		const membership = await ctx.db
			.query("channelMembers")
			.withIndex("by_channelId_userId", (q) =>
				q.eq("channelId", args.groupId).eq("userId", identity.subject),
			)
			.first();

		if (!membership) {
			throw new Error("Not a member of this channel");
		}

		if (membership.role !== "owner" && membership.role !== "admin") {
			throw new Error("Only owners and admins can update channel settings");
		}

		const now = Date.now();
		const updates: {
			name?: string;
			description?: string;
			isPrivate?: boolean;
			updatedAt: number;
		} = {
			updatedAt: now,
		};

		if (args.name !== undefined) {
			updates.name = args.name;
		}

		if (args.description !== undefined) {
			updates.description = args.description;
		}

		if (args.isPrivate !== undefined) {
			updates.isPrivate = args.isPrivate;
		}

		await ctx.db.patch(args.groupId, updates);

		return await ctx.db.get(args.groupId);
	},
});

/**
 * Regenerate join code for a channel (owner only)
 */
export const regenerateJoinCode = mutation({
	args: {
		groupId: v.id("groups"),
	},
	handler: async (ctx, args) => {
		const identity = await ctx.auth.getUserIdentity();
		if (!identity) {
			throw new Error("Not authenticated");
		}

		const group = await ctx.db.get(args.groupId);
		if (!group) {
			throw new Error("Group not found");
		}

		// Only owner can regenerate join code
		if (group.ownerId !== identity.subject) {
			throw new Error("Only the channel owner can regenerate the join code");
		}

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

		// Update the group with new join code
		await ctx.db.patch(args.groupId, {
			joinCode,
			updatedAt: Date.now(),
		});

		return await ctx.db.get(args.groupId);
	},
});

/**
 * Delete a channel (soft delete - owner only)
 * Messages are not deleted, they will be cleaned up later
 * This is an action because it needs to refund Autumn credits
 */
export const deleteChannel = action({
	args: {
		groupId: v.id("groups"),
	},
	handler: async (ctx, args): Promise<{ success: boolean }> => {
		const identity = await ctx.auth.getUserIdentity();
		if (!identity) {
			throw new Error("Not authenticated");
		}

		// Get group through a query since we're in an action
		const group = await ctx.runQuery(internal.groupsInternal.getGroup, {
			groupId: args.groupId,
		});

		if (!group) {
			throw new Error("Channel not found");
		}

		// Only owner can delete the channel
		if (group.ownerId !== identity.subject) {
			throw new Error("Only the channel owner can delete the channel");
		}

		// Check if already deleted
		if (group.deletedAt) {
			throw new Error("Channel is already deleted");
		}

		// Soft delete using internal mutation
		await ctx.runMutation(internal.groupsInternal.deleteChannelInternal, {
			groupId: args.groupId,
		});

		// Cancel the usage in Autumn to refund credits
		try {
			await ctx.runAction(internal.autumnActions.cancelFeatureUsage, {
				featureId: CHANNEL_FEATURE_ID,
				value: 1,
			});
		} catch (error) {
			console.error("Error canceling feature usage in Autumn:", error);
			// Don't fail the channel deletion if canceling fails
		}

		return { success: true };
	},
});
