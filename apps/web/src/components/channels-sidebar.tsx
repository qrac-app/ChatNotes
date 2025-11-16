import { Link } from "@tanstack/react-router";
import { api } from "@tanstack-convex-hackaton/backend/convex/_generated/api";
import type {
	Doc,
	Id,
} from "@tanstack-convex-hackaton/backend/convex/_generated/dataModel";
import { useQuery } from "convex/react";
import { Inbox, LogIn, Plus, Search, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { CreateChannelModal } from "@/components/create-channel-modal";
import { JoinChannelModal } from "@/components/join-channel-modal";
import { Button } from "@/components/ui/button";
import {
	Sidebar,
	SidebarContent,
	SidebarHeader,
	SidebarInput,
	useSidebar,
} from "@/components/ui/sidebar";
import UserMenu from "@/components/user-menu";
import { cn } from "@/lib/utils";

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
	const [searchQuery, setSearchQuery] = useState("");
	const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
	const [isJoinModalOpen, setIsJoinModalOpen] = useState(false);
	const groups = useQuery(api.groups.list);
	const pendingRequestsCount = useQuery(api.joinRequests.listMyPendingRequests);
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
		try {
			await onCreateChannel(data);
			setIsCreateModalOpen(false);
		} catch (error) {
			console.error("Failed to create channel:", error);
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
						<h1 className="font-bold text-sidebar-foreground text-xl">
							ChatNotes
						</h1>
						<UserMenu />
					</div>

					{/* Search Bar */}
					<div className="relative mb-3">
						<Search className="-translate-y-1/2 absolute top-1/2 left-2 h-4 w-4 text-sidebar-foreground/70" />
						<SidebarInput
							type="text"
							value={searchQuery}
							onChange={(e) => setSearchQuery(e.target.value)}
							placeholder="Search channels..."
							className={cn(
								"border-border bg-input pl-8 text-foreground placeholder:text-muted-foreground focus:border-ring focus:bg-input",
								searchQuery && "pr-8",
							)}
						/>
						{searchQuery && (
							<button
								type="button"
								onClick={() => setSearchQuery("")}
								className="-translate-y-1/2 absolute top-1/2 right-2 text-muted-foreground transition-colors hover:text-foreground"
							>
								<X className="h-4 w-4" />
							</button>
						)}
					</div>

					{/* Channel Action Buttons */}
					<div className="space-y-2">
						<Button
							onClick={() => setIsJoinModalOpen(true)}
							className="w-full"
							variant="default"
						>
							<LogIn className="mr-2 h-4 w-4" />
							Join Channel
						</Button>
						{(pendingRequestsCount?.length || 0) > 0 && (
							<Button asChild className="relative w-full" variant="secondary">
								<Link to="/join-requests">
									<Inbox className="mr-2 h-4 w-4" />
									Join Requests
									{pendingRequestsCount && pendingRequestsCount.length > 0 && (
										<span className="ml-auto rounded-full bg-red-600 px-2 py-0.5 text-white text-xs">
											{pendingRequestsCount.length}
										</span>
									)}
								</Link>
							</Button>
						)}
						<Button
							onClick={() => setIsCreateModalOpen(true)}
							className="w-full border-border bg-input font-semibold text-foreground hover:border-ring hover:bg-secondary"
							variant="outline"
						>
							<Plus className="mr-2 h-4 w-4" />
							New Channel
						</Button>
					</div>
				</SidebarHeader>

				<SidebarContent className="overflow-y-auto">
					{groups === undefined ? (
						<div className="p-4 text-center text-muted-foreground text-sm">
							Loading channels...
						</div>
					) : groups === null ? (
						<div className="p-4 text-center text-muted-foreground text-sm">
							Unable to load channels
						</div>
					) : filteredGroups?.length === 0 ? (
						<div className="p-4 text-center text-muted-foreground text-sm">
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
				</SidebarContent>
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
			<div className="font-semibold text-sidebar-foreground">{group.name}</div>
			{group.description && (
				<div className="mt-1 truncate text-muted-foreground text-sm">
					{group.description}
				</div>
			)}
		</button>
	);
}
