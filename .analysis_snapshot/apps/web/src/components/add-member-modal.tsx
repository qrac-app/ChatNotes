import { api } from "@tanstack-convex-hackaton/backend/convex/_generated/api";
import type { Id } from "@tanstack-convex-hackaton/backend/convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import { Check, Loader2, Search, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "./ui/button";
import { Card } from "./ui/card";
import { Input } from "./ui/input";
import { Label } from "./ui/label";

interface AddMemberModalProps {
	isOpen: boolean;
	onClose: () => void;
	channelId: Id<"groups">;
	onSuccess?: () => void;
}

export function AddMemberModal({
	isOpen,
	onClose,
	channelId,
	onSuccess,
}: AddMemberModalProps) {
	const [username, setUsername] = useState("");
	const [isSubmitting, setIsSubmitting] = useState(false);
	const inviteMember = useMutation(api.memberInvitations.inviteMember);
	const userByUsername = useQuery(
		api.profiles.getProfileByUsername,
		username.trim().length > 0 ? { username: username.trim() } : "skip",
	);

	if (!isOpen) return null;

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!username.trim()) return;

		if (!userByUsername) {
			toast.error("User not found");
			return;
		}

		setIsSubmitting(true);

		try {
			await inviteMember({
				channelId,
				username: username.trim(),
			});

			toast.success(`Invitation sent to @${username.trim()}`);
			setUsername("");
			onClose();
			onSuccess?.();
		} catch (error) {
			if (error instanceof Error) {
				toast.error(error.message);
			} else {
				toast.error("Failed to send invitation");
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

	const userFound = userByUsername !== undefined && userByUsername !== null;
	const showNotFound =
		username.trim().length > 0 && userByUsername === null && !isSubmitting;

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

				<h2 className="mb-4 font-semibold text-2xl">Invite Member</h2>
				<p className="mb-6 text-muted-foreground text-sm">
					Enter the username of the person you want to invite to this channel
				</p>

				<form onSubmit={handleSubmit} className="space-y-4">
					<div className="space-y-2">
						<Label htmlFor="username">Username</Label>
						<div className="relative">
							<div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
								<Search className="h-4 w-4 text-muted-foreground" />
							</div>
							<Input
								id="username"
								type="text"
								value={username}
								onChange={(e) =>
									setUsername(
										e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""),
									)
								}
								placeholder="username"
								className="pr-10 pl-9"
								autoFocus
								disabled={isSubmitting}
							/>
							{username.trim().length > 0 && (
								<div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3">
									{userByUsername === undefined ? (
										<Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
									) : userFound ? (
										<Check className="h-4 w-4 text-green-600" />
									) : (
										<X className="h-4 w-4 text-red-600" />
									)}
								</div>
							)}
						</div>
						{userFound && (
							<p className="flex items-center gap-2 text-green-600 text-sm">
								<Check className="h-3 w-3" />
								User found:{" "}
								{userByUsername.name || `@${userByUsername.username}`}
							</p>
						)}
						{showNotFound && (
							<p className="flex items-center gap-2 text-destructive text-sm">
								<X className="h-3 w-3" />
								User not found
							</p>
						)}
					</div>

					<div className="flex gap-3">
						<Button
							type="submit"
							className="flex-1"
							disabled={!userFound || isSubmitting}
						>
							{isSubmitting ? (
								<>
									<Loader2 className="mr-2 h-4 w-4 animate-spin" />
									Sending...
								</>
							) : (
								"Send Invitation"
							)}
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
