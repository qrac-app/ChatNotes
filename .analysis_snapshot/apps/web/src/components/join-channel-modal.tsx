import { useEffect, useRef } from "react";
import { useIsMobile } from "@/hooks/use-mobile";
import { JoinChannelDialog } from "./join-channel-dialog";
import { JoinChannelDrawer } from "./join-channel-drawer";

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
			<JoinChannelDrawer
				isOpen={isOpen}
				onClose={onClose}
				onSuccess={onSuccess}
			/>
		);
	}

	return (
		<JoinChannelDialog
			isOpen={isOpen}
			onClose={onClose}
			onSuccess={onSuccess}
		/>
	);
}
