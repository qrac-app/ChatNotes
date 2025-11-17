import { mutation } from "./_generated/server";

/**
 * Generate a unique username from a name and random string
 * Format: "name-randomid" (e.g., "cristian-2d2dd9k2d9a")
 */
function generateUsername(name?: string | null): string {
	const baseName = name ? name.toLowerCase().replace(/[^a-z0-9]/g, "") : "user";
	const randomString = Math.random().toString(36).substring(2, 12);
	return `${baseName}-${randomString}`;
}

// /**
//  * Generate a unique 8-character alphanumeric code (A-Z, 0-9)
//  */
// function generateJoinCode(): string {
// 	const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
// 	let code = "";
// 	for (let i = 0; i < 8; i++) {
// 		code += chars.charAt(Math.floor(Math.random() * chars.length));
// 	}
// 	return code;
// }

/**
 * Migration: Add join codes to all existing channels and set them as private
 * Also add channel owners as members
 * THIS SCRIPT IS NOT USED ANYMORE
 */
// export const migrateChannelsToPrivate = mutation({
// 	args: {},
// 	handler: async (ctx) => {
// 		const identity = await ctx.auth.getUserIdentity();
// 		if (!identity) {
// 			throw new Error("Not authenticated");
// 		}

// 		// Get all existing groups/channels
// 		const groups = await ctx.db.query("groups").collect();

// 		const results = {
// 			total: groups.length,
// 			updated: 0,
// 			errors: [] as string[],
// 		};

// 		for (const group of groups) {
// 			try {
// 				// Generate a unique join code
// 				let joinCode = generateJoinCode();
// 				let attempts = 0;
// 				const maxAttempts = 10;

// 				// Ensure the join code is unique
// 				while (attempts < maxAttempts) {
// 					const existing = await ctx.db
// 						.query("groups")
// 						.withIndex("by_joinCode", (q) => q.eq("joinCode", joinCode))
// 						.first();

// 					if (!existing) {
// 						break;
// 					}

// 					joinCode = generateJoinCode();
// 					attempts++;
// 				}

// 				if (attempts === maxAttempts) {
// 					results.errors.push(
// 						`Failed to generate unique code for ${group.name}`,
// 					);
// 					continue;
// 				}

// 				// Update the group with join code and set as private
// 				await ctx.db.patch(group._id, {
// 					joinCode,
// 					isPrivate: true,
// 				});

// 				// Add the owner as a member if not already added
// 				const existingMembership = await ctx.db
// 					.query("channelMembers")
// 					.withIndex("by_channelId_userId", (q) =>
// 						q.eq("channelId", group._id).eq("userId", group.ownerId),
// 					)
// 					.first();

// 				if (!existingMembership) {
// 					await ctx.db.insert("channelMembers", {
// 						channelId: group._id,
// 						userId: group.ownerId,
// 						role: "owner",
// 						joinedAt: group.createdAt,
// 					});
// 				}

// 				results.updated++;
// 			} catch (error) {
// 				results.errors.push(
// 					`Error updating ${group.name}: ${error instanceof Error ? error.message : String(error)}`,
// 				);
// 			}
// 		}

// 		return results;
// 	},
// });

/**
 * Migration: Ensure current user has a profile
 * Call this migration as each user logs in to gradually populate profiles
 */
// don't use this migration
// export const ensureCurrentUserProfile = mutation({
// 	args: {},
// 	handler: async (ctx) => {
// 		const identity = await ctx.auth.getUserIdentity();
// 		if (!identity) {
// 			throw new Error("Not authenticated");
// 		}

// 		const userId = identity.subject;

// 		// Check if profile already exists
// 		const existingProfile = await ctx.db
// 			.query("profiles")
// 			.withIndex("by_userId", (q) => q.eq("userId", userId))
// 			.first();

// 		if (existingProfile) {
// 			return {
// 				created: false,
// 				profileId: existingProfile._id,
// 				message: "Profile already exists",
// 			};
// 		}

// 		// Get user data from better-auth
// 		const authUser = await authComponent.getAuthUser(ctx);
// 		if (!authUser) {
// 			throw new Error("User not found in better-auth");
// 		}

// 		// Generate a unique username
// 		let username = generateUsername(authUser.name);
// 		let attempts = 0;
// 		const maxAttempts = 10;

// 		while (attempts < maxAttempts) {
// 			const existing = await ctx.db
// 				.query("profiles")
// 				.withIndex("by_username", (q) => q.eq("username", username))
// 				.first();

