import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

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
 */
export const approveRequest = mutation({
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
			throw new Error("Only channel owners and admins can approve requests");
		}

		// Check if user is already a member (edge case)
		const existingMembership = await ctx.db
			.query("channelMembers")
			.withIndex("by_channelId_userId", (q) =>
				q.eq("channelId", request.channelId).eq("userId", request.userId),
			)
			.first();

		if (existingMembership) {
			// Update request status but don't add duplicate membership
			await ctx.db.patch(args.requestId, {
				status: "approved",
				respondedAt: Date.now(),
				respondedBy: identity.subject,
			});
			return { success: true, message: "User is already a member" };
		}

		// Add user as a member
		await ctx.db.insert("channelMembers", {
			channelId: request.channelId,
			userId: request.userId,
			role: "member",
			joinedAt: Date.now(),
		});

		// Update request status
		await ctx.db.patch(args.requestId, {
			status: "approved",
			respondedAt: Date.now(),
			respondedBy: identity.subject,
		});

		return { success: true };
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
