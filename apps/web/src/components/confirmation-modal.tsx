import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";

interface ConfirmationModalProps {
	isOpen: boolean;
	onClose: () => void;
	onConfirm: () => void;
	title: string;
	description: string;
	confirmButtonText?: string;
	cancelButtonText?: string;
	confirmVariant?:
		| "default"
		| "destructive"
		| "outline"
		| "secondary"
		| "ghost"
		| "link";
	isLoading?: boolean;
}

export function ConfirmationModal({
	isOpen,
	onClose,
	onConfirm,
	title,
	description,
	confirmButtonText = "Confirm",
	cancelButtonText = "Cancel",
	confirmVariant = "destructive",
	isLoading = false,
}: ConfirmationModalProps) {
	const handleConfirm = () => {
		if (!isLoading) {
			onConfirm();
		}
	};

	return (
		<Dialog
			open={isOpen}
			onOpenChange={(open) => !open && !isLoading && onClose()}
		>
			<DialogContent>
				<DialogHeader>
					<DialogTitle>{title}</DialogTitle>
					<DialogDescription>{description}</DialogDescription>
				</DialogHeader>
				<DialogFooter>
					<Button
						type="button"
						variant="outline"
						onClick={onClose}
						disabled={isLoading}
					>
						{cancelButtonText}
					</Button>
					<Button
						type="button"
						variant={confirmVariant}
						onClick={handleConfirm}
						disabled={isLoading}
					>
						{isLoading ? "Processing..." : confirmButtonText}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
