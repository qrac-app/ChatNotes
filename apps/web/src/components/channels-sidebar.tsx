import { Link, useNavigate } from "@tanstack/react-router";
import { api } from "@tanstack-convex-hackaton/backend/convex/_generated/api";
import type {
	Doc,
	Id,
} from "@tanstack-convex-hackaton/backend/convex/_generated/dataModel";
import { CheckoutDialog, useCustomer } from "autumn-js/react";
import { useQuery } from "convex/react";
import {
	ChevronsUpDown,
	Inbox,
	LogIn,
	LogOut,
	Plus,
	Search,
	Settings,
	X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { CreateChannelModal } from "@/components/create-channel-modal";
import { JoinChannelModal } from "@/components/join-channel-modal";
import { Button } from "@/components/ui/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
	Sidebar,
	SidebarContent,
	SidebarFooter,
	SidebarHeader,
	SidebarInput,
	SidebarMenu,
	SidebarMenuButton,
	SidebarMenuItem,
	useSidebar,
} from "@/components/ui/sidebar";
import { UpgradeToProModal } from "@/components/upgrade-to-pro-modal";
import UserMenu from "@/components/user-menu";
import { useChannelLimit } from "@/hooks/use-channel-limit";
import { authClient } from "@/lib/auth-client";
import { cn, getInitials } from "@/lib/utils";

interface ChannelsSidebarProps {
	selectedChannelId: Id<"groups"> | null;
	onChannelSelect: (channelId: Id<"groups">) => void;
	onCreateChannel: (data: {
		name: string;
		description?: string;
	}) => Promise<void>;
}

