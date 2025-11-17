import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";

interface DeleteMessageModalProps {
	isOpen: boolean;
	onClose: () => void;
	onConfirm: () => void;
	messageType?: "message" | "todo";
	isDeleting?: boolean;
}

export function DeleteMessageModal({
	isOpen,
	onClose,
	onConfirm,
	messageType = "message",
	isDeleting = false,
}: DeleteMessageModalProps) {
	const handleConfirm = () => {
		onConfirm();
	};

	return (
		<Dialog
			open={isOpen}
			onOpenChange={(open) => !open && !isDeleting && onClose()}
		>
			<DialogContent>
				<DialogHeader>
					<DialogTitle>
						Delete {messageType === "todo" ? "Todo" : "Message"}
					</DialogTitle>
					<DialogDescription>
						Are you sure you want to delete this {messageType}? This action
						cannot be undone.
					</DialogDescription>
				</DialogHeader>
				<DialogFooter>
					<Button
						type="button"
						variant="outline"
						onClick={onClose}
						disabled={isDeleting}
					>
						Cancel
					</Button>
					<Button
						type="button"
						variant="destructive"
						onClick={handleConfirm}
						disabled={isDeleting}
					>
						{isDeleting ? "Deleting..." : "Delete"}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
