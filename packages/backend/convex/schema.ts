import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
	// Groups/Channels - spaces where messages are created
	groups: defineTable({
		name: v.string(),
		description: v.optional(v.string()),
		type: v.union(v.literal("group"), v.literal("channel")),
		avatarUrl: v.optional(v.string()),
		ownerId: v.string(), // Better Auth user ID
		createdAt: v.number(),
		updatedAt: v.number(),
		isPrivate: v.boolean(),
		allowMessageHistory: v.boolean(),
		messageRetentionDays: v.optional(v.number()),
		maxMembers: v.optional(v.number()),
		messageCount: v.number(),
		lastMessageAt: v.optional(v.number()),
	})
		.index("by_ownerId", ["ownerId"])
		.index("by_type", ["type"]),

	// Messages - text messages and todos within groups
	messages: defineTable({
		groupId: v.id("groups"),
		authorId: v.string(), // Better Auth user ID
		content: v.string(),
		type: v.union(v.literal("text"), v.literal("todo")),
		doneAt: v.optional(v.number()), // For todos: completion timestamp
		completedBy: v.optional(v.string()), // Better Auth user ID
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
					editedBy: v.string(),
				}),
			),
		),
	})
		.index("by_groupId", ["groupId"])
		.index("by_authorId", ["authorId"])
		.index("by_type", ["type"]),
});