export function ChannelsSidebar({
	selectedChannelId,
	onChannelSelect,
	onCreateChannel,
}: ChannelsSidebarProps) {
	const { customer, track, check, checkout } = useCustomer();
	const channelLimit = useChannelLimit();
	const navigate = useNavigate();
	const [searchQuery, setSearchQuery] = useState("");
	const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
	const [isJoinModalOpen, setIsJoinModalOpen] = useState(false);
	const [isUpgradeModalOpen, setIsUpgradeModalOpen] = useState(false);
	const groups = useQuery(api.groups.list);
	const pendingRequestsCount = useQuery(api.joinRequests.listMyPendingRequests);
	const user = useQuery(api.auth.getCurrentUser);
	const { isMobile, setOpenMobile } = useSidebar();

	// Ensure sidebar is open on mobile when no channel is selected
	useEffect(() => {
		if (isMobile && selectedChannelId === null) {
			setOpenMobile(true);
		}
	}, [isMobile, selectedChannelId, setOpenMobile]);

	// Prevent closing sidebar on mobile when no channel is selected
	const handleOpenChange = (open: boolean) => {
		// Don't allow closing if no channel is selected on mobile
		if (isMobile && selectedChannelId === null && !open) {
			return;
		}
		setOpenMobile(open);
	};

	const handleChannelSelect = (channelId: Id<"groups">) => {
		onChannelSelect(channelId);
		// Close mobile sidebar when channel is selected
		if (isMobile) {
			setOpenMobile(false);
		}
	};

	const handleCreateChannelSuccess = async (data: {
		name: string;
		description?: string;
	}) => {
		// // Check channel limit before creating
		if (!channelLimit.canCreate && !channelLimit.isLoading) {
			setIsCreateModalOpen(false);
			setIsUpgradeModalOpen(true);
			return;
		}

		try {
			await onCreateChannel(data);
			setIsCreateModalOpen(false);
		} catch (error) {
			console.error("Failed to create channel:", error);
			// If error is about channel limit, show upgrade modal
			if (
				error instanceof Error &&
				(error.message.includes("Channel limit reached") ||
					error.message.includes("channel limit") ||
					error.message.includes("Unable to verify"))
			) {
				setIsCreateModalOpen(false);
				setIsUpgradeModalOpen(true);
			}
		}
	};

	const filteredGroups = useMemo(() => {
		if (!groups) return undefined;
		if (!searchQuery.trim()) return groups;
		return groups.filter((group) =>
			group.name.toLowerCase().includes(searchQuery.toLowerCase()),
		);
	}, [groups, searchQuery]);

	return (
		<>
			<Sidebar onOpenChange={handleOpenChange}>
				<SidebarHeader className="border-sidebar-border border-b p-4">
					<div className="mb-4 flex items-center justify-between gap-2">
						<h1
							className={cn(
								"font-bold text-sidebar-foreground text-xl",
								isMobile && "text-2xl",
							)}
						>
							ChatNotes
						</h1>
						<UserMenu />
					</div>

					{/* Search Bar */}
					<div className="relative mb-3">
						<Search
							className={cn(
								"-translate-y-1/2 absolute top-1/2 left-2 text-sidebar-foreground/70",
								isMobile ? "h-5 w-5" : "h-4 w-4",
							)}
						/>
						<SidebarInput
							type="text"
							value={searchQuery}
							onChange={(e) => setSearchQuery(e.target.value)}
							placeholder="Search channels..."
							className={cn(
								"border-border bg-input pl-8 text-foreground placeholder:text-muted-foreground focus:border-ring focus:bg-input",
								isMobile && "pl-10 text-base",
								searchQuery && "pr-8",
							)}
						/>
						{searchQuery && (
							<button
								type="button"
								onClick={() => setSearchQuery("")}
								className="-translate-y-1/2 absolute top-1/2 right-2 text-muted-foreground transition-colors hover:text-foreground"
							>
								<X className={cn(isMobile ? "h-5 w-5" : "h-4 w-4")} />
							</button>
						)}
					</div>

					{/* Channel Action Buttons */}
					<div className="space-y-2">
						<Button
							onClick={() => setIsJoinModalOpen(true)}
							className={cn("w-full", isMobile && "py-3 text-base")}
							variant="default"
						>
							<LogIn className={cn("mr-2", isMobile ? "h-5 w-5" : "h-4 w-4")} />
							Join Channel
						</Button>
						{(pendingRequestsCount?.length || 0) > 0 && (
							<Button
								asChild
								className={cn("relative w-full", isMobile && "py-3 text-base")}
								variant="secondary"
							>
								<Link to="/join-requests">
									<Inbox
										className={cn("mr-2", isMobile ? "h-5 w-5" : "h-4 w-4")}
									/>
									Join Requests
									{pendingRequestsCount && pendingRequestsCount.length > 0 && (
										<span
											className={cn(
												"ml-auto rounded-full bg-red-600 px-2 py-0.5 text-white text-xs",
												isMobile && "text-sm",
											)}
										>
											{pendingRequestsCount.length}
										</span>
									)}
								</Link>
							</Button>
						)}
						<Button
							onClick={() => setIsCreateModalOpen(true)}
							className={cn(
								"w-full border-border bg-input font-semibold text-foreground hover:border-ring hover:bg-secondary",
								isMobile && "py-3 text-base",
							)}
							variant="outline"
						>
							<Plus className={cn("mr-2", isMobile ? "h-5 w-5" : "h-4 w-4")} />
							New Channel
						</Button>
					</div>
				</SidebarHeader>

				<SidebarContent className="overflow-y-auto">
					{groups === undefined ? (
						<div
							className={cn(
								"p-4 text-center text-muted-foreground text-sm",
								isMobile && "text-base",
							)}
						>
							Loading channels...
						</div>
					) : groups === null ? (
						<div
							className={cn(
								"p-4 text-center text-muted-foreground text-sm",
								isMobile && "text-base",
							)}
						>
							Unable to load channels
						</div>
					) : filteredGroups?.length === 0 ? (
						<div
							className={cn(
								"p-4 text-center text-muted-foreground text-sm",
								isMobile && "text-base",
							)}
						>
							{searchQuery
								? "No channels found"
								: "No channels yet. Create or join one above!"}
						</div>
					) : (
						<div className="space-y-2 p-2">
							<div className="divide-y divide-sidebar-border">
								{filteredGroups?.map((group) => (
									<ChannelListItem
										key={group._id}
										group={group}
										isActive={selectedChannelId === group._id}
										onClick={() => handleChannelSelect(group._id)}
									/>
								))}
							</div>
						</div>
					)}

					<Button
						type="button"
						onClick={() =>
							checkout({
								productId: "chat_notes",
								dialog: CheckoutDialog,
							})
						}
						className="mr-4 ml-4"
					>
						🚀 Upgrade to Pro
					</Button>
				</SidebarContent>

				<SidebarFooter
					className={cn(
						"border-sidebar-border border-t",
						isMobile ? "p-3" : "p-2",
					)}
				>
					<SidebarMenu>
						<SidebarMenuItem>
							<DropdownMenu>
								<DropdownMenuTrigger asChild>
									<SidebarMenuButton
										size="lg"
										className={cn(
											"data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground",
											isMobile && "h-14",
										)}
									>
										<span
											className={cn(
												"relative flex shrink-0 overflow-hidden rounded-lg",
												isMobile ? "size-10" : "size-8",
											)}
										>
											{user?.image ? (
												<img
													src={user.image}
													alt={user.name || user.email || "User"}
													className="aspect-square size-full"
												/>
											) : (
												<div
													className={cn(
														"flex size-full items-center justify-center rounded-lg bg-sidebar-accent font-semibold text-sidebar-accent-foreground",
														isMobile ? "text-sm" : "text-xs",
													)}
												>
													{getInitials(user?.name || null, user?.email || null)}
												</div>
											)}
										</span>
										<div
											className={cn(
												"grid flex-1 text-left leading-tight",
												isMobile ? "text-base" : "text-sm",
											)}
										>
											<span
												className={cn(
													"truncate font-medium",
													isMobile && "text-base",
												)}
											>
												{user?.name || "User"}
											</span>
											<span
												className={cn(
													"truncate text-sidebar-foreground/70",
													isMobile ? "text-sm" : "text-xs",
												)}
											>
												{user?.email || ""}
											</span>
										</div>
										<ChevronsUpDown
											className={cn("ml-auto", isMobile ? "size-5" : "size-4")}
										/>
									</SidebarMenuButton>
								</DropdownMenuTrigger>
								<DropdownMenuContent
									className={cn(
										"w-[--radix-popper-anchor-width]",
										isMobile && "min-w-48 p-2",
									)}
									side="top"
									align="end"
									sideOffset={4}
								>
									<DropdownMenuLabel
										className={cn(isMobile && "px-3 py-2 text-base")}
									>
										My Account
									</DropdownMenuLabel>
									<DropdownMenuSeparator />
									<DropdownMenuItem
										disabled
										className={cn(isMobile && "px-3 py-2.5")}
									>
										<span
											className={cn(
												"text-muted-foreground",
												isMobile ? "text-sm" : "text-xs",
											)}
										>
											{user?.email}
										</span>
									</DropdownMenuItem>
									<DropdownMenuItem
										asChild
										className={cn(isMobile && "px-3 py-2.5")}
									>
										<Link to="/settings/profile" className="cursor-pointer">
											<Settings
												className={cn("mr-2", isMobile ? "h-5 w-5" : "h-4 w-4")}
											/>
											<span className={cn(isMobile && "text-base")}>
												Settings
											</span>
										</Link>
									</DropdownMenuItem>
									<DropdownMenuSeparator />
									<DropdownMenuItem
										onClick={() => {
											authClient.signOut({
												fetchOptions: {
													onSuccess: () => {
														navigate({ to: "/" });
													},
												},
											});
										}}
										className={cn(
											"text-destructive focus:text-destructive",
											isMobile && "px-3 py-2.5 text-base",
										)}
									>
										<LogOut
											className={cn(
												"mr-2 text-destructive",
												isMobile ? "h-5 w-5" : "h-4 w-4",
											)}
										/>
										Sign out
									</DropdownMenuItem>
								</DropdownMenuContent>
							</DropdownMenu>
						</SidebarMenuItem>
					</SidebarMenu>
				</SidebarFooter>
			</Sidebar>

			{/* Join Channel Modal */}
			<JoinChannelModal
				isOpen={isJoinModalOpen}
				onClose={() => setIsJoinModalOpen(false)}
				onSuccess={() => {
					// Optionally refresh the channels list or show a notification
				}}
			/>

			{/* Create Channel Modal */}
			<CreateChannelModal
				isOpen={isCreateModalOpen}
				onClose={() => setIsCreateModalOpen(false)}
				onSuccess={handleCreateChannelSuccess}
			/>

			{/* Upgrade to Pro Modal */}
			<UpgradeToProModal
				isOpen={isUpgradeModalOpen}
				onClose={() => setIsUpgradeModalOpen(false)}
				message="You've reached the maximum number of channels (5) allowed on the free plan. Upgrade to Pro to create unlimited channels and unlock more features."
			/>
		</>
	);
}

function ChannelListItem({
	group,
	isActive,
	onClick,
}: {
	group: Doc<"groups">;
	isActive: boolean;
	onClick: () => void;
}) {
	const { isMobile } = useSidebar();
	return (
		<button
			type="button"
			onClick={onClick}
			className={cn(
				"block w-full px-4 py-3 text-left transition-colors",
				isActive
					? "bg-sidebar-accent font-semibold text-sidebar-accent-foreground"
					: "text-sidebar-foreground hover:bg-secondary/30",
			)}
		>
			<div
				className={cn(
					"font-semibold text-sidebar-foreground",
					isMobile && "text-base",
				)}
			>
				{group.name}
			</div>
			{group.description && (
				<div
					className={cn(
						"mt-1 truncate text-muted-foreground text-sm",
						isMobile && "text-base",
					)}
				>
					{group.description}
				</div>
			)}
		</button>
	);
}
