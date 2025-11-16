import { useState } from "react";
import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";
import { CreateChannelForm } from "./create-channel-form";
import { Button } from "./ui/button";
import {
	Drawer,
	DrawerContent,
	DrawerDescription,
	DrawerFooter,
	DrawerHeader,
	DrawerTitle,
} from "./ui/drawer";

interface CreateChannelDrawerProps {
	isOpen: boolean;
	onClose: () => void;
	onSuccess: (data: { name: string; description?: string }) => void;
}

export function CreateChannelDrawer({
	isOpen,
	onClose,
	onSuccess,
}: CreateChannelDrawerProps) {
	const [name, setName] = useState("");
	const [description, setDescription] = useState("");
	const [isSubmitting, setIsSubmitting] = useState(false);
	const isMobile = useIsMobile();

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
		<Drawer open={isOpen} onOpenChange={handleClose}>
			<DrawerContent>
				<DrawerHeader>
					<DrawerTitle>Create Channel</DrawerTitle>
					<DrawerDescription>
						Create a new channel for your team to collaborate
					</DrawerDescription>
				</DrawerHeader>

				<div className="px-4">
					<CreateChannelForm
						name={name}
						setName={setName}
						description={description}
						setDescription={setDescription}
						isSubmitting={isSubmitting}
						onSubmit={handleSubmit}
					/>
				</div>

				<DrawerFooter>
					<Button
						type="submit"
						form="create-channel-form"
						disabled={!name.trim() || isSubmitting}
						className={cn(isMobile && "text-base")}
					>
						{isSubmitting ? "Creating..." : "Create Channel"}
					</Button>
					<Button
						type="button"
						variant="outline"
						onClick={handleClose}
						disabled={isSubmitting}
						className={cn(isMobile && "text-base")}
					>
						Cancel
					</Button>
				</DrawerFooter>
			</DrawerContent>
		</Drawer>
	);
}
