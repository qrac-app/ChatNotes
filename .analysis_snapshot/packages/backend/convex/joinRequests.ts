import { v } from "convex/values";
import { internal } from "./_generated/api";
import { action, mutation, query } from "./_generated/server";

const CHANNEL_FEATURE_ID = "max_channels_for_users";

/**
 * Request to join a channel by entering its join code
 */
export const requestToJoin = mutation({
	args: {
		joinCode: v.string(),
	},
	handler: async (ctx, args) => {
		const identity = await ctx.auth.getUserIdentity();
		if (!identity) {
			throw new Error("Not authenticated");
		}

		// Find channel by join code
		const channel = await ctx.db
			.query("groups")
			.withIndex("by_joinCode", (q) => q.eq("joinCode", args.joinCode))
			.first();

		// Don't reveal if channel exists or not (security through obscurity)
		// Return success even if channel doesn't exist
		if (!channel) {
			return {
				requestId: null,
				channelName: null,
				success: true,
			};
		}

		// Check if user is already a member
		const existingMembership = await ctx.db
			.query("channelMembers")
			.withIndex("by_channelId_userId", (q) =>
				q.eq("channelId", channel._id).eq("userId", identity.subject),
			)
			.first();

		if (existingMembership) {
			throw new Error("You are already a member of this channel");
		}

		// Check if user already has a pending request
		const existingRequest = await ctx.db
			.query("joinRequests")
			.withIndex("by_channelId_userId", (q) =>
				q.eq("channelId", channel._id).eq("userId", identity.subject),
			)
			.first();

		if (existingRequest) {
			if (existingRequest.status === "pending") {
				throw new Error("You already have a pending request for this channel");
			}
			if (existingRequest.status === "rejected") {
				throw new Error("Your request to join this channel was rejected");
			}
		}

		// Create the join request
		const requestId = await ctx.db.insert("joinRequests", {
			channelId: channel._id,
			userId: identity.subject,
			status: "pending",
			requestedAt: Date.now(),
		});

		return {
			requestId,
			channelName: channel.name,
			success: true,
		};
	},
});

/**
 * Approve a join request (owner/admin only)
 * This is an action because it needs to track Autumn usage
 */
export const approveRequest = action({
	args: {
		requestId: v.id("joinRequests"),
	},
	handler: async (ctx, args): Promise<{ success: boolean }> => {
		const identity = await ctx.auth.getUserIdentity();
		if (!identity) {
			throw new Error("Not authenticated");
		}

		// Get the request and channel data through internal query
		const data = await ctx.runQuery(
			internal.joinRequestsInternal.getJoinRequest,
			{
				requestId: args.requestId,
			},
		);

		if (!data || !data.request) {
			throw new Error("Request not found");
		}

		const { request, channel } = data;

		if (request.status !== "pending") {
			throw new Error("Request has already been processed");
		}

		if (!channel) {
			throw new Error("Channel not found");
		}

		// Check if current user has permission (owner or admin)
		const currentUserMembership = await ctx.runQuery(
			internal.joinRequestsInternal.checkMembership,
			{
				channelId: request.channelId,
				userId: identity.subject,
			},
		);

		if (!currentUserMembership) {
			throw new Error("You are not a member of this channel");
		}

		if (
			currentUserMembership.role !== "owner" &&
			currentUserMembership.role !== "admin"
		) {
			throw new Error("Only channel owners and admins can approve requests");
		}

		// Approve request and add member using internal mutation
		const result = await ctx.runMutation(
			internal.joinRequestsInternal.approveRequestInternal,
			{
				requestId: args.requestId,
				channelId: request.channelId,
				userId: request.userId,
				respondedBy: identity.subject,
			},
		);

		// Track usage in Autumn to decrement credits for the user being added
		try {
			await ctx.runAction(internal.autumnActions.trackFeatureUsage, {
				featureId: CHANNEL_FEATURE_ID,
				value: 1,
			});
		} catch (error) {
			console.error("Error tracking feature usage in Autumn:", error);
			// Don't fail the approval if tracking fails
		}

		return result;
	},
});

/**
 * Reject a join request (owner/admin only)
 */
export const rejectRequest = mutation({
	args: {
		requestId: v.id("joinRequests"),
	},
	handler: async (ctx, args) => {
		const identity = await ctx.auth.getUserIdentity();
		if (!identity) {
			throw new Error("Not authenticated");
		}

		// Get the request
		const request = await ctx.db.get(args.requestId);
		if (!request) {
			throw new Error("Request not found");
		}

		if (request.status !== "pending") {
			throw new Error("Request has already been processed");
		}

		// Get the channel
		const channel = await ctx.db.get(request.channelId);
		if (!channel) {
			throw new Error("Channel not found");
		}

		// Check if current user has permission (owner or admin)
		const currentUserMembership = await ctx.db
			.query("channelMembers")
			.withIndex("by_channelId_userId", (q) =>
				q.eq("channelId", request.channelId).eq("userId", identity.subject),
			)
			.first();

		if (!currentUserMembership) {
			throw new Error("You are not a member of this channel");
		}

		if (
			currentUserMembership.role !== "owner" &&
			currentUserMembership.role !== "admin"
		) {
			throw new Error("Only channel owners and admins can reject requests");
		}

		// Update request status
		await ctx.db.patch(args.requestId, {
			status: "rejected",
			respondedAt: Date.now(),
			respondedBy: identity.subject,
		});

		return { success: true };
	},
});

