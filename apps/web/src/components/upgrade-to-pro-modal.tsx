import { useEffect, useRef } from "react";
import { useIsMobile } from "@/hooks/use-mobile";
import { UpgradeToProDialog } from "./upgrade-to-pro-dialog";
import { UpgradeToProDrawer } from "./upgrade-to-pro-drawer";

interface UpgradeToProModalProps {
	isOpen: boolean;
	onClose: () => void;
	message?: string;
}

export function UpgradeToProModal({
	isOpen,
	onClose,
	message,
}: UpgradeToProModalProps) {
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
			<UpgradeToProDrawer isOpen={isOpen} onClose={onClose} message={message} />
		);
	}

	return (
		<UpgradeToProDialog isOpen={isOpen} onClose={onClose} message={message} />
	);
}
