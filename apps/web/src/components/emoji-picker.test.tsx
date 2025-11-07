import { render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { EmojiPicker } from "./emoji-picker";

describe("EmojiPicker", () => {
	const mockOnEmojiSelect = vi.fn();

	afterEach(() => {
		mockOnEmojiSelect.mockClear();
	});

	describe("rendering", () => {
		it("should render the emoji picker button", () => {
			render(<EmojiPicker onEmojiSelect={mockOnEmojiSelect} />);
			const button = screen.getByRole("button");
			expect(button).toBeInTheDocument();
		});

		it("should render smile icon", () => {
			render(<EmojiPicker onEmojiSelect={mockOnEmojiSelect} />);
			const button = screen.getByRole("button");
			expect(button.querySelector("svg")).toBeInTheDocument();
		});

		it("should not show emoji list initially", () => {
			render(<EmojiPicker onEmojiSelect={mockOnEmojiSelect} />);
			// The dropdown content should not be visible initially
			const emojiButtons = screen.queryAllByRole("button");
			// Only the trigger button should be visible
			expect(emojiButtons.length).toBe(1);
		});
	});

	describe("interaction", () => {
		it("should open emoji picker when button is clicked", async () => {
			const user = userEvent.setup();
			render(<EmojiPicker onEmojiSelect={mockOnEmojiSelect} />);

			const triggerButton = screen.getByRole("button");
			await user.click(triggerButton);

			// Wait for the dropdown to open and emojis to render
			await waitFor(() => {
				const buttons = screen.getAllByRole("button");
				// Should have trigger button + emoji buttons
				expect(buttons.length).toBeGreaterThan(1);
			});
		});

		it("should call onEmojiSelect when an emoji is clicked", async () => {
			const user = userEvent.setup();
			render(<EmojiPicker onEmojiSelect={mockOnEmojiSelect} />);

			const triggerButton = screen.getByRole("button");
			await user.click(triggerButton);

			// Wait for emojis to appear
			await waitFor(() => {
				const buttons = screen.getAllByRole("button");
				expect(buttons.length).toBeGreaterThan(1);
			});

			// Get all buttons (excluding trigger)
			const allButtons = screen.getAllByRole("button");
			const emojiButtons = allButtons.slice(1); // Skip the trigger button

			// Click the first emoji button
			await user.click(emojiButtons[0]);

			expect(mockOnEmojiSelect).toHaveBeenCalledTimes(1);
			expect(typeof mockOnEmojiSelect.mock.calls[0][0]).toBe("string");
		});

		it("should close picker after selecting an emoji", async () => {
			const user = userEvent.setup();
			render(<EmojiPicker onEmojiSelect={mockOnEmojiSelect} />);

			const triggerButton = screen.getByRole("button");
			await user.click(triggerButton);

			await waitFor(() => {
				const buttons = screen.getAllByRole("button");
				expect(buttons.length).toBeGreaterThan(1);
			});

			const allButtons = screen.getAllByRole("button");
			const emojiButtons = allButtons.slice(1);

			await user.click(emojiButtons[0]);

			// Wait for picker to close
			await waitFor(() => {
				const buttons = screen.getAllByRole("button");
				// Should only have the trigger button visible
				expect(buttons.length).toBe(1);
			});
		});
	});

	describe("emoji categories", () => {
		it("should render emojis from all categories", async () => {
			const user = userEvent.setup();
			render(<EmojiPicker onEmojiSelect={mockOnEmojiSelect} />);

			const triggerButton = screen.getByRole("button");
			await user.click(triggerButton);

			await waitFor(() => {
				const buttons = screen.getAllByRole("button");
				// Should have many emoji buttons (at least from the categories defined)
				expect(buttons.length).toBeGreaterThan(50);
			});
		});

		it("should include smiley emojis", async () => {
			const user = userEvent.setup();
			render(<EmojiPicker onEmojiSelect={mockOnEmojiSelect} />);

			const triggerButton = screen.getByRole("button");
			await user.click(triggerButton);

			await waitFor(() => {
				const allButtons = screen.getAllByRole("button");
				const emojiButtons = allButtons.slice(1);
				const emojiTexts = emojiButtons.map((btn) => btn.textContent);

				// Check for some common smileys
				expect(emojiTexts.some((text) => text?.includes("😀"))).toBe(true);
			});
		});

		it("should include gesture emojis", async () => {
			const user = userEvent.setup();
			render(<EmojiPicker onEmojiSelect={mockOnEmojiSelect} />);

			const triggerButton = screen.getByRole("button");
			await user.click(triggerButton);

			await waitFor(() => {
				const allButtons = screen.getAllByRole("button");
				const emojiButtons = allButtons.slice(1);
				const emojiTexts = emojiButtons.map((btn) => btn.textContent);

				// Check for some common gestures
				expect(emojiTexts.some((text) => text?.includes("👋"))).toBe(true);
			});
		});

		it("should include object emojis", async () => {
			const user = userEvent.setup();
			render(<EmojiPicker onEmojiSelect={mockOnEmojiSelect} />);

			const triggerButton = screen.getByRole("button");
			await user.click(triggerButton);

			await waitFor(() => {
				const allButtons = screen.getAllByRole("button");
				const emojiButtons = allButtons.slice(1);
				const emojiTexts = emojiButtons.map((btn) => btn.textContent);

				// Check for some common objects/symbols
				expect(emojiTexts.some((text) => text?.includes("❤️"))).toBe(true);
			});
		});
	});

	describe("accessibility", () => {
		it("should have proper button type", () => {
			render(<EmojiPicker onEmojiSelect={mockOnEmojiSelect} />);
			const button = screen.getByRole("button");
			expect(button).toHaveAttribute("type", "button");
		});

		it("should be keyboard accessible", async () => {
			const user = userEvent.setup();
			render(<EmojiPicker onEmojiSelect={mockOnEmojiSelect} />);

			const triggerButton = screen.getByRole("button");

			// Focus the button
			triggerButton.focus();
			expect(triggerButton).toHaveFocus();

			// Press Enter to open
			await user.keyboard("{Enter}");

			await waitFor(() => {
				const buttons = screen.getAllByRole("button");
				expect(buttons.length).toBeGreaterThan(1);
			});
		});
	});

	describe("edge cases", () => {
		it("should handle rapid clicks", async () => {
			const user = userEvent.setup();
			render(<EmojiPicker onEmojiSelect={mockOnEmojiSelect} />);

			const triggerButton = screen.getByRole("button");

			// Click multiple times rapidly
			await user.click(triggerButton);
			await user.click(triggerButton);
			await user.click(triggerButton);

			// Should handle gracefully without errors
			expect(triggerButton).toBeInTheDocument();
		});

		it("should handle selecting multiple emojis in sequence", async () => {
			const user = userEvent.setup();
			render(<EmojiPicker onEmojiSelect={mockOnEmojiSelect} />);

			const triggerButton = screen.getByRole("button");

			// Select first emoji
			await user.click(triggerButton);
			await waitFor(() => {
				const buttons = screen.getAllByRole("button");
				expect(buttons.length).toBeGreaterThan(1);
			});

			let allButtons = screen.getAllByRole("button");
			await user.click(allButtons[1]);

			// Select second emoji
			await user.click(triggerButton);
			await waitFor(() => {
				const buttons = screen.getAllByRole("button");
				expect(buttons.length).toBeGreaterThan(1);
			});

			allButtons = screen.getAllByRole("button");
			await user.click(allButtons[2]);

			expect(mockOnEmojiSelect).toHaveBeenCalledTimes(2);
		});

		it("should not call onEmojiSelect when clicking outside", async () => {
			const user = userEvent.setup();
			const { container } = render(
				<EmojiPicker onEmojiSelect={mockOnEmojiSelect} />,
			);

			const triggerButton = screen.getByRole("button");
			await user.click(triggerButton);

			// Click outside
			await user.click(container);

			expect(mockOnEmojiSelect).not.toHaveBeenCalled();
		});
	});

	describe("callback validation", () => {
		it("should pass string emoji to callback", async () => {
			const user = userEvent.setup();
			render(<EmojiPicker onEmojiSelect={mockOnEmojiSelect} />);

			const triggerButton = screen.getByRole("button");
			await user.click(triggerButton);

			await waitFor(() => {
				const buttons = screen.getAllByRole("button");
				expect(buttons.length).toBeGreaterThan(1);
			});

			const allButtons = screen.getAllByRole("button");
			const emojiButton = allButtons[1];
			const emojiText = emojiButton.textContent;

			await user.click(emojiButton);

			expect(mockOnEmojiSelect).toHaveBeenCalledWith(emojiText);
		});

		it("should call callback exactly once per click", async () => {
			const user = userEvent.setup();
			render(<EmojiPicker onEmojiSelect={mockOnEmojiSelect} />);

			const triggerButton = screen.getByRole("button");
			await user.click(triggerButton);

			await waitFor(() => {
				const buttons = screen.getAllByRole("button");
				expect(buttons.length).toBeGreaterThan(1);
			});

			const allButtons = screen.getAllByRole("button");
			await user.click(allButtons[1]);

			expect(mockOnEmojiSelect).toHaveBeenCalledTimes(1);
		});
	});
});