// 			if (!existing) break;

// 			username = generateUsername(authUser.name);
// 			attempts++;
// 		}

// 		if (attempts === maxAttempts) {
// 			// Fallback to userId-based username
// 			username = `user-${userId.slice(0, 8)}`;
// 		}

// 		// Create the profile
// 		const now = Date.now();
// 		const profileId = await ctx.db.insert("profiles", {
// 			userId,
// 			name: authUser.name ?? undefined,
// 			username,
// 			imageUrl: authUser.image ?? undefined,
// 			createdAt: now,
// 			updatedAt: now,
// 		});

// 		return {
// 			created: true,
// 			profileId,
// 			message: "Profile created successfully",
// 		};
// 	},
// });

/**
 * Migration: Generate usernames for existing profiles who don't have one
 */
export const generateUsernamesForExistingProfiles = mutation({
	args: {},
	handler: async (ctx) => {
		const identity = await ctx.auth.getUserIdentity();
		if (!identity) {
			throw new Error("Not authenticated");
		}

		// Get all profiles from the database
		const profiles = await ctx.db.query("profiles").collect();

		const results = {
			total: profiles.length,
			updated: 0,
			skipped: 0,
			errors: [] as string[],
		};

		for (const profile of profiles) {
			try {
				// Skip if profile already has a username
				if (profile.username) {
					results.skipped++;
					continue;
				}

				// Generate a username
				let username = generateUsername(profile.name);
				let attempts = 0;
				const maxAttempts = 10;

				// Ensure the username is unique
				while (attempts < maxAttempts) {
					const existing = await ctx.db
						.query("profiles")
						.withIndex("by_username", (q) => q.eq("username", username))
						.first();

					if (!existing) {
						break;
					}

					username = generateUsername(profile.name);
					attempts++;
				}

				if (attempts === maxAttempts) {
					results.errors.push(
						`Failed to generate unique username for ${profile.name || profile.userId}`,
					);
					continue;
				}

				// Update the profile with the generated username
				await ctx.db.patch(profile._id, {
					username,
					updatedAt: Date.now(),
				});

				results.updated++;
			} catch (error) {
				results.errors.push(
					`Error updating profile ${profile.name || profile.userId}: ${error instanceof Error ? error.message : String(error)}`,
				);
			}
		}

		return results;
	},
});

/**
 * Migration: Convert messages to use profile IDs instead of user IDs
 * This migration updates all existing messages to include authorProfileId and completedByProfileId
 */
export const migrateMessagesToProfiles = mutation({
	args: {},
	handler: async (ctx) => {
		const identity = await ctx.auth.getUserIdentity();
		if (!identity) {
			throw new Error("Not authenticated");
		}

		// Get all messages
		const messages = await ctx.db.query("messages").collect();

		const results = {
			total: messages.length,
			updated: 0,
			skipped: 0,
			errors: [] as string[],
		};

		for (const message of messages) {
			try {
				// Skip if already migrated
				if (message.authorProfileId) {
					results.skipped++;
					continue;
				}

				// Find profile for author
				const authorProfile = await ctx.db
					.query("profiles")
					.withIndex("by_userId", (q) => q.eq("userId", message.authorId))
					.first();

				if (!authorProfile) {
					results.errors.push(
						`No profile found for author ${message.authorId} in message ${message._id}`,
					);
					continue;
				}

				// Prepare update object
				const updates: {
					authorProfileId: typeof authorProfile._id;
					completedByProfileId?: typeof authorProfile._id;
				} = {
					authorProfileId: authorProfile._id,
				};

				// If message has completedBy, find that profile too
				const completedByUserId = message.completedBy;
				if (completedByUserId) {
					const completedByProfile = await ctx.db
						.query("profiles")
						.withIndex("by_userId", (q) => q.eq("userId", completedByUserId))
						.first();

					if (completedByProfile) {
						updates.completedByProfileId = completedByProfile._id;
					} else {
						results.errors.push(
							`No profile found for completedBy ${completedByUserId} in message ${message._id}`,
						);
					}
				}

				// Update the message
				await ctx.db.patch(message._id, updates);
				results.updated++;
			} catch (error) {
				results.errors.push(
					`Error updating message ${message._id}: ${error instanceof Error ? error.message : String(error)}`,
				);
			}
		}

		return results;
	},
});
