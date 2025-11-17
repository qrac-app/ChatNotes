# Profile System Documentation

## Overview

This document explains how the profile system works in conjunction with better-auth, ensuring that every better-auth user has exactly one profile.

## Architecture

### Better-Auth Tables (Managed by @convex-dev/better-auth component)
- `users` - Core authentication data (email, password hash, etc.)
- `sessions` - Active user sessions
- `accounts` - OAuth accounts (Google, GitHub, etc.)
- `verifications` - Email verification tokens

### Profiles Table (Your custom data)
- `profiles` - User profile information
  - `userId` - Reference to better-auth user ID (unique)
  - `username` - Unique username (auto-generated)
  - `name` - Display name
  - `imageStorageId` - Convex storage ID for profile photo
  - `imageUrl` - Fallback URL for profile photo
  - `createdAt` - Profile creation timestamp
  - `updatedAt` - Last update timestamp

## Key Principles

### 1. One Profile Per User
- Each better-auth user has **exactly one** profile
- The `userId` field in profiles links to better-auth `users.id`
- Validation functions ensure no duplicates can be created

### 2. Automatic Profile Creation
Profiles are automatically created when:
- A user logs in for the first time
- `getCurrentProfile()` is called and no profile exists
- The `ensureCurrentUserProfile` migration is run

### 3. Lazy Creation with Temporary Profiles
When `getCurrentProfile()` is called and no profile exists:
1. A scheduled task is created to generate the profile (non-blocking)
2. A temporary profile is returned immediately for the UI
3. The actual profile is created within milliseconds
4. Next time the query runs, the real profile is returned

## Core Functions

### Profile Creation

```typescript
// Internal mutation - automatically creates profile
ensureProfileExists({ userId })
```
- Called internally when profile is needed
- Generates unique username
- Pulls data from better-auth user
- Idempotent (safe to call multiple times)

### Profile Queries

```typescript
// Get current user's profile (auto-creates if missing)
getCurrentProfile()

// Get profile by username
getProfileByUsername({ username })

// Get profile by userId
getProfileByUserId({ userId })
```

### Profile Updates

```typescript
// Update profile information
updateProfile({ name, username })

// Update profile photo
generateUploadUrl()
updateProfileImage({ storageId })
```

### Validation & Cleanup

```typescript
// Check for duplicate profiles (should return empty)
findDuplicateProfiles()

// Remove duplicate profiles (keeps oldest)
removeDuplicateProfiles()
```

## Data Flow

### User Sign Up/Sign In Flow

```
1. User signs up with better-auth
   └─> better-auth creates entry in users table
   
2. User is redirected to app
   └─> App calls getCurrentProfile()
   
3. getCurrentProfile() checks for profile
   ├─> Profile exists: Return profile + auth data
   └─> Profile missing:
       ├─> Schedule ensureProfileExists()
       ├─> Return temporary profile
       └─> Real profile created in background
       
4. Next render, real profile is returned
```

### Username Generation

```typescript
// Format: "name-randomstring"
// Example: "cristian-7k2d9x8a"

1. Take user's name (or "user" if missing)
2. Remove special characters
3. Add random 10-character suffix
4. Check for uniqueness
5. If collision, regenerate (up to 10 attempts)
6. If still collision, use: "user-{first8ofUserId}"
```

## Migrations

### Current User Profile Migration

```typescript
// Call this for each logged-in user to populate their profile
api.migrations.ensureCurrentUserProfile.mutate({})
```

This migration:
- Checks if current user has a profile
- Creates profile if missing
- Safe to run multiple times
- Should be called once per user

### Generate Usernames for Existing Profiles

```typescript
// Fix profiles that somehow don't have usernames
api.migrations.generateUsernamesForExistingProfiles.mutate({})
```

## Best Practices

### 1. Always Use getCurrentProfile() for Current User
```typescript
// ✅ Good - Auto-creates profile if needed
const profile = useQuery(api.profiles.getCurrentProfile);

// ❌ Bad - Won't auto-create
const profile = useQuery(api.profiles.getProfileByUserId, { userId });
```

