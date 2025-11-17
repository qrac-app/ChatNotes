import { v } from "convex/values";
import { internalMutation, internalQuery } from "./_generated/server";

/**
 * Internal query to get a join request with related data
 */
export const getJoinRequest = internalQuery({
	args: {
		requestId: v.id("joinRequests"),
	},
	handler: async (ctx, args) => {
		const request = await ctx.db.get(args.requestId);
		if (!request) {
			return null;
		}

		const channel = await ctx.db.get(request.channelId);
		return {
			request,
			channel,
		};
	},
});

/**
 * Internal query to check user membership
 */
export const checkMembership = internalQuery({
	args: {
		channelId: v.id("groups"),
		userId: v.string(),
	},
	handler: async (ctx, args) => {
		return await ctx.db
			.query("channelMembers")
			.withIndex("by_channelId_userId", (q) =>
				q.eq("channelId", args.channelId).eq("userId", args.userId),
			)
			.first();
	},
});

/**
 * Internal mutation to approve a join request
 */
export const approveRequestInternal = internalMutation({
	args: {
		requestId: v.id("joinRequests"),
		channelId: v.id("groups"),
		userId: v.string(),
		respondedBy: v.string(),
	},
	handler: async (ctx, args) => {
		// Check if user is already a member (edge case)
		const existingMembership = await ctx.db
			.query("channelMembers")
			.withIndex("by_channelId_userId", (q) =>
				q.eq("channelId", args.channelId).eq("userId", args.userId),
			)
			.first();

		if (existingMembership) {
			// Update request status but don't add duplicate membership
			await ctx.db.patch(args.requestId, {
				status: "approved",
				respondedAt: Date.now(),
				respondedBy: args.respondedBy,
			});
			return { success: true, message: "User is already a member" };
		}

		// Add user as a member
		await ctx.db.insert("channelMembers", {
			channelId: args.channelId,
			userId: args.userId,
			role: "member",
			joinedAt: Date.now(),
		});

		// Update request status
		await ctx.db.patch(args.requestId, {
			status: "approved",
			respondedAt: Date.now(),
			respondedBy: args.respondedBy,
		});

		return { success: true };
	},
});
