import { v } from "convex/values";
import { internal } from "./_generated/api";
import { action, mutation, query } from "./_generated/server";

const CHANNEL_FEATURE_ID = "max_channels_for_users";

/**
 * Invite a member to a channel by username (admin/owner only)
 */
export const inviteMember = mutation({
	args: {
		channelId: v.id("groups"),
		username: v.string(),
	},
	handler: async (ctx, args) => {
		const identity = await ctx.auth.getUserIdentity();
		if (!identity) {
			throw new Error("Not authenticated");
		}

		// Check if current user is admin or owner of the channel
		const membership = await ctx.db
			.query("channelMembers")
			.withIndex("by_channelId_userId", (q) =>
				q.eq("channelId", args.channelId).eq("userId", identity.subject),
			)
			.first();

		if (!membership) {
			throw new Error("You are not a member of this channel");
		}

		if (membership.role !== "owner" && membership.role !== "admin") {
			throw new Error("Only owners and admins can invite members");
		}

		// Look up the user by username in profiles
		const invitedProfile = await ctx.db
			.query("profiles")
			.withIndex("by_username", (q) => q.eq("username", args.username))
			.first();

		if (!invitedProfile) {
			throw new Error("User not found");
		}

		// Check if user is already a member
		const existingMembership = await ctx.db
			.query("channelMembers")
			.withIndex("by_channelId_userId", (q) =>
				q.eq("channelId", args.channelId).eq("userId", invitedProfile.userId),
			)
			.first();

		if (existingMembership) {
			throw new Error("User is already a member of this channel");
		}

		// Check if there's already a pending invitation
		const existingInvitation = await ctx.db
			.query("memberInvitations")
			.withIndex("by_channelId", (q) => q.eq("channelId", args.channelId))
			.filter((q) =>
				q.and(
					q.eq(q.field("invitedUserId"), invitedProfile.userId),
					q.eq(q.field("status"), "pending"),
				),
			)
			.first();

		if (existingInvitation) {
			throw new Error("User already has a pending invitation");
		}

		// Create the invitation
		const invitationId = await ctx.db.insert("memberInvitations", {
			channelId: args.channelId,
			invitedByUserId: identity.subject,
			invitedUsername: args.username,
			invitedUserId: invitedProfile.userId,
			status: "pending",
			createdAt: Date.now(),
		});

		return invitationId;
	},
});

/**
 * Accept an invitation to join a channel
 * This is an action because it needs to call Autumn's check which uses fetch()
 */
export const acceptInvitation = action({
	args: {
		invitationId: v.id("memberInvitations"),
	},
	handler: async (
		ctx,
		args,
	): Promise<{ success: boolean; message?: string }> => {
		const identity = await ctx.auth.getUserIdentity();
		if (!identity) {
			throw new Error("Not authenticated");
		}

		type InvitationType = { invitedUserId: string; status: string } | null;
		const invitation = (await ctx.runQuery(
			internal.memberInvitationsInternal.getInvitation,
			{
				invitationId: args.invitationId,
			},
		)) as InvitationType;

		if (!invitation) {
			throw new Error("Invitation not found");
		}

		if (invitation.invitedUserId !== identity.subject) {
			throw new Error("This invitation is not for you");
		}

		if (invitation.status !== "pending") {
			throw new Error("Invitation has already been processed");
		}

		// Check channel limit using Autumn action
		const checkResult = await ctx.runAction(
			internal.autumnActions.checkFeature,
			{
				featureId: CHANNEL_FEATURE_ID,
			},
		);

		if (!checkResult.allowed && !checkResult.unlimited) {
			throw new Error(
				"Channel limit reached. Upgrade to Pro to accept unlimited channel invitations.",
			);
		}

		// Accept invitation using internal mutation
		return await ctx.runMutation(
			internal.memberInvitationsInternal.acceptInvitationInternal,
			{
				invitationId: args.invitationId,
				userId: identity.subject,
			},
		);
	},
});

/**
 * Reject an invitation to join a channel
 */
export const rejectInvitation = mutation({
	args: {
		invitationId: v.id("memberInvitations"),
	},
	handler: async (ctx, args) => {
		const identity = await ctx.auth.getUserIdentity();
		if (!identity) {
			throw new Error("Not authenticated");
		}

		const invitation = await ctx.db.get(args.invitationId);
		if (!invitation) {
			throw new Error("Invitation not found");
		}

		if (invitation.invitedUserId !== identity.subject) {
			throw new Error("This invitation is not for you");
		}

		if (invitation.status !== "pending") {
			throw new Error("Invitation has already been processed");
		}

		await ctx.db.patch(args.invitationId, {
			status: "rejected",
			respondedAt: Date.now(),
		});

		return { success: true };
	},
});

/**
 * Cancel an invitation (admin/owner only)
 */
export const cancelInvitation = mutation({
	args: {
		invitationId: v.id("memberInvitations"),
	},
	handler: async (ctx, args) => {
		const identity = await ctx.auth.getUserIdentity();
		if (!identity) {
			throw new Error("Not authenticated");
		}

		const invitation = await ctx.db.get(args.invitationId);
		if (!invitation) {
			throw new Error("Invitation not found");
		}

		// Check if current user is admin or owner of the channel
		const membership = await ctx.db
			.query("channelMembers")
			.withIndex("by_channelId_userId", (q) =>
				q.eq("channelId", invitation.channelId).eq("userId", identity.subject),
			)
			.first();

		if (!membership) {
			throw new Error("You are not a member of this channel");
		}

		if (membership.role !== "owner" && membership.role !== "admin") {
			throw new Error("Only owners and admins can cancel invitations");
		}

		if (invitation.status !== "pending") {
			throw new Error("Can only cancel pending invitations");
		}

		await ctx.db.patch(args.invitationId, {
			status: "cancelled",
			respondedAt: Date.now(),
		});

		return { success: true };
	},
});

/**
 * List invitations for a channel (admin/owner only)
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

		// Check if user has permission to view invitations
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

		// Get all pending invitations for this channel
		const invitations = await ctx.db
			.query("memberInvitations")
			.withIndex("by_channelId_status", (q) =>
				q.eq("channelId", args.channelId).eq("status", "pending"),
			)
			.order("desc")
			.collect();

		return invitations;
	},
});

/**
 * List pending invitations for the current user
 */
export const listForCurrentUser = query({
	args: {},
	handler: async (ctx) => {
		const identity = await ctx.auth.getUserIdentity();
		if (!identity) {
			return null;
		}

		const invitations = await ctx.db
			.query("memberInvitations")
			.withIndex("by_invitedUserId", (q) =>
				q.eq("invitedUserId", identity.subject),
			)
			.filter((q) => q.eq(q.field("status"), "pending"))
			.order("desc")
			.collect();

		// Get channel details for each invitation
		const invitationsWithChannels = await Promise.all(
			invitations.map(async (invitation) => {
				const channel = await ctx.db.get(invitation.channelId);
				return {
					...invitation,
					channelName: channel?.name,
					channelDescription: channel?.description,
				};
			}),
		);

		return invitationsWithChannels;
	},
});

/**
 * Count pending invitations for the current user
 */
export const countForCurrentUser = query({
	args: {},
	handler: async (ctx) => {
		const identity = await ctx.auth.getUserIdentity();
		if (!identity) {
			return 0;
		}

		const invitations = await ctx.db
			.query("memberInvitations")
			.withIndex("by_invitedUserId", (q) =>
				q.eq("invitedUserId", identity.subject),
			)
			.filter((q) => q.eq(q.field("status"), "pending"))
			.collect();

		return invitations.length;
	},
});
