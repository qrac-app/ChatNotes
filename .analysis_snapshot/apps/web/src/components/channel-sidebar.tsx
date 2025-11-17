import { useNavigate } from "@tanstack/react-router";
import { api } from "@tanstack-convex-hackaton/backend/convex/_generated/api";
import type { Id } from "@tanstack-convex-hackaton/backend/convex/_generated/dataModel";
import { useAction, useMutation, useQuery } from "convex/react";
import {
	Copy,
	Crown,
	Edit,
	LogOut,
	MoreVertical,
	RefreshCw,
	Save,
	Settings,
	Shield,
	Trash2,
	User,
	UserMinus,
	UserPlus,
	X,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useIsMobile } from "@/hooks/use-mobile";
import { cn, getInitials, getUserColor } from "@/lib/utils";
import { AddMemberModal } from "./add-member-modal";
import { ConfirmationModal } from "./confirmation-modal";
import { JoinRequestsList } from "./join-requests-list";
import { Button } from "./ui/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "./ui/dropdown-menu";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Switch } from "./ui/switch";
import { Textarea } from "./ui/textarea";

interface ChannelSidebarProps {
	channelId: Id<"groups">;
	isOpen: boolean;
	onClose: () => void;
	currentUserId: string | null;
	currentUserRole: "owner" | "admin" | "member" | null;
}

