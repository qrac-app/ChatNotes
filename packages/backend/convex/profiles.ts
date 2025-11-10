import { v } from "convex/values";
import { internalMutation, mutation, query } from "./_generated/server";
import { authComponent } from "./auth";

/**
 * Generate a unique username from a name and random string
 * Format: "name-randomid" (e.g., "cristian-2d2dd9k2d9a")
 */
function generateUsername(name?: string | null): string {
	const baseName = name ? name.toLowerCase().replace(/[^a-z0-9]/g, "") : "user";
	const randomString = Math.random().toString(36).substring(2, 12);
	return `${baseName}-${randomString}`;
}

/**
 * Internal mutation to ensure a profile exists for a user
 * This is called automatically after authentication
 */
export const ensureProfileExists = internalMutation({
	args: {
		userId: v.string(),
	},
	handler: async (ctx, args) => {
		// Check if profile already exists
		const existingProfile = await ctx.db
			.query("profiles")
			.withIndex("by_userId", (q) => q.eq("userId", args.userId))
			.first();

		if (existingProfile) {
			return existingProfile._id;
		}

		// Generate a unique username (without name, use default)
		let username = generateUsername(null);
		let attempts = 0;
		const maxAttempts = 10;

		while (attempts < maxAttempts) {
			const existing = await ctx.db
				.query("profiles")
				.withIndex("by_username", (q) => q.eq("username", username))
				.first();

			if (!existing) break;

			username = generateUsername(null);
			attempts++;
		}

		if (attempts === maxAttempts) {
			// Fallback to userId-based username
			username = `user-${args.userId.slice(0, 8)}`;
		}

		// Create the profile
		// Use username as fallback name if no name is available
		const now = Date.now();
		const profileId = await ctx.db.insert("profiles", {
			userId: args.userId,
			name: username, // Use username as fallback name
			username,
			createdAt: now,
			updatedAt: now,
		});

		return profileId;
	},
});

/**
 * Create profile immediately after signup with auto-generated username
 * This is called from the frontend right after successful signup
 * Username is auto-generated based on the name and a random string
 */
export const createProfileOnSignup = mutation({
	args: {
		name: v.optional(v.string()),
	},
	handler: async (ctx, args) => {
		// Get current authenticated user (just signed up)
		const identity = await ctx.auth.getUserIdentity();
		if (!identity) {
			throw new Error("Not authenticated");
		}
		const userId = identity.subject;

		const authUser = await authComponent.getAuthUser(ctx);
		if (!authUser) {
			throw new Error("User not found");
		}

		// Check if profile already exists (shouldn't happen, but be safe)
		const existingProfile = await ctx.db
			.query("profiles")
			.withIndex("by_userId", (q) => q.eq("userId", userId))
			.first();

		if (existingProfile) {
			// If profile exists, just update the name if provided
			if (args.name && args.name !== existingProfile.name) {
				await ctx.db.patch(existingProfile._id, {
					name: args.name,
					updatedAt: Date.now(),
				});
			}
			return existingProfile._id;
		}

		// Generate a unique username based on the name
		const nameToUse = args.name ?? authUser.name;
		let username = generateUsername(nameToUse);
		let attempts = 0;
		const maxAttempts = 10;

		// Ensure username is unique
		while (attempts < maxAttempts) {
			const existing = await ctx.db
				.query("profiles")
				.withIndex("by_username", (q) => q.eq("username", username))
				.first();

			if (!existing) break;

			username = generateUsername(nameToUse);
			attempts++;
		}

		if (attempts === maxAttempts) {
			// Fallback to userId-based username
			username = `user-${userId.slice(0, 8)}`;
		}

		// Create the profile with auto-generated username
		// Name is required, use username as fallback if no name provided
		const now = Date.now();
		const profileId = await ctx.db.insert("profiles", {
			userId,
			name: args.name ?? authUser.name ?? username, // Use username as fallback
			username,
			imageUrl: authUser.image ?? undefined,
			createdAt: now,
			updatedAt: now,
		});

		return profileId;
	},
});

