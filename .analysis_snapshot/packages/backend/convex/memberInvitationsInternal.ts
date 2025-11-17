import { v } from "convex/values";
import { internalMutation, internalQuery } from "./_generated/server";

/**
 * Internal query to get an invitation
 */
export const getInvitation = internalQuery({
	args: {
		invitationId: v.id("memberInvitations"),
	},
	handler: async (ctx, args) => {
		return await ctx.db.get(args.invitationId);
	},
});

/**
 * Internal mutation to accept an invitation
 * This is called from the action after validation
 */
export const acceptInvitationInternal = internalMutation({
	args: {
		invitationId: v.id("memberInvitations"),
		userId: v.string(),
	},
	handler: async (ctx, args) => {
		const invitation = await ctx.db.get(args.invitationId);
		if (!invitation) {
			throw new Error("Invitation not found");
		}

		// Check if user is already a member (edge case)
		const existingMembership = await ctx.db
			.query("channelMembers")
			.withIndex("by_channelId_userId", (q) =>
				q.eq("channelId", invitation.channelId).eq("userId", args.userId),
			)
			.first();

		if (existingMembership) {
			// Update invitation status but don't add duplicate membership
			await ctx.db.patch(args.invitationId, {
				status: "accepted",
				respondedAt: Date.now(),
			});
			return { success: true, message: "Already a member" };
		}

		// Add user to channel members
		await ctx.db.insert("channelMembers", {
			channelId: invitation.channelId,
			userId: args.userId,
			role: "member",
			joinedAt: Date.now(),
		});

		// Update invitation status
		await ctx.db.patch(args.invitationId, {
			status: "accepted",
			respondedAt: Date.now(),
		});

		return { success: true };
	},
});
