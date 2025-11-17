import { api } from "@tanstack-convex-hackaton/backend/convex/_generated/api";
import type { Id } from "@tanstack-convex-hackaton/backend/convex/_generated/dataModel";
import { useAction, useMutation, useQuery } from "convex/react";
import { Check, UserPlus, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { getInitials, getUserColor } from "@/lib/utils";
import { Button } from "./ui/button";
import { Card } from "./ui/card";

interface JoinRequestsListProps {
	channelId: Id<"groups">;
}

export function JoinRequestsList({ channelId }: JoinRequestsListProps) {
	const pendingRequests = useQuery(api.joinRequests.listPendingByChannel, {
		channelId,
	});
	const approveRequest = useAction(api.joinRequests.approveRequest);
	const rejectRequest = useMutation(api.joinRequests.rejectRequest);
	const [processingId, setProcessingId] = useState<string | null>(null);

	if (!pendingRequests || pendingRequests.length === 0) {
		return null;
	}

	const handleApprove = async (requestId: Id<"joinRequests">) => {
		setProcessingId(requestId);
		try {
			await approveRequest({ requestId });
			toast.success("Request approved! User added to channel.");
		} catch (error) {
			if (error instanceof Error) {
				toast.error(error.message);
			} else {
				toast.error("Failed to approve request");
			}
		} finally {
			setProcessingId(null);
		}
	};

	const handleReject = async (requestId: Id<"joinRequests">) => {
		setProcessingId(requestId);
		try {
			await rejectRequest({ requestId });
			toast.success("Request dismissed.");
		} catch (error) {
			if (error instanceof Error) {
				toast.error(error.message);
			} else {
				toast.error("Failed to dismiss request");
			}
		} finally {
			setProcessingId(null);
		}
	};

	return (
		<div className="space-y-3">
			<div className="flex items-center gap-2">
				<UserPlus className="h-5 w-5 text-muted-foreground" />
				<h3 className="font-semibold text-lg">
					Join Requests ({pendingRequests.length})
				</h3>
			</div>

			<div className="space-y-2">
				{pendingRequests.map((request) => {
					const profile = request.profile;
					const displayName =
						profile?.name || profile?.username || "Unknown User";
					const username = profile?.username || "";
					const userColor = getUserColor(profile?._id || request.userId);
					const initials = getInitials(profile?.name || null);
					const isProcessing = processingId === request._id;

					return (
						<Card key={request._id} className="p-4">
							<div className="flex items-center justify-between gap-4">
								<div className="flex items-center gap-3">
									{profile?.imageUrl ? (
										<img
											src={profile.imageUrl}
											alt={displayName}
											className="h-10 w-10 rounded-full object-cover"
										/>
									) : (
										<div
											className="flex h-10 w-10 items-center justify-center rounded-full font-semibold text-sm text-white"
											style={{ backgroundColor: userColor }}
										>
											{initials}
										</div>
									)}
									<div>
										<p className="font-medium">{displayName}</p>
										{username && (
											<p className="text-muted-foreground text-xs">
												@{username}
											</p>
										)}
										<p className="text-muted-foreground text-xs">
											Requested{" "}
											{new Date(request.requestedAt).toLocaleDateString()}
										</p>
									</div>
								</div>

								<div className="flex flex-col gap-2">
									<Button
										size="sm"
										variant="default"
										onClick={() => handleApprove(request._id)}
										disabled={isProcessing}
										className="bg-green-600 hover:bg-green-700"
									>
										<Check className="mr-1 h-4 w-4" />
										Approve
									</Button>
									<Button
										size="sm"
										variant="outline"
										onClick={() => handleReject(request._id)}
										disabled={isProcessing}
										className="border-red-200 text-red-600 hover:bg-red-50"
									>
										<X className="mr-1 h-4 w-4" />
										Dismiss
									</Button>
								</div>
							</div>
						</Card>
					);
				})}
			</div>
		</div>
	);
}
