import { api } from "@tanstack-convex-hackaton/backend/convex/_generated/api";
import { useMutation } from "convex/react";
import { X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "./ui/button";
import { Card } from "./ui/card";
import { Input } from "./ui/input";
import { Label } from "./ui/label";

interface JoinChannelModalProps {
	isOpen: boolean;
	onClose: () => void;
	onSuccess?: () => void;
}

export function JoinChannelModal({
	isOpen,
	onClose,
	onSuccess,
}: JoinChannelModalProps) {
	const [joinCode, setJoinCode] = useState("");
	const [isSubmitting, setIsSubmitting] = useState(false);
	const requestToJoin = useMutation(api.joinRequests.requestToJoin);

	if (!isOpen) return null;

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!joinCode.trim()) return;

		setIsSubmitting(true);

		try {
			const result = await requestToJoin({
				joinCode: joinCode.trim().toUpperCase(),
			});

			// Show generic success message regardless of whether channel exists
			// This prevents channel enumeration attacks
			if (result.channelName) {
				toast.success(
					`Join request sent to "${result.channelName}". Waiting for approval.`,
				);
			} else {
				toast.success(
					"If the channel exists, your request has been sent. You'll be notified if approved.",
				);
			}
			setJoinCode("");
			onClose();
			onSuccess?.();
		} catch (error) {
			// Only show error for non-channel-related issues (e.g., already a member, already requested)
			if (error instanceof Error) {
				// Check if it's a channel-related error that we should handle generically
				if (error.message.includes("Invalid join code")) {
					toast.success(
						"If the channel exists, your request has been sent. You'll be notified if approved.",
					);
					setJoinCode("");
					onClose();
					onSuccess?.();
				} else {
					toast.error(error.message);
				}
			} else {
				toast.error("Failed to send join request");
			}
		} finally {
			setIsSubmitting(false);
		}
	};

	const handleOverlayClick = (e: React.MouseEvent) => {
		if (e.target === e.currentTarget) {
			onClose();
		}
	};

	const handleKeyDown = (e: React.KeyboardEvent) => {
		if (e.key === "Escape") {
			onClose();
		}
	};

	return (
		<div
			className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
			onClick={handleOverlayClick}
			onKeyDown={handleKeyDown}
			role="dialog"
			aria-modal="true"
			tabIndex={-1}
		>
			<Card className="relative w-full max-w-md p-6">
				<button
					type="button"
					onClick={onClose}
					className="absolute top-4 right-4 text-muted-foreground transition-colors hover:text-foreground"
				>
					<X className="h-5 w-5" />
				</button>

				<h2 className="mb-4 font-semibold text-2xl">Join Channel</h2>
				<p className="mb-6 text-muted-foreground text-sm">
					Enter the 8-character channel code to request access
				</p>

				<form onSubmit={handleSubmit} className="space-y-4">
					<div className="space-y-2">
						<Label htmlFor="joinCode">Channel Code</Label>
						<Input
							id="joinCode"
							type="text"
							value={joinCode}
							onChange={(e) =>
								setJoinCode(e.target.value.toUpperCase().slice(0, 8))
							}
							placeholder="ABC12XYZ"
							maxLength={8}
							className="text-center font-mono text-lg uppercase tracking-widest"
							autoFocus
							disabled={isSubmitting}
						/>
						<p className="text-muted-foreground text-xs">
							8 characters (letters and numbers)
						</p>
					</div>

					<div className="flex gap-3">
						<Button
							type="submit"
							className="flex-1"
							disabled={joinCode.trim().length !== 8 || isSubmitting}
						>
							{isSubmitting ? "Sending..." : "Request to Join"}
						</Button>
						<Button
							type="button"
							variant="outline"
							onClick={onClose}
							disabled={isSubmitting}
						>
							Cancel
						</Button>
					</div>
				</form>
			</Card>
		</div>
	);
}
