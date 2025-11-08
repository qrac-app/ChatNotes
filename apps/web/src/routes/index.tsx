import { createFileRoute } from "@tanstack/react-router";
import { api } from "@tanstack-convex-hackaton/backend/convex/_generated/api";
import type { Id } from "@tanstack-convex-hackaton/backend/convex/_generated/dataModel";
import {
	Authenticated,
	AuthLoading,
	Unauthenticated,
	useMutation,
	useQuery,
} from "convex/react";
import { Plus, Search, X } from "lucide-react";
import { useMemo, useState } from "react";
import { ChannelChat } from "@/components/channel-chat";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import UserMenu from "@/components/user-menu";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
	component: HomeComponent,
});

function HomeComponent() {
	const [newChannelName, setNewChannelName] = useState("");
	const [searchQuery, setSearchQuery] = useState("");
	const [isCreatingChannel, setIsCreatingChannel] = useState(false);
	const [selectedChannelId, setSelectedChannelId] =
		useState<Id<"groups"> | null>(null);
	const groups = useQuery(api.groups.list);
	const createGroup = useMutation(api.groups.create);

	const handleCreateChannel = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!newChannelName.trim()) return;

		try {
			const newGroup = await createGroup({
				name: newChannelName.trim(),
				type: "group",
				isPrivate: false,
			});
			setNewChannelName("");
			setIsCreatingChannel(false);
			// Select the new channel
			if (newGroup) {
				setSelectedChannelId(newGroup._id);
			}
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
			<Authenticated>
				<div className="flex h-full overflow-hidden">
					{/* Sidebar - Channel List */}
					<div className="flex w-80 shrink-0 flex-col border-sidebar-border border-r bg-sidebar">
						{/* Sidebar Header */}
						<div className="shrink-0 border-sidebar-border border-b bg-sidebar p-4">
							<div className="mb-4 flex items-center justify-between">
								<h1 className="font-bold text-sidebar-foreground text-xl">
									Channels
								</h1>
								<UserMenu />
							</div>

							{/* Search Bar */}
							<div className="relative mb-3">
								<Search className="-translate-y-1/2 absolute top-1/2 left-2 h-4 w-4 text-sidebar-foreground/70" />
								<Input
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

							{/* Create Channel Button */}
							{!isCreatingChannel ? (
								<Button
									onClick={() => setIsCreatingChannel(true)}
									className="w-full border-border bg-input font-semibold text-foreground hover:border-ring hover:bg-secondary"
									variant="outline"
								>
									<Plus className="mr-2 h-4 w-4" />
									New Channel
								</Button>
							) : (
								<form onSubmit={handleCreateChannel} className="space-y-2">
									<Input
										type="text"
										value={newChannelName}
										onChange={(e) => setNewChannelName(e.target.value)}
										placeholder="Channel name..."
										className="border-border bg-input text-foreground placeholder:text-muted-foreground focus:border-ring focus:bg-input"
										autoFocus
										onKeyDown={(e) => {
											if (e.key === "Escape") {
												setIsCreatingChannel(false);
												setNewChannelName("");
											}
										}}
									/>
									<div className="flex gap-2">
										<Button
											type="submit"
											size="sm"
											disabled={!newChannelName.trim()}
											className="bg-primary font-semibold text-primary-foreground hover:bg-primary/90"
										>
											Create
										</Button>
										<Button
											type="button"
											size="sm"
											variant="outline"
											onClick={() => {
												setIsCreatingChannel(false);
												setNewChannelName("");
											}}
											className="border-border bg-transparent text-foreground hover:bg-secondary"
										>
											Cancel
										</Button>
									</div>
								</form>
							)}
						</div>

						{/* Channel List */}
						<div className="flex-1 overflow-y-auto bg-sidebar">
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
										: "No channels yet. Create one above!"}
								</div>
							) : (
								<div className="divide-y divide-sidebar-border">
									{filteredGroups?.map((group) => (
										<ChannelListItem
											key={group._id}
											group={group}
											isActive={selectedChannelId === group._id}
											onClick={() => setSelectedChannelId(group._id)}
										/>
									))}
								</div>
							)}
						</div>
					</div>

					{/* Main Content Area */}
					<div className="flex-1 overflow-hidden bg-background">
						{selectedChannelId ? (
							<ChannelChat channelId={selectedChannelId} />
						) : (
							<div className="flex h-full items-center justify-center">
								<div className="text-center">
									<h2 className="mb-2 font-semibold text-foreground text-xl">
										Select a channel
									</h2>
									<p className="text-muted-foreground">
										Choose a channel from the sidebar to start chatting
									</p>
								</div>
							</div>
						)}
					</div>
				</div>
			</Authenticated>
			<Unauthenticated>
				<div className="flex h-full items-center justify-center p-4">
					<div className="text-center">
						<h2 className="mb-2 font-semibold text-xl">
							Authentication Required
						</h2>
						<p className="mb-4 text-muted-foreground">
							Please sign in to view channels
						</p>
					</div>
				</div>
			</Unauthenticated>
			<AuthLoading>
				<div className="flex h-full items-center justify-center">
					<p>Loading...</p>
				</div>
			</AuthLoading>
		</>
	);
}

function ChannelListItem({
	group,
	isActive,
	onClick,
}: {
	group: any;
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
