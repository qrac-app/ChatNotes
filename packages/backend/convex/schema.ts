import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
	// Profiles - user profiles with usernames and photos (links to better-auth users table)
	profiles: defineTable({
		userId: v.string(), // Better Auth user ID (references better-auth users.id)
		name: v.string(), // Required: display name
		username: v.string(), // Required: unique, auto-generated: "name-randomstring"
		imageStorageId: v.optional(v.id("_storage")),
		imageUrl: v.optional(v.string()), // fallback URL
		suspendedAt: v.optional(v.number()), // Timestamp when account was suspended
		suspensionReason: v.optional(v.string()), // Internal reason for suspension (not shown to user)
		createdAt: v.number(),
		updatedAt: v.number(),
	})
		.index("by_userId", ["userId"])
		.index("by_username", ["username"]),

	// Groups/Channels - spaces where messages are created
	groups: defineTable({
		name: v.string(),
		description: v.optional(v.string()),
		type: v.union(v.literal("group"), v.literal("channel")),
		avatarUrl: v.optional(v.string()),
		ownerId: v.string(), // Better Auth user ID
		joinCode: v.string(), // 8-character alphanumeric code (A-Z, 0-9)
		createdAt: v.number(),
		updatedAt: v.number(),
		isPrivate: v.boolean(),
		allowMessageHistory: v.boolean(),
		messageRetentionDays: v.optional(v.number()),
		maxMembers: v.optional(v.number()),
		messageCount: v.number(),
		lastMessageAt: v.optional(v.number()),
		deletedAt: v.optional(v.number()),
	})
		.index("by_ownerId", ["ownerId"])
		.index("by_type", ["type"])
		.index("by_joinCode", ["joinCode"]),

	// Channel Members - tracks who belongs to which channel
	channelMembers: defineTable({
		channelId: v.id("groups"),
		userId: v.string(), // Better Auth user ID
		role: v.union(v.literal("owner"), v.literal("admin"), v.literal("member")),
		joinedAt: v.number(),
	})
		.index("by_channelId", ["channelId"])
		.index("by_userId", ["userId"])
		.index("by_channelId_userId", ["channelId", "userId"]),

	// Join Requests - tracks pending/approved/rejected join requests
	joinRequests: defineTable({
		channelId: v.id("groups"),
		userId: v.string(), // Better Auth user ID
		status: v.union(
			v.literal("pending"),
			v.literal("approved"),
			v.literal("rejected"),
		),
		requestedAt: v.number(),
		respondedAt: v.optional(v.number()),
		respondedBy: v.optional(v.string()), // Better Auth user ID of who approved/rejected
	})
		.index("by_channelId", ["channelId"])
		.index("by_userId", ["userId"])
		.index("by_channelId_userId", ["channelId", "userId"])
		.index("by_status", ["status"])
		.index("by_channelId_status", ["channelId", "status"]),

	// Member Invitations - tracks member invitations by username
	memberInvitations: defineTable({
		channelId: v.id("groups"),
		invitedByUserId: v.string(), // Better Auth user ID
		invitedUsername: v.string(), // username of person being invited
		invitedUserId: v.optional(v.string()), // resolved user ID after lookup
		status: v.union(
			v.literal("pending"),
			v.literal("accepted"),
			v.literal("rejected"),
			v.literal("cancelled"),
		),
		createdAt: v.number(),
		respondedAt: v.optional(v.number()),
	})
		.index("by_channelId", ["channelId"])
		.index("by_invitedUsername", ["invitedUsername"])
		.index("by_invitedUserId", ["invitedUserId"])
		.index("by_status", ["status"])
		.index("by_channelId_status", ["channelId", "status"]),

	// Messages - text messages and todos within groups
	messages: defineTable({
		groupId: v.id("groups"),
		authorId: v.string(), // Better Auth user ID (deprecated, use authorProfileId)
		authorProfileId: v.optional(v.id("profiles")), // Profile ID of message author
		content: v.string(),
		type: v.union(v.literal("text"), v.literal("todo")),
		doneAt: v.optional(v.number()), // For todos: completion timestamp
		completedBy: v.optional(v.string()), // Better Auth user ID (deprecated, use completedByProfileId)
		completedByProfileId: v.optional(v.id("profiles")), // Profile ID of who completed the todo
		createdAt: v.number(),
		updatedAt: v.number(),
		editedAt: v.optional(v.number()),
		editCount: v.number(),
		deletedAt: v.optional(v.number()),
		originalContent: v.optional(v.string()),
		editHistory: v.optional(
			v.array(
				v.object({
					content: v.string(),
					editedAt: v.number(),
					editedBy: v.string(), // Better Auth user ID (deprecated)
					editedByProfileId: v.optional(v.id("profiles")), // Profile ID of who edited
				}),
			),
		),
	})
		.index("by_groupId", ["groupId"])
		.index("by_authorId", ["authorId"])
		.index("by_authorProfileId", ["authorProfileId"])
		.index("by_type", ["type"]),
});
