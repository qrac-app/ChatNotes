import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

/**
 * Get all groups
 */
export const list = query({
	args: {},
	handler: async (ctx) => {
		const identity = await ctx.auth.getUserIdentity();
		if (!identity) {
			return null;
		}

		// For now, return all groups (will add membership filtering later)
		const groups = await ctx.db.query("groups").order("desc").collect();
		return groups;
	},
});

/**
 * Get a group by ID
 */
export const getById = query({
	args: {
		groupId: v.id("groups"),
	},
	handler: async (ctx, args) => {
		const identity = await ctx.auth.getUserIdentity();
		if (!identity) {
			return null;
		}

		return await ctx.db.get(args.groupId);
	},
});

/**
 * Get groups by owner
 */
export const getByOwner = query({
	args: {},
	handler: async (ctx) => {
		const identity = await ctx.auth.getUserIdentity();
		if (!identity) {
			return null;
		}

		return await ctx.db
			.query("groups")
			.withIndex("by_ownerId", (q) => q.eq("ownerId", identity.subject))
			.collect();
	},
});

/**
 * Create a new group/channel
 */
export const create = mutation({
	args: {
		name: v.string(),
		description: v.optional(v.string()),
		type: v.optional(v.union(v.literal("group"), v.literal("channel"))),
		isPrivate: v.optional(v.boolean()),
	},
	handler: async (ctx, args) => {
		const identity = await ctx.auth.getUserIdentity();
		if (!identity) {
			throw new Error("Not authenticated");
		}

		const now = Date.now();
		const groupId = await ctx.db.insert("groups", {
			name: args.name,
			description: args.description,
			type: args.type ?? "group",
			ownerId: identity.subject,
			createdAt: now,
			updatedAt: now,
			isPrivate: args.isPrivate ?? true,
			allowMessageHistory: true,
			messageCount: 0,
		});

		return await ctx.db.get(groupId);
	},
});

/**
 * Update a group/channel
 */
export const update = mutation({
	args: {
		groupId: v.id("groups"),
		name: v.optional(v.string()),
		description: v.optional(v.string()),
	},
	handler: async (ctx, args) => {
		const identity = await ctx.auth.getUserIdentity();
		if (!identity) {
			throw new Error("Not authenticated");
		}

		const group = await ctx.db.get(args.groupId);
		if (!group) {
			throw new Error("Group not found");
		}

		// Check if user is the owner (for now, only owners can update)
		// TODO: Add admin/member permission checks later
		if (group.ownerId !== identity.subject) {
			throw new Error("Not authorized to update this group");
		}

		const now = Date.now();
		const updates: {
			name?: string;
			description?: string;
			updatedAt: number;
		} = {
			updatedAt: now,
		};

		if (args.name !== undefined) {
			updates.name = args.name;
		}

		if (args.description !== undefined) {
			updates.description = args.description;
		}

		await ctx.db.patch(args.groupId, updates);

		return await ctx.db.get(args.groupId);
	},
});
