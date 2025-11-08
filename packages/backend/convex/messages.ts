import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

/**
 * Get messages for a group with pagination
 */
export const listByGroup = query({
	args: {
		groupId: v.id("groups"),
		limit: v.optional(v.number()),
		beforeTimestamp: v.optional(v.number()), // Load messages before this timestamp
	},
	handler: async (ctx, args) => {
		const identity = await ctx.auth.getUserIdentity();
		if (!identity) {
			return null;
		}

		const limit = args.limit ?? 50; // Default to 50 messages

		let query = ctx.db
			.query("messages")
			.withIndex("by_groupId", (q) => q.eq("groupId", args.groupId))
			.filter((q) => q.eq(q.field("deletedAt"), undefined));

		// If beforeTimestamp is provided, filter to get older messages
		if (args.beforeTimestamp !== undefined) {
			const beforeTimestamp = args.beforeTimestamp;
			query = query.filter((q) => q.lt(q.field("createdAt"), beforeTimestamp));
		}

		// Get messages in descending order (newest first)
		const messages = await query.order("desc").take(limit);

		// Return in chronological order (oldest first) and include hasMore flag
		const reversed = messages.reverse();
		const hasMore = messages.length === limit; // If we got the full limit, there might be more

		return {
			messages: reversed,
			hasMore,
		};
	},
});

/**
 * Get all todos for a group (optimized query for todo list view)
 */
export const listTodosByGroup = query({
	args: {
		groupId: v.id("groups"),
	},
	handler: async (ctx, args) => {
		const identity = await ctx.auth.getUserIdentity();
		if (!identity) {
			return null;
		}

		// Query all todos for the group, ordered by creation time
		const todos = await ctx.db
			.query("messages")
			.withIndex("by_groupId", (q) => q.eq("groupId", args.groupId))
			.filter((q) =>
				q.and(
					q.eq(q.field("type"), "todo"),
					q.eq(q.field("deletedAt"), undefined),
				),
			)
			.order("asc")
			.collect();

		return todos;
	},
});

/**
 * Create a new message
 */
export const create = mutation({
	args: {
		groupId: v.id("groups"),
		content: v.string(),
		type: v.optional(v.union(v.literal("text"), v.literal("todo"))),
	},
	handler: async (ctx, args) => {
		const identity = await ctx.auth.getUserIdentity();
		if (!identity) {
			throw new Error("Not authenticated");
		}

		const now = Date.now();
		const messageType = args.type ?? "text";

		// Create the message
		const messageId = await ctx.db.insert("messages", {
			groupId: args.groupId,
			authorId: identity.subject,
			content: args.content,
			type: messageType,
			createdAt: now,
			updatedAt: now,
			editCount: 0,
		});

		// Update group's lastMessageAt and messageCount
		const group = await ctx.db.get(args.groupId);
		if (group) {
			await ctx.db.patch(args.groupId, {
				lastMessageAt: now,
				messageCount: (group.messageCount ?? 0) + 1,
				updatedAt: now,
			});
		}

		return await ctx.db.get(messageId);
	},
});

/**
 * Update a message (edit)
 */
export const update = mutation({
	args: {
		messageId: v.id("messages"),
		content: v.string(),
	},
	handler: async (ctx, args) => {
		const identity = await ctx.auth.getUserIdentity();
		if (!identity) {
			throw new Error("Not authenticated");
		}

		const message = await ctx.db.get(args.messageId);
		if (!message) {
			throw new Error("Message not found");
		}

		// Check if user is the author (for now, only authors can edit)
		// TODO: Add admin/owner permission checks later
		if (message.authorId !== identity.subject) {
			throw new Error("Not authorized to edit this message");
		}

		const now = Date.now();
		const isFirstEdit = message.editCount === 0;

		// Update the message
		await ctx.db.patch(args.messageId, {
			content: args.content,
			updatedAt: now,
			editedAt: now,
			editCount: message.editCount + 1,
			// Store original content on first edit
			originalContent: isFirstEdit ? message.content : message.originalContent,
		});

		return await ctx.db.get(args.messageId);
	},
});

/**
 * Convert a message to a todo item
 */
export const convertToTodo = mutation({
	args: {
		messageId: v.id("messages"),
	},
	handler: async (ctx, args) => {
		const identity = await ctx.auth.getUserIdentity();
		if (!identity) {
			throw new Error("Not authenticated");
		}

		const message = await ctx.db.get(args.messageId);
		if (!message) {
			throw new Error("Message not found");
		}

		// Check if user is the author (for now, only authors can convert)
		// TODO: Add admin/owner permission checks later
		if (message.authorId !== identity.subject) {
			throw new Error("Not authorized to convert this message");
		}

		// Only allow converting text messages to todos
		if (message.type !== "text") {
			throw new Error("Only text messages can be converted to todos");
		}

		const now = Date.now();

		// Convert message to todo
		await ctx.db.patch(args.messageId, {
			type: "todo",
			doneAt: undefined, // Unchecked state
			completedBy: undefined,
			updatedAt: now,
		});

		return await ctx.db.get(args.messageId);
	},
});

/**
 * Convert a todo item back to a text message
 */
export const convertToText = mutation({
	args: {
		messageId: v.id("messages"),
	},
	handler: async (ctx, args) => {
		const identity = await ctx.auth.getUserIdentity();
		if (!identity) {
			throw new Error("Not authenticated");
		}

		const message = await ctx.db.get(args.messageId);
		if (!message) {
			throw new Error("Message not found");
		}

		// Check if user is the author (for now, only authors can convert)
		// TODO: Add admin/owner permission checks later
		if (message.authorId !== identity.subject) {
			throw new Error("Not authorized to convert this message");
		}

		// Only allow converting todo messages to text
		if (message.type !== "todo") {
			throw new Error("Only todo items can be converted to text messages");
		}

		const now = Date.now();

		// Convert todo to text message
		await ctx.db.patch(args.messageId, {
			type: "text",
			doneAt: undefined, // Remove todo-specific fields
			completedBy: undefined,
			updatedAt: now,
		});

		return await ctx.db.get(args.messageId);
	},
});

/**
 * Toggle todo completion status
 */
export const toggleTodo = mutation({
	args: {
		messageId: v.id("messages"),
	},
	handler: async (ctx, args) => {
		const identity = await ctx.auth.getUserIdentity();
		if (!identity) {
			throw new Error("Not authenticated");
		}

		const message = await ctx.db.get(args.messageId);
		if (!message) {
			throw new Error("Message not found");
		}

		// Only allow toggling todos
		if (message.type !== "todo") {
			throw new Error("Only todo items can be toggled");
		}

		const now = Date.now();
		const isCompleted = message.doneAt !== undefined;

		// Toggle completion status
		if (isCompleted) {
			// Uncheck: set doneAt to undefined
			await ctx.db.patch(args.messageId, {
				doneAt: undefined,
				completedBy: undefined,
				updatedAt: now,
			});
		} else {
			// Check: set doneAt to current timestamp
			await ctx.db.patch(args.messageId, {
				doneAt: now,
				completedBy: identity.subject,
				updatedAt: now,
			});
		}

		return await ctx.db.get(args.messageId);
	},
});
