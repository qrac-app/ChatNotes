import { api } from "@tanstack-convex-hackaton/backend/convex/_generated/api";
import { useAction, useMutation, useQuery } from "convex/react";
import { Bell, Check, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useChannelLimit } from "@/hooks/use-channel-limit";
import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";
import { Button } from "./ui/button";
import { UpgradeToProModal } from "./upgrade-to-pro-modal";

export default function UserMenu() {
	const isMobile = useIsMobile();
	const pendingInvitations = useQuery(api.memberInvitations.listForCurrentUser);
	const invitationCount = useQuery(api.memberInvitations.countForCurrentUser);
	const acceptInvitation = useAction(api.memberInvitations.acceptInvitation);
	const rejectInvitation = useMutation(api.memberInvitations.rejectInvitation);
	const [processingId, setProcessingId] = useState<string | null>(null);
	const [isUpgradeModalOpen, setIsUpgradeModalOpen] = useState(false);
	const channelLimit = useChannelLimit();

	const handleAccept = async (invitationId: string) => {
		// Check channel limit before accepting
		if (!channelLimit.canCreate && !channelLimit.isLoading) {
			setIsUpgradeModalOpen(true);
			return;
		}

		setProcessingId(invitationId);
		try {
			await acceptInvitation({ invitationId: invitationId as any });
			toast.success("Invitation accepted!");
		} catch (error) {
			// If error is about channel limit, show upgrade modal
			if (error instanceof Error && error.message.includes("channel limit")) {
				setIsUpgradeModalOpen(true);
			} else {
				toast.error(
					error instanceof Error ? error.message : "Failed to accept",
				);
			}
		} finally {
			setProcessingId(null);
		}
	};

	const handleReject = async (invitationId: string) => {
		setProcessingId(invitationId);
		try {
			await rejectInvitation({ invitationId: invitationId as any });
			toast.success("Invitation rejected");
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Failed to reject");
		} finally {
			setProcessingId(null);
		}
	};

	return (
		<div className="flex items-center gap-2">
			{/* Invitations Dropdown */}
			{(invitationCount || 0) > 0 && (
				<DropdownMenu>
					<DropdownMenuTrigger asChild>
						<Button variant="ghost" size="icon" className="relative">
							<Bell className={cn(isMobile ? "h-6 w-6" : "h-5 w-5")} />
							{invitationCount && invitationCount > 0 && (
								<span className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-600 text-[10px] text-white">
									{invitationCount}
								</span>
							)}
						</Button>
					</DropdownMenuTrigger>
					<DropdownMenuContent className="w-80 bg-card">
						<DropdownMenuLabel>Invitations</DropdownMenuLabel>
						<DropdownMenuSeparator />
						<div className="max-h-96 overflow-y-auto">
							{pendingInvitations?.map((invitation) => (
								<div
									key={invitation._id}
									className="flex flex-col gap-2 border-b p-3 last:border-0"
								>
									<div>
										<p className="font-medium text-sm">
											{invitation.channelName}
										</p>
										<p className="text-muted-foreground text-xs">
											{invitation.channelDescription || "Join this channel"}
										</p>
									</div>
									<div className="flex gap-2">
										<Button
											size="sm"
											variant="default"
											onClick={() => handleAccept(invitation._id)}
											disabled={processingId === invitation._id}
											className="flex-1"
										>
											<Check
												className={cn("mr-1", isMobile ? "h-4 w-4" : "h-3 w-3")}
											/>
											Accept
										</Button>
										<Button
											size="sm"
											variant="outline"
											onClick={() => handleReject(invitation._id)}
											disabled={processingId === invitation._id}
											className="flex-1"
										>
											<X
												className={cn("mr-1", isMobile ? "h-4 w-4" : "h-3 w-3")}
											/>
											Reject
										</Button>
									</div>
								</div>
							))}
						</div>
					</DropdownMenuContent>
				</DropdownMenu>
			)}
			<UpgradeToProModal
				isOpen={isUpgradeModalOpen}
				onClose={() => setIsUpgradeModalOpen(false)}
				message="You've reached the maximum number of channels (5) allowed on the free plan. Upgrade to Pro to accept unlimited channel invitations and unlock more features."
			/>
		</div>
	);
}