export function ChannelSidebar({
	channelId,
	isOpen,
	onClose,
	currentUserId,
	currentUserRole,
}: ChannelSidebarProps) {
	const group = useQuery(api.groups.getById, { groupId: channelId });
	const members = useQuery(api.channelMembers.listByChannel, { channelId });
	const pendingRequests = useQuery(
		api.joinRequests.listPendingByChannel,
		currentUserRole === "owner" || currentUserRole === "admin"
			? { channelId }
			: "skip",
	);
	const pendingInvitations = useQuery(
		api.memberInvitations.listByChannel,
		currentUserRole === "owner" || currentUserRole === "admin"
			? { channelId }
			: "skip",
	);

	const updateGroup = useMutation(api.groups.update);
	const regenerateJoinCode = useMutation(api.groups.regenerateJoinCode);
	const removeMember = useMutation(api.channelMembers.removeMember);
	const updateMemberRole = useMutation(api.channelMembers.updateMemberRole);
	const deleteChannel = useAction(api.groups.deleteChannel);
	const navigate = useNavigate();

	const [isEditingSettings, setIsEditingSettings] = useState(false);
	const [channelName, setChannelName] = useState("");
	const [channelDescription, setChannelDescription] = useState("");
	const [isPrivate, setIsPrivate] = useState(true);
	const [isAddMemberModalOpen, setIsAddMemberModalOpen] = useState(false);
	const [isLeaveModalOpen, setIsLeaveModalOpen] = useState(false);
	const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
	const [isLeaving, setIsLeaving] = useState(false);
	const [isDeleting, setIsDeleting] = useState(false);
	const [removeMemberModal, setRemoveMemberModal] = useState<{
		isOpen: boolean;
		userId: string;
		userName: string;
	}>({ isOpen: false, userId: "", userName: "" });
	const [isRemovingMember, setIsRemovingMember] = useState(false);

	const isAdmin = currentUserRole === "owner" || currentUserRole === "admin";
	const isOwner = currentUserRole === "owner";
	const isMobile = useIsMobile();

	// Sync form with group data
	const syncFormWithGroup = () => {
		if (group) {
			setChannelName(group.name);
			setChannelDescription(group.description ?? "");
			setIsPrivate(group.isPrivate);
		}
	};

	const handleStartEditSettings = () => {
		syncFormWithGroup();
		setIsEditingSettings(true);
	};

	const handleCancelEditSettings = () => {
		syncFormWithGroup();
		setIsEditingSettings(false);
	};

	const handleSaveSettings = async () => {
		if (!channelName.trim()) {
			toast.error("Channel name is required");
			return;
		}

		try {
			await updateGroup({
				groupId: channelId,
				name: channelName.trim(),
				description: channelDescription.trim() || undefined,
				isPrivate,
			});
			setIsEditingSettings(false);
			toast.success("Channel settings updated");
		} catch (error) {
			console.error("Failed to update channel:", error);
			toast.error("Failed to update channel settings");
		}
	};

	const handleCopyJoinCode = () => {
		if (group?.joinCode) {
			navigator.clipboard.writeText(group.joinCode);
			toast.success("Join code copied to clipboard!");
		}
	};

	const handleRegenerateJoinCode = async () => {
		try {
			await regenerateJoinCode({ groupId: channelId });
			toast.success("Join code regenerated successfully!");
		} catch (error) {
			console.error("Failed to regenerate join code:", error);
			toast.error("Failed to regenerate join code");
		}
	};

	const handleRemoveMemberClick = (userId: string, userName: string) => {
		setRemoveMemberModal({ isOpen: true, userId, userName });
	};

	const handleRemoveMember = async () => {
		setIsRemovingMember(true);
		try {
			await removeMember({
				channelId,
				userId: removeMemberModal.userId,
			});
			toast.success(`${removeMemberModal.userName} removed from channel`);
			setRemoveMemberModal({ isOpen: false, userId: "", userName: "" });
		} catch (error) {
			console.error("Failed to remove member:", error);
			if (error instanceof Error) {
				toast.error(error.message);
			} else {
				toast.error("Failed to remove member");
			}
		} finally {
			setIsRemovingMember(false);
		}
	};

	const handleUpdateMemberRole = async (
		userId: string,
		role: "admin" | "member",
		userName: string,
	) => {
		try {
			await updateMemberRole({ channelId, userId, role });
			toast.success(
				`${userName} ${role === "admin" ? "promoted to admin" : "demoted to member"}`,
			);
		} catch (error) {
			console.error("Failed to update member role:", error);
			if (error instanceof Error) {
				toast.error(error.message);
			} else {
				toast.error("Failed to update member role");
			}
		}
	};

	const handleLeaveChannel = async () => {
		setIsLeaving(true);
		try {
			await removeMember({ channelId });
			toast.success("You have left the channel");
			setIsLeaveModalOpen(false);
			onClose();
			navigate({ to: "/" });
		} catch (error) {
			console.error("Failed to leave channel:", error);
			if (error instanceof Error) {
				toast.error(error.message);
			} else {
				toast.error("Failed to leave channel");
			}
		} finally {
			setIsLeaving(false);
		}
	};

	const handleDeleteChannel = async () => {
		setIsDeleting(true);
		try {
			await deleteChannel({ groupId: channelId });
			toast.success("Channel deleted successfully");
			setIsDeleteModalOpen(false);
			onClose();
			navigate({ to: "/" });
		} catch (error) {
			console.error("Failed to delete channel:", error);
			if (error instanceof Error) {
				toast.error(error.message);
			} else {
				toast.error("Failed to delete channel");
			}
		} finally {
			setIsDeleting(false);
		}
	};

	if (!isOpen) return null;

	return (
		<>
			{/* Overlay for mobile */}
			<button
				type="button"
				className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm lg:hidden"
				onClick={onClose}
				aria-label="Close sidebar"
			/>

			{/* Sidebar */}
			<div
				className={cn(
					"fixed top-0 right-0 z-50 flex h-full w-[380px] flex-col border-l bg-background shadow-2xl transition-transform duration-300 lg:relative lg:shadow-none",
					isOpen ? "translate-x-0" : "translate-x-full",
				)}
			>
				{/* Header */}
				<div className="flex shrink-0 items-center justify-between border-b bg-card p-4">
					<h2 className={cn("font-semibold text-lg", isMobile && "text-xl")}>
						Channel Settings
					</h2>
					<button
						type="button"
						onClick={onClose}
						className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
					>
						<X className="h-5 w-5" />
					</button>
				</div>

				{/* Content */}
				<div className="flex-1 overflow-y-auto p-4">
					<div className="space-y-6">
						{/* Channel Settings - Admin/Owner Only */}
						{isAdmin && (
							<div className="space-y-3">
								<div className="flex items-center gap-2">
									<Settings className="h-5 w-5 text-muted-foreground" />
									<h3
										className={cn(
											"font-semibold text-base",
											isMobile && "text-lg",
										)}
									>
										Settings
									</h3>
								</div>

								{isEditingSettings ? (
									<div className="space-y-4 rounded-lg border bg-card p-4">
										<div className="space-y-2">
											<Label
												htmlFor="edit-name"
												className={cn(isMobile && "text-base")}
											>
												Channel Name
											</Label>
											<Input
												id="edit-name"
												value={channelName}
												onChange={(e) => setChannelName(e.target.value)}
												placeholder="Channel name"
											/>
										</div>

										<div className="space-y-2">
											<Label
												htmlFor="edit-description"
												className={cn(isMobile && "text-base")}
											>
												Description
											</Label>
											<Textarea
												id="edit-description"
												value={channelDescription}
												onChange={(e) => setChannelDescription(e.target.value)}
												placeholder="Channel description (optional)"
												className={cn(
													"min-h-[80px] resize-none",
													isMobile && "text-base",
												)}
											/>
										</div>

										<div className="flex items-center justify-between rounded-lg border bg-background/50 p-3">
											<div className="space-y-0.5">
												<Label
													htmlFor="privacy-toggle"
													className={cn(
														"cursor-pointer",
														isMobile && "text-base",
													)}
												>
													Private Channel
												</Label>
												<p
													className={cn(
														"text-muted-foreground text-xs",
														isMobile && "text-sm",
													)}
												>
													{isPrivate
														? "Members need approval to join"
														: "Anyone with the code can join"}
												</p>
											</div>
											<Switch
												id="privacy-toggle"
												checked={isPrivate}
												onCheckedChange={setIsPrivate}
											/>
										</div>

										<div className="flex gap-2">
											<Button
												size="sm"
												onClick={handleSaveSettings}
												disabled={!channelName.trim()}
												className={cn(isMobile && "text-base")}
											>
												<Save className="mr-2 h-4 w-4" />
												Save
											</Button>
											<Button
												size="sm"
												variant="outline"
												onClick={handleCancelEditSettings}
												className={cn(isMobile && "text-base")}
											>
												Cancel
											</Button>
										</div>
									</div>
								) : (
									<div className="space-y-3">
										<div className="rounded-lg border bg-card p-3">
											<div className="mb-2 flex items-start justify-between">
												<div className="flex-1">
													<p
														className={cn(
															"font-medium text-sm",
															isMobile && "text-base",
														)}
													>
														{group?.name || "Loading..."}
													</p>
													{group?.description && (
														<p
															className={cn(
																"mt-1 text-muted-foreground text-xs",
																isMobile && "text-sm",
															)}
														>
															{group.description}
														</p>
													)}
												</div>
												<Button
													size="sm"
													variant="ghost"
													onClick={handleStartEditSettings}
												>
													<Edit className="h-4 w-4" />
												</Button>
											</div>
											<div
												className={cn(
													"mt-2 flex items-center gap-2 text-muted-foreground text-xs",
													isMobile && "text-sm",
												)}
											>
												{group?.isPrivate ? (
													<>
														<Shield className="h-3 w-3" />
														<span>Private</span>
													</>
												) : (
													<>
														<User className="h-3 w-3" />
														<span>Public</span>
													</>
												)}
											</div>
										</div>

										{/* Join Code */}
										<div className="rounded-lg border bg-card p-3">
											<p
												className={cn(
													"mb-2 font-medium text-sm",
													isMobile && "text-base",
												)}
											>
												Join Code
											</p>
											<div className="flex items-center gap-2">
												<code
													className={cn(
														"flex-1 rounded bg-muted px-3 py-2 font-mono font-semibold text-sm tracking-wider",
														isMobile && "text-base",
													)}
												>
													{group?.joinCode || "--------"}
												</code>
												<Button
													size="sm"
													variant="ghost"
													onClick={handleCopyJoinCode}
												>
													<Copy className="h-4 w-4" />
												</Button>
											</div>
											<Button
												size="sm"
												variant="outline"
												className={cn("mt-2 w-full", isMobile && "text-base")}
												onClick={handleRegenerateJoinCode}
											>
												<RefreshCw className="mr-2 h-4 w-4" />
												Regenerate Code
											</Button>
										</div>
									</div>
								)}
							</div>
						)}

						{/* Members List */}
						<div className="space-y-3">
							<div className="flex items-center justify-between">
								<div className="flex items-center gap-2">
									<UserPlus className="h-5 w-5 text-muted-foreground" />
									<h3
										className={cn(
											"font-semibold text-base",
											isMobile && "text-lg",
										)}
									>
										Members {members && `(${members.length})`}
									</h3>
								</div>
								{isAdmin && (
									<Button
										size="sm"
										variant="outline"
										onClick={() => setIsAddMemberModalOpen(true)}
										className={cn(isMobile && "text-base")}
									>
										<UserPlus className="mr-2 h-4 w-4" />
										Add Member
									</Button>
								)}
							</div>

							<div className="space-y-2">
								{members === undefined ? (
									<p
										className={cn(
											"text-center text-muted-foreground text-sm",
											isMobile && "text-base",
										)}
									>
										Loading members...
									</p>
								) : members === null ? (
									<p
										className={cn(
											"text-center text-muted-foreground text-sm",
											isMobile && "text-base",
										)}
									>
										Unable to load members
									</p>
								) : members.length === 0 ? (
									<p
										className={cn(
											"text-center text-muted-foreground text-sm",
											isMobile && "text-base",
										)}
									>
										No members yet
									</p>
								) : (
									members.map((member) => {
										// Use profile data from member
										const profile = member.profile;
										const displayName =
											profile?.name || profile?.username || "Unknown User";
										const username = profile?.username || "";
										const userColor = getUserColor(
											profile?._id || member.userId,
										);
										const initials = getInitials(profile?.name || null);
										const isCurrentUser = member.userId === currentUserId;
										const canManage =
											isAdmin && !isCurrentUser && member.role !== "owner";
										const canChangeRole = isOwner && member.role !== "owner";

										return (
											<div
												key={member.userId}
												className="flex items-center justify-between rounded-lg border bg-card p-3"
											>
												<div className="flex items-center gap-3">
													{profile?.imageUrl ? (
														<img
															src={profile.imageUrl}
															alt={displayName}
															className="h-9 w-9 rounded-full object-cover"
														/>
													) : (
														<div
															className="flex h-9 w-9 items-center justify-center rounded-full font-semibold text-sm text-white"
															style={{ backgroundColor: userColor }}
														>
															{initials}
														</div>
													)}
													<div>
														<div className="flex items-center gap-2">
															<p
																className={cn(
																	"font-medium text-sm",
																	isMobile && "text-base",
																)}
															>
																{displayName}
																{isCurrentUser && (
																	<span
																		className={cn(
																			"ml-1 text-muted-foreground text-xs",
																			isMobile && "text-sm",
																		)}
																	>
																		(you)
																	</span>
																)}
															</p>
														</div>
														{username && (
															<p
																className={cn(
																	"text-muted-foreground text-xs",
																	isMobile && "text-sm",
																)}
															>
																@{username}
															</p>
														)}
														<div className="flex items-center gap-1.5">
															{member.role === "owner" ? (
																<div
																	className={cn(
																		"flex items-center gap-1 rounded-full bg-yellow-500/20 px-2 py-0.5 text-xs text-yellow-700 dark:text-yellow-400",
																		isMobile && "text-sm",
																	)}
																>
																	<Crown className="h-3 w-3" />
																	<span className="font-medium">Owner</span>
																</div>
															) : member.role === "admin" ? (
																<div
																	className={cn(
																		"flex items-center gap-1 rounded-full bg-blue-500/20 px-2 py-0.5 text-blue-700 text-xs dark:text-blue-400",
																		isMobile && "text-sm",
																	)}
																>
																	<Shield className="h-3 w-3" />
																	<span className="font-medium">Admin</span>
																</div>
															) : (
																<div
																	className={cn(
																		"flex items-center gap-1 rounded-full bg-gray-500/20 px-2 py-0.5 text-gray-700 text-xs dark:text-gray-400",
																		isMobile && "text-sm",
																	)}
																>
																	<User className="h-3 w-3" />
																	<span className="font-medium">Member</span>
																</div>
															)}
														</div>
													</div>
												</div>

												{canManage && (
													<DropdownMenu>
														<DropdownMenuTrigger asChild>
															<Button
																variant="ghost"
																size="icon"
																className="h-8 w-8"
															>
																<MoreVertical className="h-4 w-4" />
															</Button>
														</DropdownMenuTrigger>
														<DropdownMenuContent align="end">
															{canChangeRole && (
																<>
																	{member.role === "admin" ? (
																		<DropdownMenuItem
																			onClick={() =>
																				handleUpdateMemberRole(
																					member.userId,
																					"member",
																					displayName,
																				)
																			}
																		>
																			<User className="mr-2 h-4 w-4" />
																			Demote to Member
																		</DropdownMenuItem>
																	) : (
																		<DropdownMenuItem
																			onClick={() =>
																				handleUpdateMemberRole(
																					member.userId,
																					"admin",
																					displayName,
																				)
																			}
																		>
																			<Shield className="mr-2 h-4 w-4" />
																			Promote to Admin
																		</DropdownMenuItem>
																	)}
																</>
															)}
															<DropdownMenuItem
																onClick={() =>
																	handleRemoveMemberClick(
																		member.userId,
																		displayName,
																	)
																}
																className="text-red-600 focus:text-red-600"
															>
																<UserMinus className="mr-2 h-4 w-4" />
																Remove Member
															</DropdownMenuItem>
														</DropdownMenuContent>
													</DropdownMenu>
												)}
											</div>
										);
									})
								)}
							</div>

							{/* Pending Invitations */}
							{isAdmin &&
								pendingInvitations &&
								pendingInvitations.length > 0 && (
									<div className="space-y-2">
										<p
											className={cn(
												"font-medium text-muted-foreground text-sm",
												isMobile && "text-base",
											)}
										>
											Pending Invitations
										</p>
										{pendingInvitations.map((invitation) => (
											<div
												key={invitation._id}
												className="flex items-center justify-between rounded-lg border bg-card p-3"
											>
												<div className="flex items-center gap-3">
													<div
														className={cn(
															"flex h-9 w-9 items-center justify-center rounded-full bg-muted font-semibold text-sm",
															isMobile && "text-base",
														)}
													>
														?
													</div>
													<div>
														<p
															className={cn(
																"font-medium text-sm",
																isMobile && "text-base",
															)}
														>
															@{invitation.invitedUsername}
														</p>
														<div className="flex items-center gap-1.5">
															<div
																className={cn(
																	"flex items-center gap-1 rounded-full bg-orange-500/20 px-2 py-0.5 text-orange-700 text-xs dark:text-orange-400",
																	isMobile && "text-sm",
																)}
															>
																<UserPlus className="h-3 w-3" />
																<span className="font-medium">Invited</span>
															</div>
														</div>
													</div>
												</div>
											</div>
										))}
									</div>
								)}
						</div>

						{/* Join Requests - Admin/Owner Only */}
						{isAdmin && pendingRequests && pendingRequests.length > 0 && (
							<div className="space-y-3">
								<JoinRequestsList channelId={channelId} />
							</div>
						)}

						{/* Leave/Delete Channel Actions */}
						<div className="space-y-3 border-t pt-6">
							{!isAdmin && (
								<Button
									variant="outline"
									className={cn(
										"w-full text-red-600 hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-950 dark:hover:text-red-400",
										isMobile && "text-base",
									)}
									onClick={() => setIsLeaveModalOpen(true)}
								>
									<LogOut className="mr-2 h-4 w-4" />
									Leave Channel
								</Button>
							)}
							{isOwner && (
								<Button
									variant="destructive"
									className={cn("w-full", isMobile && "text-base")}
									onClick={() => setIsDeleteModalOpen(true)}
								>
									<Trash2 className="mr-2 h-4 w-4" />
									Delete Channel
								</Button>
							)}
						</div>
					</div>
				</div>
			</div>

			{/* Add Member Modal */}
			<AddMemberModal
				isOpen={isAddMemberModalOpen}
				onClose={() => setIsAddMemberModalOpen(false)}
				channelId={channelId}
			/>

			{/* Leave Channel Confirmation Modal */}
			<ConfirmationModal
				isOpen={isLeaveModalOpen}
				onClose={() => setIsLeaveModalOpen(false)}
				onConfirm={handleLeaveChannel}
				title="Leave Channel"
				description="Are you sure you want to leave this channel? You will need a join code to rejoin."
				confirmButtonText="Leave Channel"
				cancelButtonText="Cancel"
				confirmVariant="destructive"
				isLoading={isLeaving}
			/>

			{/* Delete Channel Confirmation Modal */}
			<ConfirmationModal
				isOpen={isDeleteModalOpen}
				onClose={() => setIsDeleteModalOpen(false)}
				onConfirm={handleDeleteChannel}
				title="Delete Channel"
				description="Are you sure you want to delete this channel? This action cannot be undone. Messages will be removed later."
				confirmButtonText="Delete Channel"
				cancelButtonText="Cancel"
				confirmVariant="destructive"
				isLoading={isDeleting}
			/>

			{/* Remove Member Confirmation Modal */}
			<ConfirmationModal
				isOpen={removeMemberModal.isOpen}
				onClose={() =>
					setRemoveMemberModal({ isOpen: false, userId: "", userName: "" })
				}
				onConfirm={handleRemoveMember}
				title="Remove Member"
				description={`Are you sure you want to remove ${removeMemberModal.userName} from this channel?`}
				confirmButtonText="Remove Member"
				cancelButtonText="Cancel"
				confirmVariant="destructive"
				isLoading={isRemovingMember}
			/>
		</>
	);
}