/**
 * Create or update user profile (called on first login or update)
 */
export const createOrUpdateProfile = mutation({
	args: {
		userId: v.string(), // Better Auth user ID
		name: v.optional(v.string()),
		imageUrl: v.optional(v.string()),
	},
	handler: async (ctx, args) => {
		// Check if profile already exists
		const existingProfile = await ctx.db
			.query("profiles")
			.withIndex("by_userId", (q) => q.eq("userId", args.userId))
			.first();

		const now = Date.now();

		if (existingProfile) {
			// Update existing profile
			await ctx.db.patch(existingProfile._id, {
				name: args.name,
				imageUrl: args.imageUrl,
				updatedAt: now,
			});
			return existingProfile._id;
		}

		// Create new profile with auto-generated username
		// Name is required, use a default if not provided
		const nameToUse = args.name || "User";
		const username = generateUsername(nameToUse);

		// Make sure username is unique (very unlikely collision but check anyway)
		let finalUsername = username;
		let attempts = 0;
		while (attempts < 5) {
			const existing = await ctx.db
				.query("profiles")
				.withIndex("by_username", (q) => q.eq("username", finalUsername))
				.first();

			if (!existing) break;

			finalUsername = generateUsername(nameToUse);
			attempts++;
		}

		const profileId = await ctx.db.insert("profiles", {
			userId: args.userId,
			name: nameToUse,
			username: finalUsername,
			imageUrl: args.imageUrl,
			createdAt: now,
			updatedAt: now,
		});

		return profileId;
	},
});

/**
 * Get current user profile with better-auth user data
 * Auto-creates profile if it doesn't exist
 */
export const getCurrentProfile = query({
	args: {},
	handler: async (ctx) => {
		// Get better-auth user
		const identity = await ctx.auth.getUserIdentity();
		if (!identity) {
			return null;
		}
		const userId = identity.subject;

		const authUser = await authComponent.getAuthUser(ctx);
		if (!authUser) {
			return null;
		}

		// Get profile
		const profile = await ctx.db
			.query("profiles")
			.withIndex("by_userId", (q) => q.eq("userId", userId))
			.first();

		// If profile doesn't exist, return temporary profile
		// Profile will be created when user updates their profile or via ensureProfileExists
		if (!profile) {
			// Return a temporary profile for immediate use
			const tempUsername = "user-" + userId.slice(0, 8);
			return {
				userId,
				username: tempUsername,
				name: authUser.name || tempUsername, // Use username as fallback if no name
				imageUrl: authUser.image,
				email: authUser.email,
				emailVerified: authUser.emailVerified,
				createdAt: Date.now(),
				updatedAt: Date.now(),
				_isTemporary: true,
			};
		}

		// Combine better-auth user data with profile data
		return {
			...profile,
			email: authUser.email,
			emailVerified: authUser.emailVerified,
			// Use profile name/image if available, fallback to auth user data
			name: profile.name ?? authUser.name,
			imageUrl: profile.imageUrl ?? authUser.image,
		};
	},
});

/**
 * Get profile by username
 */
export const getProfileByUsername = query({
	args: {
		username: v.string(),
	},
	handler: async (ctx, args) => {
		const profile = await ctx.db
			.query("profiles")
			.withIndex("by_username", (q) => q.eq("username", args.username))
			.first();

		return profile;
	},
});

/**
 * Get profile by user ID with better-auth data
 */
export const getProfileByUserId = query({
	args: {
		userId: v.string(),
	},
	handler: async (ctx, args) => {
		const profile = await ctx.db
			.query("profiles")
			.withIndex("by_userId", (q) => q.eq("userId", args.userId))
			.first();

		return profile;
	},
});

/**
 * Generate a suggested username for a new user
 */
