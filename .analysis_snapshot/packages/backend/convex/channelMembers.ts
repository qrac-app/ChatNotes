import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

/**
 * Get all members of a channel
 */
export const listByChannel = query({
	args: {
		channelId: v.id("groups"),
	},
	handler: async (ctx, args) => {
		const identity = await ctx.auth.getUserIdentity();
		if (!identity) {
			return null;
		}

		// Check if user has access to this channel
		const membership = await ctx.db
			.query("channelMembers")
			.withIndex("by_channelId_userId", (q) =>
				q.eq("channelId", args.channelId).eq("userId", identity.subject),
			)
			.first();

		if (!membership) {
			return null;
		}

		// Get all members
		const members = await ctx.db
			.query("channelMembers")
			.withIndex("by_channelId", (q) => q.eq("channelId", args.channelId))
			.collect();

		// Get profile information for each member
		const membersWithProfiles = await Promise.all(
			members.map(async (member) => {
				const profile = await ctx.db
					.query("profiles")
					.withIndex("by_userId", (q) => q.eq("userId", member.userId))
					.first();

				return {
					...member,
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

		return membersWithProfiles;
	},
});

/**
 * Get all channels a user is a member of
 */
export const listByUser = query({
	args: {},
	handler: async (ctx) => {
		const identity = await ctx.auth.getUserIdentity();
		if (!identity) {
			return null;
		}

		const memberships = await ctx.db
			.query("channelMembers")
			.withIndex("by_userId", (q) => q.eq("userId", identity.subject))
			.collect();

		// Get the full channel details for each membership
		const channels = await Promise.all(
			memberships.map(async (membership) => {
				const channel = await ctx.db.get(membership.channelId);
				return channel
					? {
							...channel,
							memberRole: membership.role,
							joinedAt: membership.joinedAt,
						}
					: null;
			}),
		);

		// Filter out any null values (deleted channels)
		return channels.filter((c) => c !== null);
	},
});

/**
 * Check if user has membership/access to a channel
 */
export const checkMembership = query({
	args: {
		channelId: v.id("groups"),
	},
	handler: async (ctx, args) => {
		const identity = await ctx.auth.getUserIdentity();
		if (!identity) {
			return null;
		}

		const membership = await ctx.db
			.query("channelMembers")
			.withIndex("by_channelId_userId", (q) =>
				q.eq("channelId", args.channelId).eq("userId", identity.subject),
			)
			.first();

		return membership;
	},
});

/**
 * Remove a member from a channel (or leave channel)
 */
export const removeMember = mutation({
	args: {
		channelId: v.id("groups"),
		userId: v.optional(v.string()), // If not provided, user leaves themselves
	},
	handler: async (ctx, args) => {
		const identity = await ctx.auth.getUserIdentity();
		if (!identity) {
			throw new Error("Not authenticated");
		}

		const targetUserId = args.userId ?? identity.subject;

		// Get the channel
		const channel = await ctx.db.get(args.channelId);
		if (!channel) {
			throw new Error("Channel not found");
		}

		// Get current user's membership
		const currentUserMembership = await ctx.db
			.query("channelMembers")
			.withIndex("by_channelId_userId", (q) =>
				q.eq("channelId", args.channelId).eq("userId", identity.subject),
			)
			.first();

		if (!currentUserMembership) {
			throw new Error("Not a member of this channel");
		}

		// If removing someone else, must be owner or admin
		if (targetUserId !== identity.subject) {
			if (
				currentUserMembership.role !== "owner" &&
				currentUserMembership.role !== "admin"
			) {
				throw new Error("Not authorized to remove members");
			}
		}

		// Don't allow owner to remove themselves
		if (targetUserId === channel.ownerId) {
			throw new Error("Channel owner cannot leave the channel");
		}

		// Find and remove the membership
		const targetMembership = await ctx.db
			.query("channelMembers")
			.withIndex("by_channelId_userId", (q) =>
				q.eq("channelId", args.channelId).eq("userId", targetUserId),
			)
			.first();

		if (!targetMembership) {
			throw new Error("Member not found");
		}

		await ctx.db.delete(targetMembership._id);

		return { success: true };
	},
});

/**
 * Update a member's role (promote/demote)
 */
export const updateMemberRole = mutation({
	args: {
		channelId: v.id("groups"),
		userId: v.string(),
		role: v.union(v.literal("admin"), v.literal("member")),
	},
	handler: async (ctx, args) => {
		const identity = await ctx.auth.getUserIdentity();
		if (!identity) {
			throw new Error("Not authenticated");
		}

		// Get the channel
		const channel = await ctx.db.get(args.channelId);
		if (!channel) {
			throw new Error("Channel not found");
		}

		// Only owner can change roles
		if (channel.ownerId !== identity.subject) {
			throw new Error("Only channel owner can change member roles");
		}

		// Can't change owner's role
		if (args.userId === channel.ownerId) {
			throw new Error("Cannot change owner's role");
		}

		// Find the membership to update
		const membership = await ctx.db
			.query("channelMembers")
			.withIndex("by_channelId_userId", (q) =>
				q.eq("channelId", args.channelId).eq("userId", args.userId),
			)
			.first();

		if (!membership) {
			throw new Error("Member not found");
		}

		await ctx.db.patch(membership._id, {
			role: args.role,
		});

		return await ctx.db.get(membership._id);
	},
});
