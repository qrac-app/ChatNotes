import { api } from "@tanstack-convex-hackaton/backend/convex/_generated/api";
import { useMutation } from "convex/react";
import { useState } from "react";
import { toast } from "sonner";
import { JoinChannelForm } from "./join-channel-form";
import { Button } from "./ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "./ui/dialog";

interface JoinChannelDialogProps {
	isOpen: boolean;
	onClose: () => void;
	onSuccess?: () => void;
}

export function JoinChannelDialog({
	isOpen,
	onClose,
	onSuccess,
}: JoinChannelDialogProps) {
	const [joinCode, setJoinCode] = useState("");
	const [isSubmitting, setIsSubmitting] = useState(false);
	const requestToJoin = useMutation(api.joinRequests.requestToJoin);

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

	return (
		<Dialog open={isOpen} onOpenChange={onClose}>
			<DialogContent className="sm:max-w-md">
				<DialogHeader>
					<DialogTitle>Join Channel</DialogTitle>
					<DialogDescription>
						Enter the 8-character channel code to request access
					</DialogDescription>
				</DialogHeader>

				<JoinChannelForm
					joinCode={joinCode}
					setJoinCode={setJoinCode}
					isSubmitting={isSubmitting}
					onSubmit={handleSubmit}
				/>

				<DialogFooter>
					<Button
						type="button"
						variant="outline"
						onClick={onClose}
						disabled={isSubmitting}
					>
						Cancel
					</Button>
					<Button
						type="submit"
						form="join-channel-form"
						disabled={joinCode.trim().length !== 8 || isSubmitting}
					>
						{isSubmitting ? "Sending..." : "Request to Join"}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
