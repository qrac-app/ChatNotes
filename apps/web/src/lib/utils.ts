import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
	return twMerge(clsx(inputs));
}

/**
 * Generate a consistent color for a user ID
 * Returns a color from a predefined palette
 */
export function getUserColor(userId: string): string {
	// Predefined beautiful colors
	const colors = [
		"#3b82f6", // Blue
		"#8b5cf6", // Purple
		"#ec4899", // Pink
		"#f59e0b", // Amber
		"#10b981", // Emerald
		"#06b6d4", // Cyan
		"#ef4444", // Red
		"#6366f1", // Indigo
		"#14b8a6", // Teal
		"#f97316", // Orange
	];

	// Hash the userId to get a consistent index
	let hash = 0;
	for (let i = 0; i < userId.length; i++) {
		hash = userId.charCodeAt(i) + ((hash << 5) - hash);
	}
	const index = Math.abs(hash) % colors.length;
	return colors[index];
}

/**
 * Get initials from a name or email
 */
export function getInitials(
	name: string | null | undefined,
	email?: string | null,
): string {
	if (name) {
		const trimmed = name.trim();
		if (trimmed) {
			const parts = trimmed.split(/\s+/);
			if (parts.length >= 2) {
				return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
			}
			return trimmed[0].toUpperCase();
		}
	}
	if (email) {
		return email[0].toUpperCase();
	}
	return "?";
}

/**
 * Get display name from user data
 */
export function getDisplayName(
	name: string | null | undefined,
	email: string | null | undefined,
	userId: string,
): string {
	if (name) return name;
	if (email) return email.split("@")[0];
	return `User ${userId.slice(0, 8)}`;
}