export const generateSuggestedUsername = query({
	args: {
		name: v.optional(v.string()),
	},
	handler: async (ctx, args) => {
		const nameToUse = args.name;
		let username = generateUsername(nameToUse);
		let attempts = 0;
		const maxAttempts = 10;

		// Ensure username is unique
		while (attempts < maxAttempts) {
			const existing = await ctx.db
				.query("profiles")
				.withIndex("by_username", (q) => q.eq("username", username))
				.first();

			if (!existing) break;

			username = generateUsername(nameToUse);
			attempts++;
		}

		if (attempts === maxAttempts) {
			// Fallback: add timestamp to make it unique
			const timestamp = Date.now().toString(36).slice(-6);
			username = `${generateUsername(nameToUse)}-${timestamp}`;
		}

		return username;
	},
});

/**
 * Check if username is available
 */
export const checkUsernameAvailable = query({
	args: {
		username: v.optional(v.string()),
	},
	handler: async (ctx, args) => {
		const identity = await ctx.auth.getUserIdentity();
		if (!identity) {
			return { available: false, message: "Not authenticated" };
		}
		const userId = identity.subject;

		if (!args.username) {
			return { available: false, message: "Username is required" };
		}

		const username = args.username;

		// Get current user's profile
		const currentProfile = await ctx.db
			.query("profiles")
			.withIndex("by_userId", (q) => q.eq("userId", userId))
			.first();

		// Check if username is taken by someone else
		const existingProfile = await ctx.db
			.query("profiles")
			.withIndex("by_username", (q) => q.eq("username", username))
			.first();

		if (existingProfile && existingProfile._id !== currentProfile?._id) {
			return { available: false, message: "Username already taken" };
		}

		return { available: true, message: "Username available" };
	},
});

/**
 * Update user profile (name, username)
 * Creates profile if it doesn't exist
 */
export const updateProfile = mutation({
	args: {
		name: v.optional(v.string()),
		username: v.optional(v.string()),
	},
	handler: async (ctx, args) => {
		const identity = await ctx.auth.getUserIdentity();
		if (!identity) {
			throw new Error("Not authenticated");
		}
		const userId = identity.subject;

		const profile = await ctx.db
			.query("profiles")
			.withIndex("by_userId", (q) => q.eq("userId", userId))
			.first();

		// If profile doesn't exist, create it
		if (!profile) {
			if (!args.username) {
				throw new Error("Username is required to create profile");
			}

			const username = args.username;

			// Check if username is available
			const existingProfile = await ctx.db
				.query("profiles")
				.withIndex("by_username", (q) => q.eq("username", username))
				.first();

			if (existingProfile) {
				throw new Error("Username already taken");
			}

			// Get auth user for default values
			const authUser = await authComponent.getAuthUser(ctx);

			// Create the profile
			// Name is required, use username as fallback if no name provided
			const now = Date.now();
			const profileId = await ctx.db.insert("profiles", {
				userId,
				name: args.name ?? authUser?.name ?? username, // Use username as fallback
				username,
				imageUrl: authUser?.image ?? undefined,
				createdAt: now,
				updatedAt: now,
			});

			return await ctx.db.get(profileId);
		}

		// If username is being changed, check if it's available
		if (args.username && args.username !== profile.username) {
			const newUsername = args.username;
			const existingProfile = await ctx.db
				.query("profiles")
				.withIndex("by_username", (q) => q.eq("username", newUsername))
				.first();

			if (existingProfile && existingProfile._id !== profile._id) {
				throw new Error("Username already taken");
			}
		}

		const updates: {
			name?: string;
			username?: string;
			updatedAt: number;
		} = {
			updatedAt: Date.now(),
		};

		if (args.name !== undefined) {
			updates.name = args.name;
		}

		if (args.username !== undefined) {
			updates.username = args.username;
		}

		await ctx.db.patch(profile._id, updates);

		return await ctx.db.get(profile._id);
	},
});

