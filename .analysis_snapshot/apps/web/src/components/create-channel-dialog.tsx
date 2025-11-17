import { useState } from "react";
import { CreateChannelForm } from "./create-channel-form";
import { Button } from "./ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "./ui/dialog";

interface CreateChannelDialogProps {
	isOpen: boolean;
	onClose: () => void;
	onSuccess: (data: { name: string; description?: string }) => void;
}

export function CreateChannelDialog({
	isOpen,
	onClose,
	onSuccess,
}: CreateChannelDialogProps) {
	const [name, setName] = useState("");
	const [description, setDescription] = useState("");
	const [isSubmitting, setIsSubmitting] = useState(false);

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!name.trim()) return;

		setIsSubmitting(true);
		try {
			onSuccess({
				name: name.trim(),
				description: description.trim() || undefined,
			});
			// Reset form
			setName("");
			setDescription("");
			onClose();
		} catch (error) {
			console.error("Failed to create channel:", error);
		} finally {
			setIsSubmitting(false);
		}
	};

	const handleClose = () => {
		if (!isSubmitting) {
			setName("");
			setDescription("");
			onClose();
		}
	};

	return (
		<Dialog open={isOpen} onOpenChange={handleClose}>
			<DialogContent className="sm:max-w-md">
				<DialogHeader>
					<DialogTitle>Create Channel</DialogTitle>
					<DialogDescription>
						Create a new channel for your team to collaborate
					</DialogDescription>
				</DialogHeader>

				<CreateChannelForm
					name={name}
					setName={setName}
					description={description}
					setDescription={setDescription}
					isSubmitting={isSubmitting}
					onSubmit={handleSubmit}
				/>

				<DialogFooter>
					<Button
						type="button"
						variant="outline"
						onClick={handleClose}
						disabled={isSubmitting}
					>
						Cancel
					</Button>
					<Button
						type="submit"
						form="create-channel-form"
						disabled={!name.trim() || isSubmitting}
					>
						{isSubmitting ? "Creating..." : "Create Channel"}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
