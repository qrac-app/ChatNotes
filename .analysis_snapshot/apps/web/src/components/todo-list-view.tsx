import { api } from "@tanstack-convex-hackaton/backend/convex/_generated/api";
import type { Id } from "@tanstack-convex-hackaton/backend/convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import {
	CheckSquare,
	ChevronDown,
	ChevronUp,
	MessageSquare,
	MoreVertical,
	Pencil,
	Trash2,
	X,
} from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { DeleteMessageModal } from "@/components/delete-message-modal";
import { Button } from "@/components/ui/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Textarea } from "@/components/ui/textarea";
import { getInitials, getUserColor } from "@/lib/utils";

/**
 * Hook to get image URL from storage ID or fallback to imageUrl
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
 * Component for author avatar badge
 */
function AuthorAvatarBadge({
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
	const authorImageUrl = useProfileImageUrl(authorProfile);

	return (
		<div
			className="flex items-center gap-1 rounded-full px-2 py-0.5 font-medium text-xs"
			style={{
				backgroundColor: userColor + "20",
				color: userColor,
			}}
		>
			{authorImageUrl ? (
				<img
					src={authorImageUrl}
					alt={displayName}
					className="h-3 w-3 rounded-full object-cover"
				/>
			) : (
				<div
					className="flex h-3 w-3 items-center justify-center rounded-full font-semibold text-[8px] text-white"
					style={{ backgroundColor: userColor }}
				>
					{getInitials(authorProfile?.name || null)}
				</div>
			)}
			<span>CREATED BY {displayName.toUpperCase()}</span>
		</div>
	);
}

/**
 * Component for completed by avatar badge
 */
function CompletedByAvatarBadge({
	completedByProfile,
	completedByDisplayName,
	completedByColor,
}: {
	completedByProfile: {
		_id: string;
		name?: string | null;
		username?: string | null;
		imageStorageId?: Id<"_storage">;
		imageUrl?: string | null;
	} | null;
	completedByDisplayName: string | null;
	completedByColor: string;
}) {
	const completedByImageUrl = useProfileImageUrl(completedByProfile);

	return (
		<div
			className="flex items-center gap-1 rounded-full px-2 py-0.5 font-medium text-xs"
			style={{
				backgroundColor: completedByColor + "20",
				color: completedByColor,
			}}
		>
			{completedByImageUrl ? (
				<img
					src={completedByImageUrl}
					alt={completedByDisplayName || ""}
					className="h-3 w-3 rounded-full object-cover"
				/>
			) : (
				<div
					className="flex h-3 w-3 items-center justify-center rounded-full font-semibold text-[8px] text-white"
					style={{
						backgroundColor: completedByColor,
					}}
				>
					{getInitials(completedByProfile?.name || null)}
				</div>
			)}
			<span>MARKED BY {completedByDisplayName?.toUpperCase()}</span>
		</div>
	);
}

interface TodoListViewProps {
	channelId: Id<"groups">;
	onClose: () => void;
}

export function TodoListView({ channelId, onClose }: TodoListViewProps) {
	const group = useQuery(api.groups.getById, {
		groupId: channelId,
	});
	const todos = useQuery(api.messages.listTodosByGroup, {
		groupId: channelId,
	});
	const toggleTodo = useMutation(api.messages.toggleTodo);
	const updateMessage = useMutation(api.messages.update);
	const deleteMessage = useMutation(api.messages.deleteMessage);
	const convertToText = useMutation(api.messages.convertToText);
	const currentUserId = useQuery(api.auth.getCurrentUserId);

	const [isCompletedCollapsed, setIsCompletedCollapsed] = useState(false);
	const [togglingTodoId, setTogglingTodoId] = useState<Id<"messages"> | null>(
		null,
	);
	const [editingTodoId, setEditingTodoId] = useState<Id<"messages"> | null>(
		null,
	);
	const [editContent, setEditContent] = useState("");
	const [deleteModalOpen, setDeleteModalOpen] = useState(false);
	const [deletingTodoId, setDeletingTodoId] = useState<Id<"messages"> | null>(
		null,
	);
	const [isDeleting, setIsDeleting] = useState(false);
	const editTextareaRef = useRef<HTMLTextAreaElement>(null);

	// Separate todos into active and completed
	const { activeTodos, completedTodos } = useMemo(() => {
		if (!todos) return { activeTodos: [], completedTodos: [] };

		const active: typeof todos = [];
		const completed: typeof todos = [];

		for (const todo of todos) {
			if (todo.doneAt === undefined) {
				active.push(todo);
			} else {
				completed.push(todo);
			}
		}

		// Sort by createdAt (oldest first)
		active.sort((a, b) => a.createdAt - b.createdAt);
		completed.sort((a, b) => a.createdAt - b.createdAt);

		return { activeTodos: active, completedTodos: completed };
	}, [todos]);

	// Profile data is now included in todos from the backend

	const handleToggleTodo = async (todoId: Id<"messages">) => {
		// Set toggling state to show transition
		setTogglingTodoId(todoId);

		// Small delay to show the transition effect before updating
		setTimeout(async () => {
			try {
				await toggleTodo({ messageId: todoId });
			} catch (error) {
				console.error("Failed to toggle todo:", error);
			} finally {
				// Clear toggling state after a brief delay to allow transition to complete
				setTimeout(() => {
					setTogglingTodoId(null);
				}, 300);
			}
		}, 150);
	};

	const handleStartEdit = (todoId: Id<"messages">, currentContent: string) => {
		setEditingTodoId(todoId);
		setEditContent(currentContent);
	};

	const handleCancelEdit = () => {
		setEditingTodoId(null);
		setEditContent("");
	};

	const handleSaveEdit = async (todoId: Id<"messages">) => {
		if (!editContent.trim()) {
			handleCancelEdit();
			return;
		}

		try {
			await updateMessage({
				messageId: todoId,
				content: editContent.trim(),
			});
			handleCancelEdit();
		} catch (error) {
			console.error("Failed to update todo:", error);
		}
	};

	const handleConvertToText = async (todoId: Id<"messages">) => {
		try {
			await convertToText({ messageId: todoId });
		} catch (error) {
			console.error("Failed to convert todo to message:", error);
		}
	};

	const handleOpenDeleteModal = (todoId: Id<"messages">) => {
		setDeletingTodoId(todoId);
		setDeleteModalOpen(true);
	};

	const handleCloseDeleteModal = () => {
		if (isDeleting) return; // Prevent closing while deleting
		setDeleteModalOpen(false);
		setDeletingTodoId(null);
		setIsDeleting(false);
	};

	const handleConfirmDelete = async () => {
		if (!deletingTodoId) return;

		setIsDeleting(true);
		try {
			await deleteMessage({ messageId: deletingTodoId });
			handleCloseDeleteModal();
		} catch (error) {
			console.error("Failed to delete todo:", error);
		} finally {
			setIsDeleting(false);
		}
	};

	if (todos === undefined) {
		return (
			<div className="flex h-full items-center justify-center">
				<p className="text-muted-foreground">Loading todos...</p>
			</div>
		);
	}

	return (
		<div className="flex h-full flex-col overflow-hidden">
			{/* Header */}
			<div className="shrink-0 border-b bg-background p-4">
				<div className="mx-auto max-w-4xl">
					<div className="flex items-center justify-between">
						<h2 className="font-bold text-xl">
							Todos{group?.name ? ` - ${group.name}` : ""}
						</h2>
						<Button variant="ghost" size="icon" onClick={onClose}>
							<X className="h-4 w-4" />
						</Button>
					</div>
				</div>
			</div>

			{/* Content */}
			<div className="flex-1 overflow-y-auto bg-background p-4">
				<div className="mx-auto max-w-4xl space-y-6">
					{/* Active Todos Section */}
					<div>
						<h3 className="mb-3 font-semibold text-lg">Active</h3>
						{activeTodos.length === 0 ? (
							<p className="text-muted-foreground text-sm">No active todos</p>
						) : (
							<div className="space-y-2">
								{activeTodos.map((todo) => {
									// Use profile data from todo
									const authorProfile = todo.authorProfile;
									const displayName =
										authorProfile?.name ||
										authorProfile?.username ||
										"Unknown User";
									const userColor = getUserColor(
										authorProfile?._id || todo.authorId,
									);
									const isToggling = togglingTodoId === todo._id;
									const isEditing = editingTodoId === todo._id;
									const isOwnTodo = currentUserId === todo.authorId;

									return (
										<div
											key={todo._id}
											className={`group flex items-start gap-3 rounded-lg border bg-background p-3 transition-all duration-300 ${
												isToggling
													? "scale-95 opacity-50"
													: "scale-100 opacity-100"
											}`}
										>
											<button
												type="button"
												onClick={() => handleToggleTodo(todo._id)}
												disabled={isToggling || isEditing}
												className={`mt-0.5 flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded border-2 border-muted-foreground/50 transition-all duration-200 hover:bg-muted/50 ${
													isToggling
														? "scale-110 border-primary/50 bg-primary/20"
														: ""
												}`}
											>
												{isToggling && (
													<CheckSquare className="fade-in h-3.5 w-3.5 animate-in text-primary duration-200" />
												)}
											</button>
											<div className="flex-1">
												{isEditing ? (
													<div className="space-y-2">
														<Textarea
															ref={editTextareaRef}
															value={editContent}
															onChange={(e) => setEditContent(e.target.value)}
															className="min-h-[60px] resize-none text-sm"
															rows={2}
															autoFocus
															onKeyDown={(e) => {
																if (e.key === "Enter" && !e.shiftKey) {
																	e.preventDefault();
																	if (editContent.trim()) {
																		handleSaveEdit(todo._id);
																	}
																}
																if (e.key === "Escape") {
																	handleCancelEdit();
																}
															}}
														/>
														<div className="flex gap-2">
															<Button
																size="sm"
																onClick={() => handleSaveEdit(todo._id)}
																disabled={!editContent.trim()}
															>
																Save
															</Button>
															<Button
																size="sm"
																variant="outline"
																onClick={handleCancelEdit}
															>
																Cancel
															</Button>
														</div>
													</div>
												) : (
													<>
														<div
															className={`mb-1 text-sm transition-all duration-300 ${
																isToggling ? "line-through opacity-60" : ""
															}`}
														>
															{todo.content}
														</div>
														<div className="flex items-center gap-2">
															<AuthorAvatarBadge
																authorProfile={authorProfile}
																displayName={displayName}
																userColor={userColor}
															/>
														</div>
													</>
												)}
											</div>
											{isOwnTodo && !isEditing && (
												<div className="flex shrink-0 items-center">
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
																	handleStartEdit(todo._id, todo.content)
																}
															>
																<Pencil className="mr-2 h-4 w-4" />
																Edit
															</DropdownMenuItem>
															<DropdownMenuItem
																onClick={() => handleConvertToText(todo._id)}
															>
																<MessageSquare className="mr-2 h-4 w-4" />
																Convert to Message
															</DropdownMenuItem>
															<DropdownMenuItem
																onClick={() => handleOpenDeleteModal(todo._id)}
																className="text-red-600 focus:text-red-600"
															>
																<Trash2 className="mr-2 h-4 w-4" />
																Delete
															</DropdownMenuItem>
														</DropdownMenuContent>
													</DropdownMenu>
												</div>
											)}
										</div>
									);
								})}
							</div>
						)}
					</div>

					{/* Completed Todos Section */}
					{completedTodos.length > 0 && (
						<div>
							<button
								type="button"
								onClick={() => setIsCompletedCollapsed(!isCompletedCollapsed)}
								className="mb-3 flex w-full items-center gap-2 font-semibold text-lg"
							>
								{isCompletedCollapsed ? (
									<ChevronDown className="h-4 w-4" />
								) : (
									<ChevronUp className="h-4 w-4" />
								)}
								<span>
									{completedTodos.length} item
									{completedTodos.length !== 1 ? "s" : ""} completed
								</span>
							</button>
							{!isCompletedCollapsed && (
								<div className="space-y-2">
									{completedTodos.map((todo) => {
										// Use profile data from todo
										const completedByProfile = todo.completedByProfile;
										const completedByDisplayName =
											completedByProfile?.name ||
											completedByProfile?.username ||
											null;
										const completedByColor = completedByProfile
											? getUserColor(completedByProfile._id)
											: null;
										const isToggling = togglingTodoId === todo._id;
										const isEditing = editingTodoId === todo._id;
										const isOwnTodo = currentUserId === todo.authorId;

										return (
											<div
												key={todo._id}
												className={`group flex items-start gap-3 rounded-lg border bg-muted/30 p-3 transition-all duration-300 ${
													isToggling
														? "scale-105 opacity-100"
														: "scale-100 opacity-70"
												}`}
											>
												<button
													type="button"
													onClick={() => handleToggleTodo(todo._id)}
													disabled={isToggling || isEditing}
													className={`mt-0.5 flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded border-2 border-muted-foreground/50 bg-muted transition-all duration-200 hover:opacity-80 ${
														isToggling
															? "scale-90 border-primary/50 bg-primary/20"
															: ""
													}`}
												>
													<CheckSquare
														className={`h-3.5 w-3.5 text-foreground transition-all duration-200 ${
															isToggling ? "opacity-50" : ""
														}`}
													/>
												</button>
												<div className="flex-1">
													{isEditing ? (
														<div className="space-y-2">
															<Textarea
																ref={editTextareaRef}
																value={editContent}
																onChange={(e) => setEditContent(e.target.value)}
																className="min-h-[60px] resize-none text-sm"
																rows={2}
																autoFocus
																onKeyDown={(e) => {
																	if (e.key === "Enter" && !e.shiftKey) {
																		e.preventDefault();
																		if (editContent.trim()) {
																			handleSaveEdit(todo._id);
																		}
																	}
																	if (e.key === "Escape") {
																		handleCancelEdit();
																	}
																}}
															/>
															<div className="flex gap-2">
																<Button
																	size="sm"
																	onClick={() => handleSaveEdit(todo._id)}
																	disabled={!editContent.trim()}
																>
																	Save
																</Button>
																<Button
																	size="sm"
																	variant="outline"
																	onClick={handleCancelEdit}
																>
																	Cancel
																</Button>
															</div>
														</div>
													) : (
														<>
															<div
																className={`mb-1 text-sm line-through transition-all duration-300 ${
																	isToggling ? "opacity-100" : ""
																}`}
															>
																{todo.content}
															</div>
															<div className="flex items-center gap-2">
																{todo.completedBy &&
																	completedByProfile &&
																	completedByColor && (
																		<CompletedByAvatarBadge
																			completedByProfile={completedByProfile}
																			completedByDisplayName={
																				completedByDisplayName
																			}
																			completedByColor={completedByColor}
																		/>
																	)}
															</div>
														</>
													)}
												</div>
												{isOwnTodo && !isEditing && (
													<div className="flex shrink-0 items-center">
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
																		handleStartEdit(todo._id, todo.content)
																	}
																>
																	<Pencil className="mr-2 h-4 w-4" />
																	Edit
																</DropdownMenuItem>
																<DropdownMenuItem
																	onClick={() => handleConvertToText(todo._id)}
																>
																	<MessageSquare className="mr-2 h-4 w-4" />
																	Convert to Message
																</DropdownMenuItem>
																<DropdownMenuItem
																	onClick={() =>
																		handleOpenDeleteModal(todo._id)
																	}
																	className="text-red-600 focus:text-red-600"
																>
																	<Trash2 className="mr-2 h-4 w-4" />
																	Delete
																</DropdownMenuItem>
															</DropdownMenuContent>
														</DropdownMenu>
													</div>
												)}
											</div>
										);
									})}
								</div>
							)}
						</div>
					)}

					{activeTodos.length === 0 && completedTodos.length === 0 && (
						<div className="flex h-full items-center justify-center py-8">
							<p className="text-muted-foreground">
								No todos yet. Convert a message to a todo to get started!
							</p>
						</div>
					)}
				</div>
			</div>

			{/* Delete Modal */}
			<DeleteMessageModal
				isOpen={deleteModalOpen}
				onClose={handleCloseDeleteModal}
				onConfirm={handleConfirmDelete}
				messageType="todo"
				isDeleting={isDeleting}
			/>
		</div>
	);
}
