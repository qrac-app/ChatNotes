import { api } from "@tanstack-convex-hackaton/backend/convex/_generated/api";
import type { Id } from "@tanstack-convex-hackaton/backend/convex/_generated/dataModel";
import { useMutation, usePaginatedQuery, useQuery } from "convex/react";
import {
	ArrowLeft,
	CheckSquare,
	MessageSquare,
	MoreVertical,
	Pencil,
	Trash2,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChannelSidebar } from "@/components/channel-sidebar";
import { DeleteMessageModal } from "@/components/delete-message-modal";
import { EmojiPicker } from "@/components/emoji-picker";
import { TodoListView } from "@/components/todo-list-view";
import { Button } from "@/components/ui/button";
import {
	ContextMenu,
	ContextMenuContent,
	ContextMenuItem,
	ContextMenuTrigger,
} from "@/components/ui/context-menu";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useSidebar } from "@/components/ui/sidebar";
import { Textarea } from "@/components/ui/textarea";
import { useIsMobile } from "@/hooks/use-mobile";
import { cn, getInitials, getUserColor } from "@/lib/utils";

/**
 * Component to get image URL from storage ID or fallback to imageUrl
 */
function useProfileImageUrl(
	profile: {
		imageStorageId?: Id<"_storage">;
		imageUrl?: string | null;
	} | null,
) {
	const imageUrl = useQuery(
		api.profiles.getProfileImageUrl,
		profile?.imageStorageId ? { storageId: profile.imageStorageId } : "skip",
	);

	return imageUrl || profile?.imageUrl || null;
}

/**
 * Component to display author avatar with image from storage ID
 */
function AuthorAvatar({
	authorProfile,
	displayName,
	userColor,
}: {
	authorProfile: {
		_id: string;
		name?: string | null;
		username?: string | null;
		imageStorageId?: Id<"_storage">;
		imageUrl?: string | null;
	} | null;
	displayName: string;
	userColor: string;
}) {
	const finalImageUrl = useProfileImageUrl(authorProfile);
	const isMobile = useIsMobile();

	return (
		<div className="mb-1 flex items-center gap-2" style={{ color: userColor }}>
			{finalImageUrl ? (
				<img
					src={finalImageUrl}
					alt={displayName}
					className="h-6 w-6 rounded-full object-cover"
				/>
			) : (
				<div
					className="flex h-6 w-6 items-center justify-center rounded-full font-semibold text-white text-xs"
					style={{ backgroundColor: userColor }}
				>
					{getInitials(authorProfile?.name || null)}
				</div>
			)}
			<span className={cn("font-medium text-xs", isMobile && "text-sm")}>
				{displayName}
			</span>
		</div>
	);
}

/**
 * Component to display completedBy avatar (smaller size)
 */
function CompletedByAvatar({
	completedByProfile,
	completedByDisplayName,
}: {
	completedByProfile: {
		_id: string;
		name?: string | null;
		username?: string | null;
		imageStorageId?: Id<"_storage">;
		imageUrl?: string | null;
	} | null;
	completedByDisplayName: string | null;
}) {
	const finalImageUrl = useProfileImageUrl(completedByProfile);
	const userColor = getUserColor(completedByProfile?._id || "");
	const isMobile = useIsMobile();

	if (!completedByProfile) return null;

	return finalImageUrl ? (
		<img
			src={finalImageUrl}
			alt={completedByDisplayName || ""}
			className="h-3 w-3 rounded-full object-cover"
		/>
	) : (
		<div
			className={cn(
				"flex h-3 w-3 items-center justify-center rounded-full font-semibold text-[8px] text-white",
				isMobile && "text-[10px]",
			)}
			style={{
				backgroundColor: userColor,
			}}
		>
			{getInitials(completedByProfile.name || null)}
		</div>
	);
}

interface ChannelChatProps {
	channelId: Id<"groups">;
	onBack?: () => void;
}

