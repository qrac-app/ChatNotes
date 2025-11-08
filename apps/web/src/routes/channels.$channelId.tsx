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
import {
	CheckSquare,
	Edit,
	MessageSquare,
	MoreVertical,
	Settings,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { EmojiPicker } from "@/components/emoji-picker";
import { Button } from "@/components/ui/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn, getDisplayName, getInitials, getUserColor } from "@/lib/utils";

export const Route = createFileRoute("/channels/$channelId")({
	component: ChannelComponent,
});

function ChannelComponent() {
	const { channelId } = Route.useParams();
	const currentUserId = useQuery(api.auth.getCurrentUserId);
	const currentUser = useQuery(api.auth.getCurrentUser);
	const group = useQuery(api.groups.getById, {
		groupId: channelId as Id<"groups">,
	});
	const [beforeTimestamp, setBeforeTimestamp] = useState<number | undefined>(
		undefined,
	);
	const [allLoadedMessages, setAllLoadedMessages] = useState<Array<any>>([]);
	const [isInitialLoad, setIsInitialLoad] = useState(true);

	// Query for initial messages or older messages
	const messagesData = useQuery(api.messages.listByGroup, {
		groupId: channelId as Id<"groups">,
		limit: 50,
		beforeTimestamp: beforeTimestamp,
	});

	const createMessage = useMutation(api.messages.create);
	const updateMessage = useMutation(api.messages.update);
	const convertToTodo = useMutation(api.messages.convertToTodo);
	const convertToText = useMutation(api.messages.convertToText);
	const toggleTodo = useMutation(api.messages.toggleTodo);
	const updateGroup = useMutation(api.groups.update);
	const [messageContent, setMessageContent] = useState("");
	const [editingMessageId, setEditingMessageId] =
		useState<Id<"messages"> | null>(null);
	const [editContent, setEditContent] = useState("");
	const [isEditingChannel, setIsEditingChannel] = useState(false);
	const [channelName, setChannelName] = useState("");
	const [channelDescription, setChannelDescription] = useState("");
	const [isLoadingMore, setIsLoadingMore] = useState(false);
	const [shouldScrollToBottom, setShouldScrollToBottom] = useState(true);
	const messagesEndRef = useRef<HTMLDivElement>(null);
	const messagesContainerRef = useRef<HTMLDivElement>(null);
	const messagesStartRef = useRef<HTMLDivElement>(null);
	const textareaRef = useRef<HTMLTextAreaElement>(null);
	const editTextareaRef = useRef<HTMLTextAreaElement>(null);
	const previousScrollHeightRef = useRef<number>(0);

	// Update loaded messages when data changes
	useEffect(() => {
		if (messagesData) {
			if (isInitialLoad) {
				// Initial load: replace all messages
				setAllLoadedMessages(messagesData.messages);
				setIsInitialLoad(false);
			} else if (beforeTimestamp !== undefined) {
				// Loading older messages: prepend to existing messages
				setAllLoadedMessages((prev) => [...messagesData.messages, ...prev]);
				setIsLoadingMore(false);
				// Reset beforeTimestamp after loading to allow new messages to come through
				setBeforeTimestamp(undefined);
			} else {
				// New or updated messages arrived: merge with existing, keeping order
				setAllLoadedMessages((prev) => {
					// Create a map of existing messages by ID for quick lookup
					const existingMap = new Map(prev.map((m) => [m._id, m]));

					// Update existing messages or add new ones
					messagesData.messages.forEach((message) => {
						existingMap.set(message._id, message);
					});

					// Convert back to array and sort by createdAt
					const merged = Array.from(existingMap.values());
					return merged.sort((a, b) => a.createdAt - b.createdAt);
				});
			}
		}
	}, [messagesData, isInitialLoad, beforeTimestamp]);

	// Reset when channel changes
	useEffect(() => {
		setAllLoadedMessages([]);
		setBeforeTimestamp(undefined);
		setIsInitialLoad(true);
		setShouldScrollToBottom(true);
		setIsEditingChannel(false);
	}, [channelId]);

	// Sync channel name and description when group changes
	useEffect(() => {
		if (group) {
			setChannelName(group.name);
			setChannelDescription(group.description ?? "");
		}
	}, [group]);

	// For now, we'll use the current user info and generate display names from IDs
	// In the future, we can optimize this with a batch query
	const usersMap = useMemo(() => {
		const map = new Map();
		if (currentUser && currentUserId) {
			map.set(currentUserId, {
				id: currentUserId,
				name: currentUser.name ?? null,
				email: currentUser.email ?? null,
				image: currentUser.image ?? null,
			});
		}
		return map;
	}, [currentUser, currentUserId]);

	// Auto-scroll to bottom on initial load or when new messages arrive (but not when loading older ones)
	useEffect(() => {
		if (shouldScrollToBottom && allLoadedMessages.length > 0) {
			// Small delay to ensure DOM is updated
			setTimeout(() => {
				messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
			}, 100);
		}
	}, [allLoadedMessages.length, shouldScrollToBottom]);

	// Preserve scroll position when loading older messages
	useEffect(() => {
		if (!isInitialLoad && !isLoadingMore && messagesContainerRef.current) {
			const container = messagesContainerRef.current;
			const previousScrollHeight = previousScrollHeightRef.current;
			const currentScrollHeight = container.scrollHeight;
			const scrollDifference = currentScrollHeight - previousScrollHeight;

			// Maintain scroll position by adjusting scrollTop
			if (scrollDifference > 0 && previousScrollHeight > 0) {
				container.scrollTop = container.scrollTop + scrollDifference;
			}
		}
	}, [allLoadedMessages.length, isInitialLoad, isLoadingMore]);

	// Load more messages when scrolling to top
	const loadMoreMessages = () => {
		if (
			isLoadingMore ||
			!messagesData?.hasMore ||
			allLoadedMessages.length === 0
		)
			return;

		const oldestMessage = allLoadedMessages[0];
		if (!oldestMessage) return;

		setIsLoadingMore(true);
		setShouldScrollToBottom(false);

		// Store current scroll height before loading
		if (messagesContainerRef.current) {
			previousScrollHeightRef.current =
				messagesContainerRef.current.scrollHeight;
		}

		// Set beforeTimestamp to trigger query for older messages
		setBeforeTimestamp(oldestMessage.createdAt);
	};

	// Scroll detection for infinite scroll
	useEffect(() => {
		const container = messagesContainerRef.current;
		if (!container) return;

		const handleScroll = () => {
			// Check if scrolled near the top (within 200px)
			if (
				container.scrollTop < 200 &&
				messagesData?.hasMore &&
				!isLoadingMore
			) {
				loadMoreMessages();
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
		return () => container.removeEventListener("scroll", handleScroll);
	}, [messagesData?.hasMore, isLoadingMore, allLoadedMessages]);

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

		try {
			await createMessage({
				groupId: channelId as Id<"groups">,
				content: messageContent.trim(),
				type: "text",
			});
			setMessageContent("");
			// Reset textarea height
			if (textareaRef.current) {
				textareaRef.current.style.height = "auto";
			}
		} catch (error) {
			console.error("Failed to send message:", error);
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
		// Optimistic update: immediately update the UI
		setAllLoadedMessages((prev) => {
			return prev.map((message) => {
				if (message._id === messageId && message.type === "todo") {
					const isCompleted = message.doneAt !== undefined;
					return {
						...message,
						doneAt: isCompleted ? undefined : Date.now(),
						completedBy: isCompleted ? undefined : (currentUserId ?? undefined),
						updatedAt: Date.now(),
					};
				}
				return message;
			});
		});

		try {
			await toggleTodo({ messageId });
			// The query will automatically update with the server response
		} catch (error) {
			console.error("Failed to toggle todo:", error);
			// Revert optimistic update on error by refetching
			// The query will automatically revert to the correct state
		}
	};

	const handleStartEditChannel = () => {
		if (group) {
			setChannelName(group.name);
			setChannelDescription(group.description ?? "");
			setIsEditingChannel(true);
		}
	};

	const handleCancelEditChannel = () => {
		if (group) {
			setChannelName(group.name);
			setChannelDescription(group.description ?? "");
		}
		setIsEditingChannel(false);
	};

	const handleSaveChannel = async () => {
		if (!group || !channelName.trim()) {
			handleCancelEditChannel();
			return;
		}

		try {
			await updateGroup({
				groupId: channelId as Id<"groups">,
				name: channelName.trim(),
				description: channelDescription.trim() || undefined,
			});
			setIsEditingChannel(false);
		} catch (error) {
			console.error("Failed to update channel:", error);
		}
	};

	const isChannelOwner = group?.ownerId === currentUserId;

	return (
		<>
			<Authenticated>
				{group === null ? (
					<div className="flex h-full items-center justify-center">
						<div className="text-center">
							<h2 className="mb-2 font-semibold text-xl">Channel not found</h2>
							<p className="text-muted-foreground">
								The channel you're looking for doesn't exist.
							</p>
						</div>
					</div>
				) : (
					<div className="flex h-full flex-col overflow-hidden">
						{/* Channel Header */}
						<div className="shrink-0 border-border border-b bg-card p-4">
							<div className="mx-auto max-w-4xl">
								<div className="flex items-start justify-between gap-4">
									<div className="flex-1">
										{isEditingChannel ? (
											<div className="space-y-3">
												<Input
													value={channelName}
													onChange={(e) => setChannelName(e.target.value)}
													placeholder="Channel name"
													className="h-auto rounded-md border border-border bg-input p-2 font-bold text-card-foreground text-xl shadow-sm placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-0"
													autoFocus
													onKeyDown={(e) => {
														if (e.key === "Enter") {
															handleSaveChannel();
														} else if (e.key === "Escape") {
															handleCancelEditChannel();
														}
													}}
												/>
												<Textarea
													value={channelDescription}
													onChange={(e) =>
														setChannelDescription(e.target.value)
													}
													placeholder="Channel description (optional)"
													className="min-h-[60px] resize-none rounded-md border border-border bg-input p-2 text-card-foreground text-sm shadow-sm placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-0"
													onKeyDown={(e) => {
														if (e.key === "Escape") {
															handleCancelEditChannel();
														}
													}}
												/>
												<div className="flex gap-2">
													<Button
														size="sm"
														onClick={handleSaveChannel}
														disabled={!channelName.trim()}
														className="bg-primary font-semibold text-primary-foreground shadow-sm hover:bg-primary/90"
													>
														Save
													</Button>
													<Button
														variant="outline"
														size="sm"
														onClick={handleCancelEditChannel}
														className="border-border bg-transparent text-foreground hover:bg-secondary"
													>
														Cancel
													</Button>
												</div>
											</div>
										) : (
											<>
												<h1 className="font-semibold text-card-foreground text-lg">
													{group === undefined
														? "Loading..."
														: group === null
															? "Channel not found"
															: group.name}
												</h1>
												{group?.description && (
													<p className="text-muted-foreground text-xs">
														{group.description}
													</p>
												)}
											</>
										)}
									</div>
									{!isEditingChannel && group && isChannelOwner && (
										<DropdownMenu>
											<DropdownMenuTrigger asChild>
												<Button
													variant="ghost"
													size="icon"
													className="h-8 w-8 shrink-0 text-card-foreground hover:bg-secondary"
												>
													<Settings className="h-4 w-4" />
												</Button>
											</DropdownMenuTrigger>
											<DropdownMenuContent align="end">
												<DropdownMenuItem onClick={handleStartEditChannel}>
													<Edit className="mr-2 h-4 w-4" />
													Edit Channel
												</DropdownMenuItem>
											</DropdownMenuContent>
										</DropdownMenu>
									)}
								</div>
							</div>
						</div>

						{/* Messages Window - Internal Scroll */}
						<div
							ref={messagesContainerRef}
							className="relative flex-1 overflow-y-auto bg-muted"
						>
							{/* Background Pattern */}
							<div
								className="pointer-events-none absolute inset-0 opacity-5"
								style={{
									backgroundImage: `url("data:image/svg+xml,%3Csvg width='100' height='100' xmlns='http://www.w3.org/2000/svg'%3E%3Cdefs%3E%3Cpattern id='grid' width='100' height='100' patternUnits='userSpaceOnUse'%3E%3Cpath d='M 100 0 L 0 0 0 100' fill='none' stroke='%23000' stroke-width='1'/%3E%3C/pattern%3E%3C/defs%3E%3Crect width='100' height='100' fill='url(%23grid)' /%3E%3C/svg%3E")`,
								}}
							/>
							<div className="relative z-10 mx-auto max-w-4xl p-4">
								{messagesData === undefined ? (
									<div className="flex min-h-full items-center justify-center py-8">
										<p className="text-muted-foreground">Loading messages...</p>
									</div>
								) : messagesData === null ? (
									<div className="flex min-h-full items-center justify-center py-8">
										<p className="text-muted-foreground">
											Unable to load messages. Please try again.
										</p>
									</div>
								) : allLoadedMessages.length === 0 ? (
									<div className="flex min-h-full items-center justify-center py-8">
										<p className="text-muted-foreground">
											No messages yet. Start the conversation!
										</p>
									</div>
								) : (
									<div className="space-y-2">
										{/* Loading indicator at top when loading more */}
										{isLoadingMore && (
											<div className="flex items-center justify-center py-2">
												<p className="text-muted-foreground text-sm">
													Loading older messages...
												</p>
											</div>
										)}
										<div ref={messagesStartRef} />
										{allLoadedMessages.map((message) => {
											const isOwnMessage = currentUserId === message.authorId;
											const isEditing = editingMessageId === message._id;
											const user = usersMap.get(message.authorId);
											const displayName = getDisplayName(
												user?.name,
												user?.email,
												message.authorId,
											);
											const userColor = getUserColor(message.authorId);

											// Get completed by user info
											const completedByUser = message.completedBy
												? usersMap.get(message.completedBy)
												: null;
											const completedByDisplayName = message.completedBy
												? getDisplayName(
														completedByUser?.name,
														completedByUser?.email,
														message.completedBy,
													)
												: null;

											return (
												<div
													key={message._id}
													className={cn(
														"group flex w-full items-start",
														isOwnMessage ? "justify-end" : "justify-start",
													)}
												>
													{/* Floating action button for own messages */}
													{isOwnMessage && !isEditing && (
														<div className="mr-2 flex shrink-0 items-center opacity-0 transition-opacity group-hover:opacity-100">
															<DropdownMenu>
																<DropdownMenuTrigger asChild>
																	<Button
																		variant="ghost"
																		size="icon"
																		className="h-8 w-8 rounded-full border bg-background/90 shadow-md backdrop-blur-sm hover:bg-accent"
																	>
																		<MoreVertical className="h-4 w-4" />
																	</Button>
																</DropdownMenuTrigger>
																<DropdownMenuContent align="end">
																	<DropdownMenuItem
																		onClick={() =>
																			handleStartEdit(
																				message._id,
																				message.content,
																			)
																		}
																	>
																		Edit
																	</DropdownMenuItem>
																	{message.type === "text" && (
																		<DropdownMenuItem
																			onClick={() =>
																				handleConvertToTodo(message._id)
																			}
																		>
																			<CheckSquare className="mr-2 h-4 w-4" />
																			Convert to Todo
																		</DropdownMenuItem>
																	)}
																	{message.type === "todo" && (
																		<DropdownMenuItem
																			onClick={() =>
																				handleConvertToText(message._id)
																			}
																		>
																			<MessageSquare className="mr-2 h-4 w-4" />
																			Convert to Message
																		</DropdownMenuItem>
																	)}
																</DropdownMenuContent>
															</DropdownMenu>
														</div>
													)}
													<div
														className={cn(
															"relative max-w-[65%] rounded-lg px-4 py-2.5 shadow-md",
															isOwnMessage
																? "[background-color:var(--message-own)] [color:var(--message-own-foreground)]"
																: "[background-color:var(--message-other)] [color:var(--message-other-foreground)]",
														)}
													>
														{!isOwnMessage && (
															<div
																className="mb-1 flex items-center gap-2"
																style={{ color: userColor }}
															>
																<div
																	className="flex h-6 w-6 items-center justify-center rounded-full font-semibold text-white text-xs"
																	style={{ backgroundColor: userColor }}
																>
																	{getInitials(user?.name, user?.email)}
																</div>
																<span className="font-medium text-xs">
																	{displayName}
																</span>
															</div>
														)}
														{isEditing ? (
															<div className="space-y-2">
																<Textarea
																	ref={editTextareaRef}
																	value={editContent}
																	onChange={(e) =>
																		setEditContent(e.target.value)
																	}
																	className={cn(
																		"max-h-[120px] min-h-[40px] resize-none text-sm",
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
																		variant={
																			isOwnMessage ? "secondary" : "default"
																		}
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
																			onClick={() =>
																				handleToggleTodo(message._id)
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
																						"h-3.5 w-3.5",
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
																			"flex-1 whitespace-pre-wrap break-words text-sm",
																			message.type === "todo" && message.doneAt
																				? "line-through opacity-70"
																				: "",
																		)}
																	>
																		{message.content}
																	</div>
																</div>
																<div
																	className={cn(
																		"mt-1 flex flex-col gap-1 text-muted-foreground text-xs",
																	)}
																>
																	<div className="flex items-center gap-1">
																		{message.editedAt && (
																			<span className="italic">(edited)</span>
																		)}
																		{message.type === "todo" && (
																			<span>
																				{message.doneAt
																					? "Completed"
																					: "Pending"}
																			</span>
																		)}
																	</div>
																	{/* Badge showing who completed the todo */}
																	{message.type === "todo" &&
																		message.doneAt &&
																		message.completedBy && (
																			<div className="flex items-center gap-1">
																				<span className="text-[10px]">
																					Completed by:
																				</span>
																				<div
																					className="flex items-center gap-1 rounded-full px-2 py-0.5 font-medium text-[10px]"
																					style={{
																						backgroundColor:
																							getUserColor(
																								message.completedBy,
																							) + "20",
																						color: getUserColor(
																							message.completedBy,
																						),
																					}}
																				>
																					<div
																						className="flex h-3 w-3 items-center justify-center rounded-full font-semibold text-[8px] text-white"
																						style={{
																							backgroundColor: getUserColor(
																								message.completedBy,
																							),
																						}}
																					>
																						{getInitials(
																							completedByUser?.name,
																							completedByUser?.email,
																						)}
																					</div>
																					{completedByDisplayName}
																				</div>
																			</div>
																		)}
																</div>
															</>
														)}
													</div>
												</div>
											);
										})}
										<div ref={messagesEndRef} />
									</div>
								)}
							</div>
						</div>

						{/* Message Input */}
						<div className="shrink-0 border-border border-t bg-card p-4">
							<div className="mx-auto max-w-4xl">
								<form onSubmit={handleSendMessage} className="flex gap-3">
									<div className="flex flex-1 items-end gap-2 rounded-xl border border-border bg-input px-4 py-2.5 shadow-sm transition-all focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/20">
										<EmojiPicker
											onEmojiSelect={(emoji) => {
												setMessageContent((prev) => prev + emoji);
											}}
										/>
										<Textarea
											ref={textareaRef}
											value={messageContent}
											onChange={(e) => setMessageContent(e.target.value)}
											placeholder="Type a message..."
											className="max-h-[120px] min-h-[40px] resize-none border-0 bg-input text-foreground text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-0"
											rows={1}
											onKeyDown={(e) => {
												if (e.key === "Enter" && !e.shiftKey) {
													e.preventDefault();
													if (messageContent.trim()) {
														handleSendMessage(e);
													}
												}
											}}
										/>
									</div>
									<Button
										type="submit"
										disabled={!messageContent.trim()}
										className="rounded-xl bg-primary px-6 font-semibold text-primary-foreground shadow-md transition-all hover:bg-accent hover:text-accent-foreground disabled:cursor-not-allowed disabled:opacity-50"
									>
										Send
									</Button>
								</form>
							</div>
						</div>
					</div>
				)}
			</Authenticated>
			<Unauthenticated>
				<div className="flex h-full items-center justify-center p-4">
					<div className="text-center">
						<h2 className="mb-2 font-semibold text-xl">
							Authentication Required
						</h2>
						<p className="mb-4 text-muted-foreground">
							Please sign in or create an account to view this channel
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