/**
 * Generate upload URL for profile photo
 */
export const generateUploadUrl = mutation({
	args: {},
	handler: async (ctx) => {
		const identity = await ctx.auth.getUserIdentity();
		if (!identity) {
			throw new Error("Not authenticated");
		}

		return await ctx.storage.generateUploadUrl();
	},
});

/**
 * Update profile image after upload
 */
export const updateProfileImage = mutation({
	args: {
		storageId: v.id("_storage"),
	},
	handler: async (ctx, args) => {
		const identity = await ctx.auth.getUserIdentity();
		if (!identity) {
			throw new Error("Not authenticated");
		}
		const userId = identity.subject;

		const profile = await ctx.db
			.query("profiles")
			.withIndex("by_userId", (q) => q.eq("userId", userId))
			.first();

		if (!profile) {
			throw new Error("Profile not found");
		}

		// Get the URL from storage
		const imageUrl = await ctx.storage.getUrl(args.storageId);

		// Update both imageStorageId and imageUrl
		// imageStorageId is the source of truth, imageUrl is for convenience
		await ctx.db.patch(profile._id, {
			imageStorageId: args.storageId,
			imageUrl: imageUrl ?? undefined,
			updatedAt: Date.now(),
		});

		return await ctx.db.get(profile._id);
	},
});

/**
 * Get profile image URL
 */
export const getProfileImageUrl = query({
	args: {
		storageId: v.id("_storage"),
	},
	handler: async (ctx, args) => {
		return await ctx.storage.getUrl(args.storageId);
	},
});

/**
 * Validation: Check for duplicate profiles
 * Returns users who have more than one profile (should be empty)
 */
export const findDuplicateProfiles = query({
	args: {},
	handler: async (ctx) => {
		const profiles = await ctx.db.query("profiles").collect();

		// Group by userId
		const userIdMap = new Map<string, number>();
		for (const profile of profiles) {
			const count = userIdMap.get(profile.userId) || 0;
			userIdMap.set(profile.userId, count + 1);
		}

		// Find duplicates
		const duplicates: Array<{ userId: string; count: number }> = [];
		for (const [userId, count] of userIdMap.entries()) {
			if (count > 1) {
				duplicates.push({ userId, count });
			}
		}

		return {
			totalProfiles: profiles.length,
			uniqueUsers: userIdMap.size,
			duplicates,
			hasDuplicates: duplicates.length > 0,
		};
	},
});

/**
 * Internal mutation: Delete duplicate profiles (keep oldest)
 * Only keeps the first profile created for each user
 */
export const removeDuplicateProfiles = internalMutation({
	args: {},
	handler: async (ctx) => {
		const profiles = await ctx.db.query("profiles").collect();

		// Group by userId
		const userIdMap = new Map<string, Array<(typeof profiles)[0]>>();
		for (const profile of profiles) {
			const existing = userIdMap.get(profile.userId) || [];
			existing.push(profile);
			userIdMap.set(profile.userId, existing);
		}

		let duplicatesRemoved = 0;
		const errors: string[] = [];

		// For each user with multiple profiles, keep the oldest
		for (const [userId, userProfiles] of userIdMap.entries()) {
			if (userProfiles.length <= 1) continue;

			// Sort by createdAt (oldest first)
			userProfiles.sort((a, b) => a.createdAt - b.createdAt);

			// Keep the first (oldest), delete the rest
			for (let i = 1; i < userProfiles.length; i++) {
				try {
					await ctx.db.delete(userProfiles[i]._id);
					duplicatesRemoved++;
				} catch (error) {
					errors.push(
						`Error deleting duplicate profile for user ${userId}: ${error instanceof Error ? error.message : String(error)}`,
					);
				}
			}
		}

		return {
			totalProfiles: profiles.length,
			uniqueUsers: userIdMap.size,
			duplicatesRemoved,
			errors,
		};
	},
});
