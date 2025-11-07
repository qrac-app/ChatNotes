import { describe, expect, it } from "vitest";
import { cn, getDisplayName, getInitials, getUserColor } from "./utils";

describe("cn utility function", () => {
	it("should merge class names correctly", () => {
		expect(cn("foo", "bar")).toBe("foo bar");
	});

	it("should handle conditional classes", () => {
		expect(cn("foo", false && "bar", "baz")).toBe("foo baz");
	});

	it("should merge Tailwind classes correctly", () => {
		expect(cn("px-2 py-1", "px-4")).toBe("py-1 px-4");
	});

	it("should handle undefined and null values", () => {
		expect(cn("foo", undefined, null, "bar")).toBe("foo bar");
	});

	it("should handle arrays of classes", () => {
		expect(cn(["foo", "bar"], "baz")).toBe("foo bar baz");
	});

	it("should handle empty input", () => {
		expect(cn()).toBe("");
	});

	it("should handle objects with conditional classes", () => {
		expect(cn({ foo: true, bar: false, baz: true })).toBe("foo baz");
	});

	it("should deduplicate and merge Tailwind variants", () => {
		expect(cn("hover:bg-blue-500", "hover:bg-red-500")).toBe(
			"hover:bg-red-500",
		);
	});
});

describe("getUserColor", () => {
	it("should return consistent color for same userId", () => {
		const userId = "user123";
		const color1 = getUserColor(userId);
		const color2 = getUserColor(userId);
		expect(color1).toBe(color2);
	});

	it("should return a valid hex color", () => {
		const color = getUserColor("user123");
		expect(color).toMatch(/^#[0-9a-f]{6}$/i);
	});

	it("should return different colors for different users", () => {
		const color1 = getUserColor("user1");
		const color2 = getUserColor("user2");
		const color3 = getUserColor("user3");

		// At least some should be different (not guaranteed all will be different due to hashing)
		const colors = [color1, color2, color3];
		const uniqueColors = new Set(colors);
		expect(uniqueColors.size).toBeGreaterThan(1);
	});

	it("should handle empty string", () => {
		const color = getUserColor("");
		expect(color).toMatch(/^#[0-9a-f]{6}$/i);
	});

	it("should handle very long userIds", () => {
		const longId = "a".repeat(1000);
		const color = getUserColor(longId);
		expect(color).toMatch(/^#[0-9a-f]{6}$/i);
	});

	it("should handle special characters in userId", () => {
		const specialId = "user@#$%^&*()123";
		const color = getUserColor(specialId);
		expect(color).toMatch(/^#[0-9a-f]{6}$/i);
	});

	it("should return one of the predefined colors", () => {
		const predefinedColors = [
			"#3b82f6",
			"#8b5cf6",
			"#ec4899",
			"#f59e0b",
			"#10b981",
			"#06b6d4",
			"#ef4444",
			"#6366f1",
			"#14b8a6",
			"#f97316",
		];

		const color = getUserColor("testUser");
		expect(predefinedColors).toContain(color);
	});

	it("should distribute colors evenly across different userIds", () => {
		const colors = Array.from({ length: 100 }, (_, i) =>
			getUserColor(`user${i}`),
		);
		const uniqueColors = new Set(colors);

		// Should use multiple colors from the palette
		expect(uniqueColors.size).toBeGreaterThan(5);
	});
});

describe("getInitials", () => {
	describe("with name parameter", () => {
		it("should return first letter of single word name", () => {
			expect(getInitials("John")).toBe("J");
		});

		it("should return first and last initials for two word name", () => {
			expect(getInitials("John Doe")).toBe("JD");
		});

		it("should return first and last initials for three word name", () => {
			expect(getInitials("John Middle Doe")).toBe("JD");
		});

		it("should return first and last initials for multiple word name", () => {
			expect(getInitials("John Paul George Ringo")).toBe("JR");
		});

		it("should handle names with extra whitespace", () => {
			expect(getInitials("  John   Doe  ")).toBe("JD");
		});

		it("should convert to uppercase", () => {
			expect(getInitials("john doe")).toBe("JD");
		});

		it("should handle single character name", () => {
			expect(getInitials("J")).toBe("J");
		});

		it("should handle names with multiple spaces between words", () => {
			expect(getInitials("John    Doe")).toBe("JD");
		});
	});

	describe("with email parameter", () => {
		it("should return first letter of email when name is null", () => {
			expect(getInitials(null, "john@example.com")).toBe("J");
		});

		it("should return first letter of email when name is undefined", () => {
			expect(getInitials(undefined, "test@example.com")).toBe("T");
		});

		it("should prefer name over email", () => {
			expect(getInitials("John Doe", "jane@example.com")).toBe("JD");
		});

		it("should convert email initial to uppercase", () => {
			expect(getInitials(null, "alice@example.com")).toBe("A");
		});

		it("should handle empty string name by using email", () => {
			expect(getInitials("", "bob@example.com")).toBe("B");
		});

		it("should handle whitespace-only name by using email", () => {
			expect(getInitials("   ", "charlie@example.com")).toBe("C");
		});
	});

	describe("fallback behavior", () => {
		it("should return '?' when both name and email are null", () => {
			expect(getInitials(null, null)).toBe("?");
		});

		it("should return '?' when both name and email are undefined", () => {
			expect(getInitials(undefined, undefined)).toBe("?");
		});

		it("should return '?' when name is empty and email is null", () => {
			expect(getInitials("", null)).toBe("?");
		});

		it("should return '?' when name is whitespace and email is undefined", () => {
			expect(getInitials("   ", undefined)).toBe("?");
		});
	});

	describe("edge cases", () => {
		it("should handle Unicode characters in name", () => {
			expect(getInitials("José García")).toBe("JG");
		});

		it("should handle emoji in name", () => {
			expect(getInitials("😀 Test")).toBe("😀T");
		});

		it("should handle numbers in name", () => {
			expect(getInitials("User 123")).toBe("U1");
		});

		it("should handle special characters", () => {
			expect(getInitials("O'Brien")).toBe("O");
		});

		it("should handle hyphenated names", () => {
			expect(getInitials("Mary-Jane Watson")).toBe("MW");
		});
	});
});

describe("getDisplayName", () => {
	describe("with name parameter", () => {
		it("should return name when provided", () => {
			expect(getDisplayName("John Doe", "john@example.com", "user123")).toBe(
				"John Doe",
			);
		});

		it("should prefer name over email", () => {
			expect(getDisplayName("Alice", "bob@example.com", "user456")).toBe(
				"Alice",
			);
		});

		it("should handle name with whitespace", () => {
			expect(
				getDisplayName("  John Doe  ", "john@example.com", "user123"),
			).toBe("  John Doe  ");
		});
	});

	describe("with email parameter", () => {
		it("should return email username when name is null", () => {
			expect(getDisplayName(null, "john@example.com", "user123")).toBe("john");
		});

		it("should return email username when name is undefined", () => {
			expect(getDisplayName(undefined, "alice@example.com", "user456")).toBe(
				"alice",
			);
		});

		it("should extract username from email with multiple @ signs", () => {
			expect(getDisplayName(null, "user@test@example.com", "user789")).toBe(
				"user",
			);
		});

		it("should handle email with no @ sign gracefully", () => {
			expect(getDisplayName(null, "notanemail", "user123")).toBe("notanemail");
		});

		it("should handle empty username in email", () => {
			expect(getDisplayName(null, "@example.com", "user123")).toBe("");
		});

		it("should handle email with special characters", () => {
			expect(getDisplayName(null, "user.name+tag@example.com", "user123")).toBe(
				"user.name+tag",
			);
		});
	});

	describe("fallback to userId", () => {
		it("should return truncated userId when name and email are null", () => {
			expect(getDisplayName(null, null, "user123456789")).toBe(
				"User user1234",
			);
		});

		it("should return truncated userId when name and email are undefined", () => {
			expect(getDisplayName(undefined, undefined, "abcdefghijklmnop")).toBe(
				"User abcdefgh",
			);
		});

		it("should handle short userId", () => {
			expect(getDisplayName(null, null, "u12")).toBe("User u12");
		});

		it("should handle empty name and email", () => {
			expect(getDisplayName("", "", "user123456")).toBe("User user1234");
		});

		it("should truncate userId to 8 characters", () => {
			const displayName = getDisplayName(null, null, "verylonguserid12345");
			expect(displayName).toBe("User verylong");
		});
	});

	describe("priority order", () => {
		it("should prioritize name > email > userId", () => {
			expect(
				getDisplayName("John Doe", "john@example.com", "user123"),
			).toBe("John Doe");
			expect(getDisplayName(null, "john@example.com", "user123")).toBe("john");
			expect(getDisplayName(null, null, "user12345678")).toBe("User user1234");
		});

		it("should skip empty string name and use email", () => {
			expect(getDisplayName("", "john@example.com", "user123")).toBe("john");
		});

		it("should skip whitespace-only name and use email", () => {
			expect(getDisplayName("   ", "alice@example.com", "user456")).toBe(
				"alice",
			);
		});
	});

	describe("edge cases", () => {
		it("should handle Unicode characters in name", () => {
			expect(getDisplayName("José García", null, "user123")).toBe(
				"José García",
			);
		});

		it("should handle emoji in name", () => {
			expect(getDisplayName("😀 Happy User", null, "user123")).toBe(
				"😀 Happy User",
			);
		});

		it("should handle very long names", () => {
			const longName = "A".repeat(1000);
			expect(getDisplayName(longName, null, "user123")).toBe(longName);
		});

		it("should handle very long emails", () => {
			const longEmail = `${"a".repeat(500)}@example.com`;
			expect(getDisplayName(null, longEmail, "user123")).toBe("a".repeat(500));
		});
	});
});