export function ChannelChat({ channelId, onBack }: ChannelChatProps) {
	const isMobile = useIsMobile();
	const { setOpenMobile } = useSidebar();
	const [viewMode, setViewMode] = useState<"chat" | "todos">("chat");
	const currentUserId = useQuery(api.auth.getCurrentUserId);
	const group = useQuery(api.groups.getById, {
		groupId: channelId,
	});
	const currentMembership = useQuery(api.channelMembers.checkMembership, {
		channelId,
	});
	const todos = useQuery(api.messages.listTodosByGroup, {
		groupId: channelId,
	});
	const [isSidebarOpen, setIsSidebarOpen] = useState(false);
	const [newestMessageTimestamp, setNewestMessageTimestamp] = useState<
		number | null
	>(null);

	// Paginated query for messages
	const { results, status, loadMore } = usePaginatedQuery(
		api.messages.listByGroup,
		{ groupId: channelId },
		{ initialNumItems: 20 },
	);

	// Reverse results for display (oldest first, newest last)
	const displayMessages = results ? [...results].reverse() : [];

	const createMessage = useMutation(api.messages.create);
	const updateMessage = useMutation(api.messages.update);
	const convertToTodo = useMutation(api.messages.convertToTodo);
	const convertToText = useMutation(api.messages.convertToText);
	const toggleTodo = useMutation(api.messages.toggleTodo);
	const deleteMessage = useMutation(api.messages.deleteMessage);
	const [messageContent, setMessageContent] = useState("");
	const [editingMessageId, setEditingMessageId] =
		useState<Id<"messages"> | null>(null);
	const [editContent, setEditContent] = useState("");
	const [shouldScrollToBottom, setShouldScrollToBottom] = useState(true);
	const [deleteModalOpen, setDeleteModalOpen] = useState(false);
	const [deletingMessageId, setDeletingMessageId] =
		useState<Id<"messages"> | null>(null);
	const [isDeleting, setIsDeleting] = useState(false);
	const messagesEndRef = useRef<HTMLDivElement>(null);
	const messagesContainerRef = useRef<HTMLDivElement>(null);
	const messagesStartRef = useRef<HTMLDivElement>(null);
	const textareaRef = useRef<HTMLTextAreaElement>(null);
	const editTextareaRef = useRef<HTMLTextAreaElement>(null);
	const previousScrollHeightRef = useRef<number>(0);
	const channelHeaderRef = useRef<HTMLDivElement>(null);
	const todoHeaderRef = useRef<HTMLDivElement>(null);
	const inputAreaRef = useRef<HTMLDivElement>(null);

	// Track newest message timestamp for auto-scroll detection
	useEffect(() => {
		if (displayMessages.length > 0) {
			const newest = displayMessages[displayMessages.length - 1];
			if (newestMessageTimestamp === null) {
				// Initial load: set the newest message timestamp
				setNewestMessageTimestamp(newest.createdAt);
			} else if (newest.createdAt > newestMessageTimestamp) {
				// New messages detected: auto-scroll if user is near bottom
				if (shouldScrollToBottom) {
					setTimeout(() => {
						messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
					}, 100);
				}
				setNewestMessageTimestamp(newest.createdAt);
			}
		}
	}, [displayMessages, newestMessageTimestamp, shouldScrollToBottom]);

	// Reset when channel changes
	useEffect(() => {
		setNewestMessageTimestamp(null);
		setShouldScrollToBottom(true);
		setIsSidebarOpen(false);
	}, [channelId]);

	// Reset newest message timestamp when switching back to chat view
	// This ensures we detect new messages that arrived while in todos view
	useEffect(() => {
		if (viewMode === "chat") {
			// Reset to null so we can detect new messages when coming back from todos
			setNewestMessageTimestamp(null);
			// Also reset scroll behavior to auto-scroll to bottom
			setShouldScrollToBottom(true);
			// Force a small delay to ensure DOM is ready before setting up scroll listeners
			// This helps ensure scroll detection works properly after remounting
		}
	}, [viewMode]);

	// Profile data is now included in messages from the backend

	// Auto-scroll to bottom on initial load
	useEffect(() => {
		if (
			shouldScrollToBottom &&
			displayMessages.length > 0 &&
			newestMessageTimestamp === null
		) {
			// Initial load: scroll to bottom
			setTimeout(() => {
				messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
			}, 100);
		}
	}, [displayMessages.length, shouldScrollToBottom, newestMessageTimestamp]);

	// Preserve scroll position when loading older messages
	useEffect(() => {
		if (status === "LoadingMore" && messagesContainerRef.current) {
			// Store scroll height before loading
			previousScrollHeightRef.current =
				messagesContainerRef.current.scrollHeight;
		}
		if (
			status !== "LoadingMore" &&
			status !== "LoadingFirstPage" &&
			messagesContainerRef.current
		) {
			const container = messagesContainerRef.current;
			const previousScrollHeight = previousScrollHeightRef.current;
			const currentScrollHeight = container.scrollHeight;
			const scrollDifference = currentScrollHeight - previousScrollHeight;

			// Maintain scroll position by adjusting scrollTop
			if (scrollDifference > 0 && previousScrollHeight > 0) {
				container.scrollTop = container.scrollTop + scrollDifference;
			}
		}
	}, [displayMessages.length, status]);

	// Load more messages when scrolling to top
	const loadMoreMessages = useCallback(() => {
		if (status !== "CanLoadMore" || displayMessages.length === 0) {
			return;
		}

		setShouldScrollToBottom(false);

		// Store current scroll height before loading
		if (messagesContainerRef.current) {
			previousScrollHeightRef.current =
				messagesContainerRef.current.scrollHeight;
		}

		// Load more messages using pagination
		loadMore(20);
	}, [status, displayMessages.length, loadMore]);

	// Scroll detection for infinite scroll
	// Re-run when viewMode changes to ensure listeners are set up after remounting
	useEffect(() => {
		// Only set up scroll detection when in chat view
		if (viewMode !== "chat") return;

		const container = messagesContainerRef.current;
		if (!container) return;

		let lastScrollTop = container.scrollTop;
		let scrollTimeout: NodeJS.Timeout;

		const handleScroll = () => {
			const currentScrollTop = container.scrollTop;
			const scrollDirection = currentScrollTop > lastScrollTop ? "down" : "up";
			lastScrollTop = currentScrollTop;

			// Clear any existing timeout
			clearTimeout(scrollTimeout);

			// Only check for loading more if user is scrolling UP (towards top)
			// and has been near the top for a brief moment (debounce)
			if (scrollDirection === "up") {
				scrollTimeout = setTimeout(() => {
					// Check if scrolled near the top (within 200px)
					if (container.scrollTop < 200 && status === "CanLoadMore") {
						loadMoreMessages();
					}
				}, 150); // Small debounce to prevent triggering while actively scrolling
			}

			// Check if scrolled to bottom - enable auto-scroll for new messages
			const isNearBottom =
				container.scrollHeight - container.scrollTop - container.clientHeight <
				100;
			if (isNearBottom) {
				setShouldScrollToBottom(true);
			}
		};

		container.addEventListener("scroll", handleScroll);
		return () => {
			container.removeEventListener("scroll", handleScroll);
			clearTimeout(scrollTimeout);
		};
	}, [status, displayMessages.length, loadMoreMessages, viewMode]);

	// Auto-resize textarea
	useEffect(() => {
		const textarea = textareaRef.current;
		if (textarea) {
			textarea.style.height = "auto";
			textarea.style.height = `${Math.min(textarea.scrollHeight, 120)}px`;
		}
	}, [messageContent]);

	// Auto-resize edit textarea
	useEffect(() => {
		const textarea = editTextareaRef.current;
		if (textarea && editingMessageId) {
			textarea.style.height = "auto";
			textarea.style.height = `${Math.min(textarea.scrollHeight, 120)}px`;
		}
	}, [editContent, editingMessageId]);

	const handleSendMessage = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!messageContent.trim()) return;

		// Keep focus on textarea to prevent keyboard from closing
		const textarea = textareaRef.current;
		if (textarea) {
			// Prevent blur during submission
			textarea.focus();
		}

		const contentToSend = messageContent.trim();

		try {
			// Clear content immediately but keep focus
			setMessageContent("");
			// Reset textarea height
			if (textarea) {
				textarea.style.height = "auto";
				// Ensure focus is maintained
				textarea.focus();
			}

			// Send message (non-blocking for UI)
			createMessage({
				groupId: channelId,
				content: contentToSend,
				type: "text",
			}).catch((error) => {
				// Restore textarea height and focus on error
				console.error("Failed to send message:", error);
				if (textarea) {
					textarea.style.height = "auto";
					requestAnimationFrame(() => textarea.focus());
				}
			});

			// Immediately refocus to prevent any keyboard dismissal
			// Use multiple strategies to ensure keyboard stays open
			if (textarea) {
				// Immediate refocus
				textarea.focus();

				// Also use requestAnimationFrame as backup
				requestAnimationFrame(() => {
					textarea.focus();
					// One more after a tiny delay to catch any late blur events
					setTimeout(() => {
						textarea.focus();
					}, 10);
				});
			}
		} catch (error) {
			// Restore textarea height and focus on error
			console.error("Failed to send message:", error);
			setMessageContent(contentToSend);
			// Restore focus even on error
			if (textarea) {
				textarea.style.height = "auto";
				textarea.focus();
			}
		}
	};

	const handleStartEdit = (
		messageId: Id<"messages">,
		currentContent: string,
	) => {
		setEditingMessageId(messageId);
		setEditContent(currentContent);
	};

	const handleCancelEdit = () => {
		setEditingMessageId(null);
		setEditContent("");
		// Reset edit textarea height
		if (editTextareaRef.current) {
			editTextareaRef.current.style.height = "auto";
		}
	};

	const handleSaveEdit = async (messageId: Id<"messages">) => {
		if (!editContent.trim()) {
			handleCancelEdit();
			return;
		}

		try {
			await updateMessage({
				messageId,
				content: editContent.trim(),
			});
			setEditingMessageId(null);
			setEditContent("");
			// Reset edit textarea height
			if (editTextareaRef.current) {
				editTextareaRef.current.style.height = "auto";
			}
		} catch (error) {
			console.error("Failed to update message:", error);
		}
	};

	const handleConvertToTodo = async (messageId: Id<"messages">) => {
		try {
			await convertToTodo({ messageId });
		} catch (error) {
			console.error("Failed to convert message to todo:", error);
		}
	};

	const handleConvertToText = async (messageId: Id<"messages">) => {
		try {
			await convertToText({ messageId });
		} catch (error) {
			console.error("Failed to convert todo to text:", error);
		}
	};

	const handleToggleTodo = async (messageId: Id<"messages">) => {
		try {
			await toggleTodo({ messageId });
			// Convex reactivity will automatically update the UI
		} catch (error) {
			console.error("Failed to toggle todo:", error);
		}
	};

	const handleOpenDeleteModal = (messageId: Id<"messages">) => {
		setDeletingMessageId(messageId);
		setDeleteModalOpen(true);
	};

	const handleCloseDeleteModal = () => {
		if (isDeleting) return; // Prevent closing while deleting
		setDeleteModalOpen(false);
		setDeletingMessageId(null);
		setIsDeleting(false);
	};

	const handleDeleteMessage = async () => {
		if (!deletingMessageId) return;

		setIsDeleting(true);

		try {
			await deleteMessage({ messageId: deletingMessageId });
			handleCloseDeleteModal();
			// Convex reactivity will automatically update the UI
		} catch (error) {
			console.error("Failed to delete message:", error);
			setIsDeleting(false);
			handleCloseDeleteModal();
		}
	};

	const messageToDelete = deletingMessageId
		? displayMessages.find((m) => m._id === deletingMessageId)
		: null;

	// Calculate todo count
	const todoCount = useMemo(() => {
		if (!todos) return 0;
		return todos.length;
	}, [todos]);

	// Reset view mode when channel changes
	useEffect(() => {
		setViewMode("chat");
	}, [channelId]);

	if (group === null) {
		return (
			<div className="flex h-full items-center justify-center">
				<div className="text-center">
					<h2 className="mb-2 font-semibold text-xl">Channel not found</h2>
					<p className="text-muted-foreground">
						The channel you're looking for doesn't exist.
					</p>
				</div>
			</div>
		);
	}

	// Show todo list view if viewMode is 'todos'
	if (viewMode === "todos") {
		return (
			<TodoListView channelId={channelId} onClose={() => setViewMode("chat")} />
		);
	}

	return (
		<div className="flex h-full overflow-hidden">
			{/* Main Chat Area */}
			<div className="flex flex-1 flex-col overflow-hidden">
				{/* Channel Header */}
				<div
					ref={channelHeaderRef}
					className={cn(
						"shrink-0 border-border border-b bg-card/95 p-3 backdrop-blur-sm md:p-4",
						isMobile && "sticky top-0 z-10",
					)}
				>
					<div className="mx-auto max-w-4xl">
						<div className="flex items-start justify-between gap-4">
							{/* Mobile: Back button + Channel title */}
							{isMobile && onBack && (
								<>
									<Button
										variant="ghost"
										size="icon"
										onClick={() => {
											if (onBack) {
												onBack();
											}
											setOpenMobile(true);
										}}
										className="h-8 w-8 shrink-0 md:hidden"
									>
										<ArrowLeft
											className={cn(isMobile ? "h-5 w-5" : "h-4 w-4")}
										/>
									</Button>
									<button
										type="button"
										onClick={() => setIsSidebarOpen(!isSidebarOpen)}
										className="flex flex-1 cursor-pointer items-center gap-2 text-left transition-opacity hover:opacity-70"
									>
										<div className="min-w-0 flex-1">
											<h1 className="font-semibold text-card-foreground text-lg md:text-lg">
												{group === undefined
													? "Loading..."
													: group === null
														? "Channel not found"
														: group.name}
											</h1>
											{group?.description && (
												<p className="line-clamp-2 text-muted-foreground text-sm md:text-xs">
													{group.description}
												</p>
											)}
										</div>
										<MoreVertical
											className={cn(
												"shrink-0 text-muted-foreground",
												isMobile ? "h-6 w-6" : "h-5 w-5",
											)}
										/>
									</button>
								</>
							)}
							{/* Desktop: Channel title only */}
							{(!isMobile || !onBack) && (
								<button
									type="button"
									onClick={() => setIsSidebarOpen(!isSidebarOpen)}
									className="flex flex-1 cursor-pointer items-center gap-2 text-left transition-opacity hover:opacity-70"
								>
									<div className="min-w-0 flex-1">
										<h1 className="font-semibold text-base text-card-foreground md:text-lg">
											{group === undefined
												? "Loading..."
												: group === null
													? "Channel not found"
													: group.name}
										</h1>
										{group?.description && (
											<p className="line-clamp-2 text-muted-foreground text-xs">
												{group.description}
											</p>
										)}
									</div>
									<MoreVertical
										className={cn(
											"shrink-0 text-muted-foreground",
											isMobile ? "h-6 w-6" : "h-5 w-5",
										)}
									/>
								</button>
							)}
						</div>
					</div>
				</div>

				{/* Second Header - Todo List Navigation */}
				<div
					ref={todoHeaderRef}
					className={cn(
						"shrink-0 border-border border-b bg-card/95 px-3 py-2 backdrop-blur-sm md:px-4",
						isMobile && "sticky top-0 z-9",
					)}
				>
					<div className="mx-auto max-w-4xl">
						<button
							type="button"
							onClick={() => setViewMode("todos")}
							className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left transition-colors hover:bg-muted active:bg-muted"
						>
							<CheckSquare
								className={cn(
									"shrink-0 text-primary",
									isMobile ? "h-5 w-5" : "h-4 w-4",
								)}
							/>
							<span
								className={cn(
									"font-medium text-foreground text-sm",
									isMobile && "text-base",
								)}
							>
								{todoCount > 0
									? `${todoCount} todo${todoCount !== 1 ? "s" : ""}`
									: "Todos"}
							</span>
						</button>
					</div>
				</div>

				{/* Messages Window - Internal Scroll */}
				<div
					ref={messagesContainerRef}
					className="chat-scrollbar relative flex-1 overflow-y-auto overflow-x-hidden bg-muted"
				>
					{/* Background Pattern */}
					<div
						className="pointer-events-none absolute inset-0 opacity-5"
						style={{
							backgroundImage: `url("data:image/svg+xml,%3Csvg width='100' height='100' xmlns='http://www.w3.org/2000/svg'%3E%3Cdefs%3E%3Cpattern id='grid' width='100' height='100' patternUnits='userSpaceOnUse'%3E%3Cpath d='M 100 0 L 0 0 0 100' fill='none' stroke='%23000' stroke-width='1'/%3E%3C/pattern%3E%3C/defs%3E%3Crect width='100' height='100' fill='url(%23grid)' /%3E%3C/svg%3E")`,
						}}
					/>
					<div className="relative z-10 mx-auto max-w-4xl p-3 md:p-4">
						{status === "LoadingFirstPage" ? (
							<div className="flex min-h-full items-center justify-center py-8">
								<p
									className={cn(
										"text-muted-foreground",
										isMobile && "text-base",
									)}
								>
									Loading messages...
								</p>
							</div>
						) : displayMessages.length === 0 ? (
							<div className="flex min-h-full items-center justify-center py-8">
								<p
									className={cn(
										"text-muted-foreground",
										isMobile && "text-base",
									)}
								>
									No messages yet. Start the conversation!
								</p>
							</div>
						) : (
							<div className="space-y-2">
								{/* Loading indicator at top when loading more */}
								{status === "LoadingMore" && (
									<div className="sticky top-0 z-10 flex items-center justify-center bg-muted/80 py-2 backdrop-blur-sm">
										<p
											className={cn(
												"text-muted-foreground text-sm",
												isMobile && "text-base",
											)}
										>
											Loading older messages...
										</p>
									</div>
								)}
								<div ref={messagesStartRef} />
								{/* Indicator when reached the beginning of conversation */}
								{status === "Exhausted" && displayMessages.length > 0 && (
									<div className="flex items-center justify-center py-4">
										<div className="flex items-center gap-2 rounded-full bg-muted/50 px-4 py-2">
											<div className="h-1 w-1 rounded-full bg-muted-foreground/50" />
											<p
												className={cn(
													"font-medium text-muted-foreground text-xs",
													isMobile && "text-sm",
												)}
											>
												You've reached the beginning of the conversation
											</p>
											<div className="h-1 w-1 rounded-full bg-muted-foreground/50" />
										</div>
									</div>
								)}
								{displayMessages.map((message) => {
									const isOwnMessage = currentUserId === message.authorId;
									const isEditing = editingMessageId === message._id;

									// Use profile data from message
									const authorProfile = message.authorProfile;
									const displayName =
										authorProfile?.name ||
										authorProfile?.username ||
										"Unknown User";
									const userColor = getUserColor(
										authorProfile?._id || message.authorId,
									);

									// Get completed by user info from profile
									const completedByProfile = message.completedByProfile;
									const completedByDisplayName =
										completedByProfile?.name ||
										completedByProfile?.username ||
										null;

									// Menu items component to avoid duplication
									const menuItems = (
										<>
											<ContextMenuItem
												onSelect={() =>
													handleStartEdit(message._id, message.content)
												}
											>
												<Pencil
													className={cn(
														"mr-2",
														isMobile ? "h-5 w-5" : "h-4 w-4",
													)}
												/>
												Edit
											</ContextMenuItem>
											{message.type === "text" && (
												<ContextMenuItem
													onSelect={() => handleConvertToTodo(message._id)}
												>
													<CheckSquare
														className={cn(
															"mr-2",
															isMobile ? "h-5 w-5" : "h-4 w-4",
														)}
													/>
													Convert to Todo
												</ContextMenuItem>
											)}
											{message.type === "todo" && (
												<ContextMenuItem
													onSelect={() => handleConvertToText(message._id)}
												>
													<MessageSquare
														className={cn(
															"mr-2",
															isMobile ? "h-5 w-5" : "h-4 w-4",
														)}
													/>
													Convert to Message
												</ContextMenuItem>
											)}
											<ContextMenuItem
												onSelect={() => handleOpenDeleteModal(message._id)}
												variant="destructive"
											>
												<Trash2
													className={cn(
														"mr-2",
														isMobile ? "h-5 w-5" : "h-4 w-4",
													)}
												/>
												Delete
											</ContextMenuItem>
										</>
									);

									const messageBubble = (
										<div
											className={cn(
												"relative min-w-0 rounded-lg px-3 py-2 shadow-md md:px-4 md:py-2.5",
												isMobile
													? isOwnMessage
														? "max-w-[85%]"
														: "max-w-[90%]"
													: "max-w-[65%]",
												isOwnMessage
													? "bg-message-own text-message-own-foreground"
													: "bg-message-other text-message-other-foreground",
											)}
										>
											{!isOwnMessage && (
												<AuthorAvatar
													authorProfile={authorProfile}
													displayName={displayName}
													userColor={userColor}
												/>
											)}
											{isEditing ? (
												<div className="space-y-2">
													<Textarea
														ref={editTextareaRef}
														value={editContent}
														onChange={(e) => setEditContent(e.target.value)}
														className={cn(
															"max-h-[120px] min-h-[40px] resize-none text-sm",
															isMobile && "text-base",
															isOwnMessage
																? "border-white/20 bg-white/10 text-white placeholder:text-white/70"
																: "",
														)}
														rows={1}
														autoFocus
														onKeyDown={(e) => {
															if (e.key === "Enter" && !e.shiftKey) {
																e.preventDefault();
																if (editContent.trim()) {
																	handleSaveEdit(message._id);
																}
															}
														}}
													/>
													<div className="flex gap-2">
														<Button
															size="sm"
															variant={isOwnMessage ? "secondary" : "default"}
															onClick={() => handleSaveEdit(message._id)}
														>
															Save
														</Button>
														<Button
															variant="outline"
															size="sm"
															onClick={handleCancelEdit}
														>
															Cancel
														</Button>
													</div>
												</div>
											) : (
												<>
													<div className="flex items-start gap-2">
														{message.type === "todo" && (
															<button
																type="button"
																onClick={() => handleToggleTodo(message._id)}
																role="checkbox"
																aria-checked={!!message.doneAt}
																aria-label={
																	message.doneAt
																		? "Mark todo as pending"
																		: "Mark todo as completed"
																}
																className={cn(
																	"mt-0.5 flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded border-2 transition-colors hover:opacity-80",
																	message.doneAt
																		? isOwnMessage
																			? "border-white/50 bg-white/20"
																			: "border-muted-foreground/50 bg-muted"
																		: isOwnMessage
																			? "border-white/50 hover:bg-white/10"
																			: "border-muted-foreground/50 hover:bg-muted/50",
																)}
															>
																{message.doneAt && (
																	<CheckSquare
																		className={cn(
																			isMobile ? "h-4 w-4" : "h-3.5 w-3.5",
																			isOwnMessage
																				? "text-white"
																				: "text-foreground",
																		)}
																	/>
																)}
															</button>
														)}
														<div
															className={cn(
																"wrap-break-word min-w-0 flex-1 whitespace-pre-wrap text-sm",
																isMobile && "text-base",
																message.type === "todo" && message.doneAt
																	? "line-through opacity-70"
																	: "",
															)}
															style={{
																wordBreak: "break-word",
																overflowWrap: "anywhere",
															}}
														>
															{message.content}
														</div>
													</div>
													<div
														className={cn(
															"mt-1 flex flex-col gap-1 text-muted-foreground text-xs",
															isMobile && "text-sm",
														)}
													>
														<div className="flex items-center gap-1">
															{message.editedAt && (
																<span className="italic">(edited)</span>
															)}
															{message.type === "todo" && (
																<span>
																	{message.doneAt ? "Completed" : "Pending"}
																</span>
															)}
														</div>
														{/* Badge showing who completed the todo */}
														{message.type === "todo" &&
															message.doneAt &&
															message.completedBy &&
															completedByProfile && (
																<div className="flex items-center gap-1">
																	<span
																		className={cn(
																			"text-[10px]",
																			isMobile && "text-xs",
																		)}
																	>
																		Completed by:
																	</span>
																	<div
																		className={cn(
																			"flex items-center gap-1 rounded-full px-2 py-0.5 font-medium text-[10px]",
																			isMobile && "text-xs",
																		)}
																		style={{
																			backgroundColor:
																				getUserColor(completedByProfile._id) +
																				"20",
																			color: getUserColor(
																				completedByProfile._id,
																			),
																		}}
																	>
																		<CompletedByAvatar
																			completedByProfile={completedByProfile}
																			completedByDisplayName={
																				completedByDisplayName
																			}
																		/>
																		{completedByDisplayName}
																	</div>
																</div>
															)}
													</div>
												</>
											)}
										</div>
									);

									return (
										<div
											key={message._id}
											className={cn(
												"group flex w-full items-start gap-2",
												isOwnMessage ? "justify-end" : "justify-start",
											)}
										>
											{/* Desktop: Floating action button on hover */}
											{!isMobile && isOwnMessage && !isEditing && (
												<div className="flex shrink-0 items-center opacity-0 transition-opacity group-hover:opacity-100">
													<DropdownMenu>
														<DropdownMenuTrigger asChild>
															<Button
																variant="ghost"
																size="icon"
																className="h-8 w-8 rounded-full border bg-background/90 shadow-md backdrop-blur-sm hover:bg-accent"
															>
																<MoreVertical
																	className={cn(
																		isMobile ? "h-5 w-5" : "h-4 w-4",
																	)}
																/>
															</Button>
														</DropdownMenuTrigger>
														<DropdownMenuContent
															align="end"
															className="min-w-[180px]"
														>
															<DropdownMenuItem
																onClick={() =>
																	handleStartEdit(message._id, message.content)
																}
															>
																<Pencil
																	className={cn(
																		"mr-2",
																		isMobile ? "h-5 w-5" : "h-4 w-4",
																	)}
																/>
																Edit
															</DropdownMenuItem>
															{message.type === "text" && (
																<DropdownMenuItem
																	onClick={() =>
																		handleConvertToTodo(message._id)
																	}
																>
																	<CheckSquare
																		className={cn(
																			"mr-2",
																			isMobile ? "h-5 w-5" : "h-4 w-4",
																		)}
																	/>
																	Convert to Todo
																</DropdownMenuItem>
															)}
															{message.type === "todo" && (
																<DropdownMenuItem
																	onClick={() =>
																		handleConvertToText(message._id)
																	}
																>
																	<MessageSquare
																		className={cn(
																			"mr-2",
																			isMobile ? "h-5 w-5" : "h-4 w-4",
																		)}
																	/>
																	Convert to Message
																</DropdownMenuItem>
															)}
															<DropdownMenuItem
																onClick={() =>
																	handleOpenDeleteModal(message._id)
																}
																className="text-red-600 focus:text-red-600"
															>
																<Trash2
																	className={cn(
																		"mr-2",
																		isMobile ? "h-5 w-5" : "h-4 w-4",
																	)}
																/>
																Delete
															</DropdownMenuItem>
														</DropdownMenuContent>
													</DropdownMenu>
												</div>
											)}

											{/* Mobile: Context Menu on long-press (no visible dots) */}
											{isMobile && isOwnMessage && !isEditing ? (
												<ContextMenu>
													<ContextMenuTrigger asChild>
														{messageBubble}
													</ContextMenuTrigger>
													<ContextMenuContent className="min-w-[180px]">
														{menuItems}
													</ContextMenuContent>
												</ContextMenu>
											) : (
												// Desktop or non-own messages: regular bubble
												messageBubble
											)}
										</div>
									);
								})}
								<div ref={messagesEndRef} />
							</div>
						)}
					</div>
				</div>

				{/* Message Input */}
				<div
					ref={inputAreaRef}
					className="shrink-0 border-border border-t bg-card p-3 md:p-4"
				>
					<div className="mx-auto max-w-4xl">
						<form onSubmit={handleSendMessage} className="flex gap-2 md:gap-3">
							<div className="flex flex-1 items-end gap-2 rounded-xl border border-border bg-input px-3 py-2 shadow-sm transition-all focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/20 md:px-4 md:py-2.5">
								<EmojiPicker
									onEmojiSelect={(emoji) => {
										setMessageContent((prev) => prev + emoji);
									}}
								/>
								<Textarea
									ref={textareaRef}
									value={messageContent}
									onChange={(e) => setMessageContent(e.target.value)}
									onBlur={() => {
										// Prevent blur if we just sent a message
										// This helps keep keyboard open
										// Note: We can't prevent blur here, but we'll refocus immediately in handleSendMessage
									}}
									placeholder="Type a message..."
									className={cn(
										"max-h-[120px] min-h-[40px] resize-none border-0 bg-input text-foreground text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-0",
										isMobile && "text-base",
									)}
									rows={1}
									onKeyDown={(e) => {
										if (e.key === "Enter" && !e.shiftKey) {
											e.preventDefault();
											if (messageContent.trim()) {
												// Prevent default blur behavior
												e.currentTarget.focus();
												handleSendMessage(e);
											}
										}
									}}
								/>
							</div>
							<Button
								type="submit"
								disabled={!messageContent.trim()}
								onMouseDown={(e) => {
									// Prevent button from taking focus away from textarea
									// This keeps keyboard open when clicking send button
									e.preventDefault();
									// Trigger form submission manually
									const form = e.currentTarget.closest("form");
									if (form && messageContent.trim()) {
										const submitEvent = new Event("submit", {
											bubbles: true,
											cancelable: true,
										});
										form.dispatchEvent(submitEvent);
									}
								}}
								className="rounded-xl bg-primary px-4 font-semibold text-primary-foreground shadow-md transition-all hover:bg-accent hover:text-accent-foreground active:bg-accent disabled:cursor-not-allowed disabled:opacity-50 md:px-6"
							>
								{isMobile ? <span className="text-base">Send</span> : "Send"}
							</Button>
						</form>
					</div>
				</div>
			</div>

			{/* Right Sidebar */}
			{group && currentUserId && (
				<ChannelSidebar
					channelId={channelId}
					isOpen={isSidebarOpen}
					onClose={() => setIsSidebarOpen(false)}
					currentUserId={currentUserId}
					currentUserRole={currentMembership?.role ?? null}
				/>
			)}

			{/* Delete Confirmation Modal */}
			<DeleteMessageModal
				isOpen={deleteModalOpen}
				onClose={handleCloseDeleteModal}
				onConfirm={handleDeleteMessage}
				messageType={messageToDelete?.type === "todo" ? "todo" : "message"}
				isDeleting={isDeleting}
			/>
		</div>
	);
}
