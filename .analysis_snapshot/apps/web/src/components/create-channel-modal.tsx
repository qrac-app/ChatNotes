import { useEffect, useRef } from "react";
import { useIsMobile } from "@/hooks/use-mobile";
import { CreateChannelDialog } from "./create-channel-dialog";
import { CreateChannelDrawer } from "./create-channel-drawer";

interface CreateChannelModalProps {
	isOpen: boolean;
	onClose: () => void;
	onSuccess: (data: { name: string; description?: string }) => void;
}

export function CreateChannelModal({
	isOpen,
	onClose,
	onSuccess,
}: CreateChannelModalProps) {
	const isMobile = useIsMobile();
	const previousIsMobileRef = useRef<boolean | undefined>(undefined);

	// Close modal when screen size changes abruptly
	useEffect(() => {
		if (isOpen && previousIsMobileRef.current !== undefined) {
			// If the mobile state changed while modal is open, close it
			if (previousIsMobileRef.current !== isMobile) {
				onClose();
			}
		}
		// Update the previous value
		previousIsMobileRef.current = isMobile;
	}, [isMobile, isOpen, onClose]);

	if (isMobile) {
		return (
			<CreateChannelDrawer
				isOpen={isOpen}
				onClose={onClose}
				onSuccess={onSuccess}
			/>
		);
	}

	return (
		<CreateChannelDialog
			isOpen={isOpen}
			onClose={onClose}
			onSuccess={onSuccess}
		/>
	);
}
