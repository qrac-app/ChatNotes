import { api } from "@tanstack-convex-hackaton/backend/convex/_generated/api";
import type { Id } from "@tanstack-convex-hackaton/backend/convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import { CheckSquare, ChevronDown, ChevronUp, X } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { cn, getDisplayName, getInitials, getUserColor } from "@/lib/utils";

interface TodoListViewProps {
	channelId: Id<"groups">;
	onClose: () => void;
}

export function TodoListView({ channelId, onClose }: TodoListViewProps) {
	const currentUserId = useQuery(api.auth.getCurrentUserId);
	const currentUser = useQuery(api.auth.getCurrentUser);
	const group = useQuery(api.groups.getById, {
		groupId: channelId,
	});
	const todos = useQuery(api.messages.listTodosByGroup, {
		groupId: channelId,
	});
	const toggleTodo = useMutation(api.messages.toggleTodo);
	const [isCompletedCollapsed, setIsCompletedCollapsed] = useState(false);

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

	// Build users map for display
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

	const handleToggleTodo = async (todoId: Id<"messages">) => {
		try {
			await toggleTodo({ messageId: todoId });
		} catch (error) {
			console.error("Failed to toggle todo:", error);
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
									const user = usersMap.get(todo.authorId);
									const displayName = getDisplayName(
										user?.name,
										user?.email,
										todo.authorId,
									);
									const userColor = getUserColor(todo.authorId);

									return (
										<div
											key={todo._id}
											className="flex items-start gap-3 rounded-lg border bg-background p-3"
										>
											<button
												type="button"
												onClick={() => handleToggleTodo(todo._id)}
												className="mt-0.5 flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded border-2 border-muted-foreground/50 transition-colors hover:bg-muted/50"
											>
												{/* Empty checkbox */}
											</button>
											<div className="flex-1">
												<div className="mb-1 text-sm">{todo.content}</div>
												<div className="flex items-center gap-2">
													<div
														className="flex items-center gap-1 rounded-full px-2 py-0.5 font-medium text-xs"
														style={{
															backgroundColor: userColor + "20",
															color: userColor,
														}}
													>
														<div
															className="flex h-3 w-3 items-center justify-center rounded-full font-semibold text-[8px] text-white"
															style={{ backgroundColor: userColor }}
														>
															{getInitials(user?.name, user?.email)}
														</div>
														<span>CREADO POR {displayName.toUpperCase()}</span>
													</div>
												</div>
											</div>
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
									{completedTodos.length} elemento
									{completedTodos.length !== 1 ? "s" : ""} completado
									{completedTodos.length !== 1 ? "s" : ""}
								</span>
							</button>
							{!isCompletedCollapsed && (
								<div className="space-y-2">
									{completedTodos.map((todo) => {
										const user = usersMap.get(todo.authorId);
										const completedByUser = todo.completedBy
											? usersMap.get(todo.completedBy)
											: null;
										const displayName = getDisplayName(
											user?.name,
											user?.email,
											todo.authorId,
										);
										const completedByDisplayName = todo.completedBy
											? getDisplayName(
													completedByUser?.name,
													completedByUser?.email,
													todo.completedBy,
												)
											: null;
										const completedByColor = todo.completedBy
											? getUserColor(todo.completedBy)
											: null;

										return (
											<div
												key={todo._id}
												className="flex items-start gap-3 rounded-lg border bg-muted/30 p-3 opacity-70"
											>
												<button
													type="button"
													onClick={() => handleToggleTodo(todo._id)}
													className="mt-0.5 flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded border-2 border-muted-foreground/50 bg-muted transition-colors hover:opacity-80"
												>
													<CheckSquare className="h-3.5 w-3.5 text-foreground" />
												</button>
												<div className="flex-1">
													<div className="mb-1 text-sm line-through">
														{todo.content}
													</div>
													<div className="flex items-center gap-2">
														{todo.completedBy && completedByColor && (
															<div
																className="flex items-center gap-1 rounded-full px-2 py-0.5 font-medium text-xs"
																style={{
																	backgroundColor: completedByColor + "20",
																	color: completedByColor,
																}}
															>
																<div
																	className="flex h-3 w-3 items-center justify-center rounded-full font-semibold text-[8px] text-white"
																	style={{
																		backgroundColor: completedByColor,
																	}}
																>
																	{getInitials(
																		completedByUser?.name,
																		completedByUser?.email,
																	)}
																</div>
																<span>
																	MARCADO POR{" "}
																	{completedByDisplayName?.toUpperCase()}
																</span>
															</div>
														)}
													</div>
												</div>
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
		</div>
	);
}
