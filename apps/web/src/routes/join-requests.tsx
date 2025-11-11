import { createFileRoute, Link } from "@tanstack/react-router";
import { api } from "@tanstack-convex-hackaton/backend/convex/_generated/api";
import type { Id } from "@tanstack-convex-hackaton/backend/convex/_generated/dataModel";
import {
	Authenticated,
	AuthLoading,
	Unauthenticated,
	useMutation,
	useQuery,
} from "convex/react";
import { ArrowLeft, Check, Loader2, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getInitials, getUserColor } from "@/lib/utils";

export const Route = createFileRoute("/join-requests")({
	component: JoinRequestsPage,
});

function JoinRequestsPage() {
	return (
		<>
			<Authenticated>
				<JoinRequestsContent />
			</Authenticated>
			<Unauthenticated>
				<div className="flex h-full items-center justify-center p-4">
					<div className="text-center">
						<h2 className="mb-2 font-semibold text-xl">
							Authentication Required
						</h2>
						<p className="mb-4 text-muted-foreground">
							Please sign in or sign up to manage join requests
						</p>
						<Link to="/">
							<Button>Sign In / Sign Up</Button>
						</Link>
					</div>
				</div>
			</Unauthenticated>
			<AuthLoading>
				<div className="flex h-full items-center justify-center">
					<Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
				</div>
			</AuthLoading>
		</>
	);
}

function JoinRequestsContent() {
	const pendingRequests = useQuery(api.joinRequests.listMyPendingRequests);
	const approveRequest = useMutation(api.joinRequests.approveRequest);
	const rejectRequest = useMutation(api.joinRequests.rejectRequest);
	const [processingId, setProcessingId] = useState<string | null>(null);

	// Group requests by channel
	const groupedRequests =
		pendingRequests?.reduce(
			(acc, request) => {
				const channelName = request.channelName || "Unknown Channel";
				if (!acc[channelName]) {
					acc[channelName] = [];
				}
				acc[channelName].push(request);
				return acc;
			},
			{} as Record<string, typeof pendingRequests>,
		) || {};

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
			toast.success("Request rejected.");
		} catch (error) {
			if (error instanceof Error) {
				toast.error(error.message);
			} else {
				toast.error("Failed to reject request");
			}
		} finally {
			setProcessingId(null);
		}
	};

	const totalRequests = pendingRequests?.length || 0;

	return (
		<div className="min-h-screen bg-background">
			{/* Header */}
			<div className="border-b bg-card">
				<div className="mx-auto max-w-4xl px-6 py-4">
					<div className="flex items-center gap-4">
						<Link to="/">
							<Button variant="ghost" size="icon">
								<ArrowLeft className="h-5 w-5" />
							</Button>
						</Link>
						<div>
							<h1 className="font-bold text-2xl">Join Requests</h1>
							<p className="text-muted-foreground text-sm">
								{totalRequests} pending request{totalRequests !== 1 ? "s" : ""}{" "}
								across your channels
							</p>
						</div>
					</div>
				</div>
			</div>

			{/* Content */}
			<div className="mx-auto max-w-4xl px-6 py-8">
				{pendingRequests === undefined ? (
					<div className="flex justify-center py-12">
						<Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
					</div>
				) : pendingRequests === null ? (
					<Card className="p-8 text-center">
						<p className="text-muted-foreground">
							Unable to load join requests
						</p>
					</Card>
				) : totalRequests === 0 ? (
					<Card className="p-8 text-center">
						<p className="text-muted-foreground">No pending join requests</p>
					</Card>
				) : (
					<div className="space-y-6">
						{Object.entries(groupedRequests).map(([channelName, requests]) => (
							<div key={channelName} className="space-y-3">
								<h2 className="font-semibold text-lg">{channelName}</h2>
								<div className="space-y-2">
									{requests.map((request) => {
										const profile = request.profile;
										const displayName =
											profile?.name || profile?.username || "Unknown User";
										const username = profile?.username || "";
										const userColor = getUserColor(
											profile?._id || request.userId,
										);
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
																{new Date(
																	request.requestedAt,
																).toLocaleDateString()}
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
															Reject
														</Button>
													</div>
												</div>
											</Card>
										);
									})}
								</div>
							</div>
						))}
					</div>
				)}
			</div>
		</div>
	);
}