/**
 * Get all pending join requests for a channel (owner/admin only)
 */
export const listPendingByChannel = query({
	args: {
		channelId: v.id("groups"),
	},
	handler: async (ctx, args) => {
		const identity = await ctx.auth.getUserIdentity();
		if (!identity) {
			return null;
		}

		// Check if user has permission to view requests
		const membership = await ctx.db
			.query("channelMembers")
			.withIndex("by_channelId_userId", (q) =>
				q.eq("channelId", args.channelId).eq("userId", identity.subject),
			)
			.first();

		if (!membership) {
			return null;
		}

		if (membership.role !== "owner" && membership.role !== "admin") {
			return null;
		}

		// Get all pending requests
		const requests = await ctx.db
			.query("joinRequests")
			.withIndex("by_channelId_status", (q) =>
				q.eq("channelId", args.channelId).eq("status", "pending"),
			)
			.order("desc")
			.collect();

		// Get profile information for each request
		const requestsWithProfiles = await Promise.all(
			requests.map(async (request) => {
				const profile = await ctx.db
					.query("profiles")
					.withIndex("by_userId", (q) => q.eq("userId", request.userId))
					.first();

				return {
					...request,
					profile: profile
						? {
								_id: profile._id,
								name: profile.name,
								username: profile.username,
								imageUrl: profile.imageUrl,
							}
						: null,
				};
			}),
		);

		return requestsWithProfiles;
	},
});

/**
 * Get current user's pending request for a specific channel
 */
export const getMyPendingRequest = query({
	args: {
		channelId: v.id("groups"),
	},
	handler: async (ctx, args) => {
		const identity = await ctx.auth.getUserIdentity();
		if (!identity) {
			return null;
		}

		const request = await ctx.db
			.query("joinRequests")
			.withIndex("by_channelId_userId", (q) =>
				q.eq("channelId", args.channelId).eq("userId", identity.subject),
			)
			.filter((q) => q.eq(q.field("status"), "pending"))
			.first();

		return request;
	},
});

/**
 * Get all pending join requests for channels user owns/admins
 */
export const listMyPendingRequests = query({
	args: {},
	handler: async (ctx) => {
		const identity = await ctx.auth.getUserIdentity();
		if (!identity) {
			return null;
		}

		// Get all channels where user is owner or admin
		const memberships = await ctx.db
			.query("channelMembers")
			.withIndex("by_userId", (q) => q.eq("userId", identity.subject))
			.filter((q) =>
				q.or(q.eq(q.field("role"), "owner"), q.eq(q.field("role"), "admin")),
			)
			.collect();

		if (memberships.length === 0) {
			return [];
		}

		// Get pending requests for each channel
		const requestsPromises = memberships.map(async (membership) => {
			const requests = await ctx.db
				.query("joinRequests")
				.withIndex("by_channelId_status", (q) =>
					q.eq("channelId", membership.channelId).eq("status", "pending"),
				)
				.order("desc")
				.collect();

			const channel = await ctx.db.get(membership.channelId);

			// Get profile information for each request
			const requestsWithProfiles = await Promise.all(
				requests.map(async (request) => {
					const profile = await ctx.db
						.query("profiles")
						.withIndex("by_userId", (q) => q.eq("userId", request.userId))
						.first();

					return {
						...request,
						channelName: channel?.name,
						channelDescription: channel?.description,
						profile: profile
							? {
									_id: profile._id,
									name: profile.name,
									username: profile.username,
									imageUrl: profile.imageUrl,
								}
							: null,
					};
				}),
			);

			return requestsWithProfiles;
		});

		const allRequests = await Promise.all(requestsPromises);
		return allRequests.flat();
	},
});

/**
 * Cancel own pending join request
 */
export const cancelRequest = mutation({
	args: {
		requestId: v.id("joinRequests"),
	},
	handler: async (ctx, args) => {
		const identity = await ctx.auth.getUserIdentity();
		if (!identity) {
			throw new Error("Not authenticated");
		}

		// Get the request
		const request = await ctx.db.get(args.requestId);
		if (!request) {
			throw new Error("Request not found");
		}

		// Verify it's the user's own request
		if (request.userId !== identity.subject) {
			throw new Error("You can only cancel your own requests");
		}

		if (request.status !== "pending") {
			throw new Error("Can only cancel pending requests");
		}

		// Delete the request
		await ctx.db.delete(args.requestId);

		return { success: true };
	},
});
