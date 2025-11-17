import { paginationOptsValidator } from "convex/server";
import { v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import { mutation, query } from "./_generated/server";

/**
 * Get messages for a group with pagination
 */
export const listByGroup = query({
	args: {
		groupId: v.id("groups"),
		paginationOpts: paginationOptsValidator,
	},
	handler: async (ctx, args) => {
		const identity = await ctx.auth.getUserIdentity();
		if (!identity) {
			// Return empty pagination result instead of null
			return {
				page: [],
				isDone: true,
				continueCursor: "",
			};
		}

		// Check if user is a member of the channel
		const membership = await ctx.db
			.query("channelMembers")
			.withIndex("by_channelId_userId", (q) =>
				q.eq("channelId", args.groupId).eq("userId", identity.subject),
			)
			.first();

		if (!membership) {
			// Return empty pagination result instead of null
			return {
				page: [],
				isDone: true,
				continueCursor: "",
			};
		}

		// Query messages in descending order (newest first) and paginate
		const paginatedResult = await ctx.db
			.query("messages")
			.withIndex("by_groupId", (q) => q.eq("groupId", args.groupId))
			.filter((q) => q.eq(q.field("deletedAt"), undefined))
			.order("desc")
			.paginate(args.paginationOpts);

		// Collect all unique profile IDs and user IDs for batch fetching
		const authorProfileIds = new Set<string>();
		const authorUserIds = new Set<string>();
		const completedByProfileIds = new Set<string>();
		const completedByUserIds = new Set<string>();

		for (const message of paginatedResult.page) {
			if (message.authorProfileId) {
				authorProfileIds.add(message.authorProfileId);
			} else if (message.authorId) {
				authorUserIds.add(message.authorId);
			}

			if (message.completedByProfileId) {
				completedByProfileIds.add(message.completedByProfileId);
			} else if (message.completedBy) {
				completedByUserIds.add(message.completedBy);
			}
		}

		// Batch fetch all profiles by ID
		const profilesById = new Map();
		if (authorProfileIds.size > 0 || completedByProfileIds.size > 0) {
			const allProfileIds = [
				...Array.from(authorProfileIds),
				...Array.from(completedByProfileIds),
			];
			const profiles = await Promise.all(
				allProfileIds.map((id) => ctx.db.get(id as Id<"profiles">)),
			);
			profiles.forEach((profile) => {
				if (profile) profilesById.set(profile._id, profile);
			});
		}

		// Batch fetch all profiles by userId
		const profilesByUserId = new Map();
		if (authorUserIds.size > 0 || completedByUserIds.size > 0) {
			const allUserIds = [
				...Array.from(authorUserIds),
				...Array.from(completedByUserIds),
			];
			const profileQueries = allUserIds.map((userId) =>
				ctx.db
					.query("profiles")
					.withIndex("by_userId", (q) => q.eq("userId", userId))
					.first(),
			);
			const profiles = await Promise.all(profileQueries);
			profiles.forEach((profile) => {
				if (profile) profilesByUserId.set(profile.userId, profile);
			});
		}

		// Attach profiles to messages using the lookup maps
		const messagesWithProfiles = paginatedResult.page.map((message) => {
			// Get author profile from maps
			let authorProfile = null;
			if (message.authorProfileId) {
				authorProfile = profilesById.get(message.authorProfileId);
			} else if (message.authorId) {
				authorProfile = profilesByUserId.get(message.authorId);
			}

			// Get completedBy profile from maps
			let completedByProfile = null;
			if (message.completedByProfileId) {
				completedByProfile = profilesById.get(message.completedByProfileId);
			} else if (message.completedBy) {
				completedByProfile = profilesByUserId.get(message.completedBy);
			}

			return {
				...message,
				authorProfile: authorProfile
					? {
							_id: authorProfile._id,
							name: authorProfile.name,
							username: authorProfile.username,
							imageStorageId: authorProfile.imageStorageId,
							imageUrl: authorProfile.imageUrl,
						}
					: null,
				completedByProfile: completedByProfile
					? {
							_id: completedByProfile._id,
							name: completedByProfile.name,
							username: completedByProfile.username,
							imageStorageId: completedByProfile.imageStorageId,
							imageUrl: completedByProfile.imageUrl,
						}
					: null,
			};
		});

		// Return paginated result with enriched messages
		return {
			...paginatedResult,
			page: messagesWithProfiles,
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

		// Check if user is a member of the channel
		const membership = await ctx.db
			.query("channelMembers")
			.withIndex("by_channelId_userId", (q) =>
				q.eq("channelId", args.groupId).eq("userId", identity.subject),
			)
			.first();

		if (!membership) {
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

		// Collect all unique profile IDs and user IDs for batch fetching
		const authorProfileIds = new Set<string>();
		const authorUserIds = new Set<string>();
		const completedByProfileIds = new Set<string>();
		const completedByUserIds = new Set<string>();

		for (const todo of todos) {
			if (todo.authorProfileId) {
				authorProfileIds.add(todo.authorProfileId);
			} else if (todo.authorId) {
				authorUserIds.add(todo.authorId);
			}

			if (todo.completedByProfileId) {
				completedByProfileIds.add(todo.completedByProfileId);
			} else if (todo.completedBy) {
				completedByUserIds.add(todo.completedBy);
			}
		}

		// Batch fetch all profiles by ID
		const profilesById = new Map();
		if (authorProfileIds.size > 0 || completedByProfileIds.size > 0) {
			const allProfileIds = [
				...Array.from(authorProfileIds),
				...Array.from(completedByProfileIds),
			];
			const profiles = await Promise.all(
				allProfileIds.map((id) => ctx.db.get(id as Id<"profiles">)),
			);
			profiles.forEach((profile) => {
				if (profile) profilesById.set(profile._id, profile);
			});
		}

		// Batch fetch all profiles by userId
		const profilesByUserId = new Map();
		if (authorUserIds.size > 0 || completedByUserIds.size > 0) {
			const allUserIds = [
				...Array.from(authorUserIds),
				...Array.from(completedByUserIds),
			];
			const profileQueries = allUserIds.map((userId) =>
				ctx.db
					.query("profiles")
					.withIndex("by_userId", (q) => q.eq("userId", userId))
					.first(),
			);
			const profiles = await Promise.all(profileQueries);
			profiles.forEach((profile) => {
				if (profile) profilesByUserId.set(profile.userId, profile);
			});
		}

		// Attach profiles to todos using the lookup maps
		const todosWithProfiles = todos.map((todo) => {
			// Get author profile from maps
			let authorProfile = null;
			if (todo.authorProfileId) {
				authorProfile = profilesById.get(todo.authorProfileId);
			} else if (todo.authorId) {
				authorProfile = profilesByUserId.get(todo.authorId);
			}

			// Get completedBy profile from maps
			let completedByProfile = null;
			if (todo.completedByProfileId) {
				completedByProfile = profilesById.get(todo.completedByProfileId);
			} else if (todo.completedBy) {
				completedByProfile = profilesByUserId.get(todo.completedBy);
			}

			return {
				...todo,
				authorProfile: authorProfile
					? {
							_id: authorProfile._id,
							name: authorProfile.name,
							username: authorProfile.username,
							imageStorageId: authorProfile.imageStorageId,
							imageUrl: authorProfile.imageUrl,
						}
					: null,
				completedByProfile: completedByProfile
					? {
							_id: completedByProfile._id,
							name: completedByProfile.name,
							username: completedByProfile.username,
							imageStorageId: completedByProfile.imageStorageId,
							imageUrl: completedByProfile.imageUrl,
						}
					: null,
			};
		});

		return todosWithProfiles;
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

		// Check if user is a member of the channel
		const membership = await ctx.db
			.query("channelMembers")
			.withIndex("by_channelId_userId", (q) =>
				q.eq("channelId", args.groupId).eq("userId", identity.subject),
			)
			.first();

		if (!membership) {
			throw new Error("You must be a member of this channel to send messages");
		}

		// Get user's profile
		const profile = await ctx.db
			.query("profiles")
			.withIndex("by_userId", (q) => q.eq("userId", identity.subject))
			.first();

		if (!profile) {
			throw new Error("Profile not found. Please complete your profile setup.");
		}

		const now = Date.now();
		const messageType = args.type ?? "text";

		// Create the message with profile ID
		const messageId = await ctx.db.insert("messages", {
			groupId: args.groupId,
			authorId: identity.subject, // Keep for backward compatibility
			authorProfileId: profile._id,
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

		// Get user's profile
		const profile = await ctx.db
			.query("profiles")
			.withIndex("by_userId", (q) => q.eq("userId", identity.subject))
			.first();

		if (!profile) {
			throw new Error("Profile not found. Please complete your profile setup.");
		}

		// Check if user is the author (for now, only authors can edit)
		// TODO: Add admin/owner permission checks later
		const isAuthor =
			message.authorId === identity.subject ||
			message.authorProfileId === profile._id;
		if (!isAuthor) {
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

		// Get user's profile
		const profile = await ctx.db
			.query("profiles")
			.withIndex("by_userId", (q) => q.eq("userId", identity.subject))
			.first();

		if (!profile) {
			throw new Error("Profile not found. Please complete your profile setup.");
		}

		// Check if user is the author (for now, only authors can convert)
		// TODO: Add admin/owner permission checks later
		const isAuthor =
			message.authorId === identity.subject ||
			message.authorProfileId === profile._id;
		if (!isAuthor) {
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

		// Get user's profile
		const profile = await ctx.db
			.query("profiles")
			.withIndex("by_userId", (q) => q.eq("userId", identity.subject))
			.first();

		if (!profile) {
			throw new Error("Profile not found. Please complete your profile setup.");
		}

		// Check if user is the author (for now, only authors can convert)
		// TODO: Add admin/owner permission checks later
		const isAuthor =
			message.authorId === identity.subject ||
			message.authorProfileId === profile._id;
		if (!isAuthor) {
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

		// Get user's profile
		const profile = await ctx.db
			.query("profiles")
			.withIndex("by_userId", (q) => q.eq("userId", identity.subject))
			.first();

		if (!profile) {
			throw new Error("Profile not found. Please complete your profile setup.");
		}

		const now = Date.now();
		const isCompleted = message.doneAt !== undefined;

		// Toggle completion status
		if (isCompleted) {
			// Uncheck: set doneAt to undefined
			await ctx.db.patch(args.messageId, {
				doneAt: undefined,
				completedBy: undefined,
				completedByProfileId: undefined,
				updatedAt: now,
			});
		} else {
			// Check: set doneAt to current timestamp
			await ctx.db.patch(args.messageId, {
				doneAt: now,
				completedBy: identity.subject, // Keep for backward compatibility
				completedByProfileId: profile._id,
				updatedAt: now,
			});
		}

		return await ctx.db.get(args.messageId);
	},
});

/**
 * Delete a message (soft delete - sets deletedAt timestamp)
 * Works for both messages and todos
 */
export const deleteMessage = mutation({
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

		// Check if message is already deleted
		if (message.deletedAt) {
			throw new Error("Message is already deleted");
		}

		// Get user's profile
		const profile = await ctx.db
			.query("profiles")
			.withIndex("by_userId", (q) => q.eq("userId", identity.subject))
			.first();

		if (!profile) {
			throw new Error("Profile not found. Please complete your profile setup.");
		}

		// Check if user is the author (for now, only authors can delete)
		// TODO: Add admin/owner permission checks later
		const isAuthor =
			message.authorId === identity.subject ||
			message.authorProfileId === profile._id;
		if (!isAuthor) {
			throw new Error("Not authorized to delete this message");
		}

		const now = Date.now();

		// Soft delete: set deletedAt timestamp
		await ctx.db.patch(args.messageId, {
			deletedAt: now,
			updatedAt: now,
		});

		// Update group's messageCount (decrement)
		const group = await ctx.db.get(message.groupId);
		if (group && group.messageCount > 0) {
			await ctx.db.patch(message.groupId, {
				messageCount: group.messageCount - 1,
				updatedAt: now,
			});
		}

		return { success: true };
	},
});