### 2. Handle Temporary Profiles in UI
```typescript
const profile = useQuery(api.profiles.getCurrentProfile);

if (profile?._isTemporary) {
  // Show loading indicator
  // Profile is being created
}
```

### 3. Validate Profile Integrity Periodically
```typescript
// Check for duplicates in admin panel
const validation = useQuery(api.profiles.findDuplicateProfiles);

if (validation?.hasDuplicates) {
  // Alert admins
  // Run cleanup
}
```

### 4. Use Profiles for Display, Auth for Security
```typescript
// ✅ Good - Use profile for display name/username
const profile = await ctx.db.query("profiles")
  .withIndex("by_userId", (q) => q.eq("userId", authUser.id))
  .first();

// ✅ Good - Use better-auth for permissions/security
const authUser = await authComponent.getAuthUser(ctx);
if (authUser.emailVerified) { /* ... */ }
```

## Troubleshooting

### User has no profile

**Symptoms:**
- `getCurrentProfile()` returns null
- User can't access profile settings

**Solutions:**
1. Call `ensureCurrentUserProfile` migration
2. Check better-auth user exists
3. Verify userId format is correct

### Duplicate profiles detected

**Symptoms:**
- `findDuplicateProfiles()` shows duplicates
- User sees wrong username/data

**Solutions:**
1. Run `removeDuplicateProfiles()` (keeps oldest)
2. Investigate why duplicates were created
3. Check for race conditions in profile creation

### Username collision

**Symptoms:**
- Profile creation fails
- Username already taken error

**Solutions:**
- Automatic: System retries with new random suffix
- Manual: Use `user-{userId}` format as fallback
- The system has 10 retry attempts built-in

## Security Considerations

### 1. Profile Access Control
- Profiles are public data (username, name, photo)
- Don't store sensitive data in profiles
- Use better-auth tables for email, auth status

### 2. Profile Updates
- Only user can update their own profile
- Username uniqueness is enforced by index
- All mutations check authentication

### 3. Data Isolation
- Profile operations can't access auth data directly
- Must go through authComponent for user data
- Clear separation of concerns

## Schema

### Profiles Table Schema

```typescript
profiles: defineTable({
  userId: v.string(),        // Better Auth user ID
  name: v.optional(v.string()),
  username: v.string(),       // Unique
  imageStorageId: v.optional(v.id("_storage")),
  imageUrl: v.optional(v.string()),
  createdAt: v.number(),
  updatedAt: v.number(),
})
  .index("by_userId", ["userId"])
  .index("by_username", ["username"])
```

### Key Indexes
- `by_userId` - Fast lookup by better-auth user ID
- `by_username` - Username search and uniqueness check

## Testing Checklist

- [ ] New user signup creates profile automatically
- [ ] Existing user login returns correct profile
- [ ] Profile updates work correctly
- [ ] No duplicate profiles can be created
- [ ] Username generation handles collisions
- [ ] Temporary profiles are replaced with real ones
- [ ] Photo upload works
- [ ] Username uniqueness is enforced

## Future Enhancements

Potential improvements to consider:

1. **Custom Username Selection**
   - Allow users to choose username during signup
   - Validate against existing usernames
   - Still use auto-generation as fallback

2. **Profile Completeness**
   - Track if profile is "complete"
   - Prompt users to fill in missing info
   - Show progress indicator

3. **Profile Badges/Achievements**
   - Add badges array to profile
   - Track user achievements
   - Display in profile UI

4. **Profile Privacy Settings**
   - Allow users to hide certain profile fields
   - Control who can see profile
   - Public/private toggle

5. **Profile History**
   - Track profile changes over time
   - Show username history
   - Audit trail for updates

## Additional Notes

- Profile creation is idempotent - safe to call multiple times
- System handles race conditions gracefully
- Temporary profiles prevent UI flickering
- All profile operations are optimized for performance
- Better-auth and profiles are loosely coupled for flexibility

