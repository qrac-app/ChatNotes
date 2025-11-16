import { Link, useNavigate } from "@tanstack/react-router";
import { api } from "@tanstack-convex-hackaton/backend/convex/_generated/api";
import { useMutation, useQuery } from "convex/react";
import { Bell, Check, Settings, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { authClient } from "@/lib/auth-client";
import { Button } from "./ui/button";

export default function UserMenu() {
	const navigate = useNavigate();
	const user = useQuery(api.auth.getCurrentUser);
	const pendingInvitations = useQuery(api.memberInvitations.listForCurrentUser);
	const invitationCount = useQuery(api.memberInvitations.countForCurrentUser);
	const acceptInvitation = useMutation(api.memberInvitations.acceptInvitation);
	const rejectInvitation = useMutation(api.memberInvitations.rejectInvitation);
	const [processingId, setProcessingId] = useState<string | null>(null);

	const handleAccept = async (invitationId: string) => {
		setProcessingId(invitationId);
		try {
			await acceptInvitation({ invitationId: invitationId as any });
			toast.success("Invitation accepted!");
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Failed to accept");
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
							<Bell className="h-5 w-5" />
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
											<Check className="mr-1 h-3 w-3" />
											Accept
										</Button>
										<Button
											size="sm"
											variant="outline"
											onClick={() => handleReject(invitation._id)}
											disabled={processingId === invitation._id}
											className="flex-1"
										>
											<X className="mr-1 h-3 w-3" />
											Reject
										</Button>
									</div>
								</div>
							))}
						</div>
					</DropdownMenuContent>
				</DropdownMenu>
			)}

			{/* User Menu */}
			<DropdownMenu>
				<DropdownMenuTrigger asChild>
					<Button variant="outline">{user?.name}</Button>
				</DropdownMenuTrigger>
				<DropdownMenuContent className="bg-card">
					<DropdownMenuLabel>My Account</DropdownMenuLabel>
					<DropdownMenuSeparator />
					<DropdownMenuItem>{user?.email}</DropdownMenuItem>
					<DropdownMenuItem asChild>
						<Link to="/settings/profile" className="cursor-pointer">
							<Settings className="mr-2 h-4 w-4" />
							Settings
						</Link>
					</DropdownMenuItem>
					<DropdownMenuSeparator />
					<DropdownMenuItem asChild>
						<Button
							variant="destructive"
							className="w-full"
							onClick={() => {
								authClient.signOut({
									fetchOptions: {
										onSuccess: () => {
											navigate({
												to: "/",
											});
										},
									},
								});
							}}
						>
							Sign Out
						</Button>
					</DropdownMenuItem>
				</DropdownMenuContent>
			</DropdownMenu>
		</div>
	);
}
