import { cn } from "@/lib/utils";

interface Chat {
	id: string;
	name: string;
	lastMessage: string;
	timestamp: string;
	unreadCount?: number;
	avatar?: string;
}

interface ChatListProps {
	chats: Chat[];
	selectedChatId: string | null;
	onSelectChat: (chatId: string) => void;
}

export function ChatList({
	chats,
	selectedChatId,
	onSelectChat,
}: ChatListProps) {
	return (
		<div className="flex h-full flex-col bg-[#F0F2F5]">
			{/* Header */}
			<div className="flex items-center gap-3 bg-[#008069] px-4 py-3">
				<div className="flex-1">
					<h2 className="font-semibold text-lg text-white">WhatsApp</h2>
				</div>
			</div>

			{/* Search */}
			<div className="bg-white px-3 py-2">
				<div className="flex items-center gap-2 rounded-lg bg-[#F0F2F5] px-3 py-2">
					<svg
						xmlns="http://www.w3.org/2000/svg"
						width="20"
						height="20"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						strokeWidth="2"
						strokeLinecap="round"
						strokeLinejoin="round"
						className="text-gray-500"
					>
						<title>Search</title>
						<circle cx="11" cy="11" r="8" />
						<path d="m21 21-4.35-4.35" />
					</svg>
					<input
						type="text"
						placeholder="Search or start new chat"
						className="flex-1 border-none bg-transparent text-sm outline-none"
					/>
				</div>
			</div>

			{/* Chat List */}
			<div className="flex-1 overflow-y-auto bg-white">
				{chats.map((chat) => (
					<button
						type="button"
						key={chat.id}
						onClick={() => onSelectChat(chat.id)}
						className={cn(
							"flex w-full items-center gap-3 border-[#E9EDEF] border-b px-4 py-3 transition-colors hover:bg-[#F5F6F6]",
							selectedChatId === chat.id && "bg-[#F0F2F5]",
						)}
					>
						{/* Avatar */}
						<div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#DFE5E7]">
							{chat.avatar ? (
								<img
									src={chat.avatar}
									alt={chat.name}
									className="h-full w-full rounded-full object-cover"
								/>
							) : (
								<span className="text-gray-600 text-lg">
									{chat.name.charAt(0).toUpperCase()}
								</span>
							)}
						</div>

						{/* Chat Info */}
						<div className="min-w-0 flex-1">
							<div className="mb-1 flex items-center justify-between">
								<h3 className="truncate font-semibold text-gray-900 text-sm">
									{chat.name}
								</h3>
								<span className="ml-2 flex-shrink-0 text-gray-500 text-xs">
									{chat.timestamp}
								</span>
							</div>
							<div className="flex items-center justify-between">
								<p className="truncate text-gray-600 text-sm">
									{chat.lastMessage}
								</p>
								{chat.unreadCount && chat.unreadCount > 0 && (
									<span className="ml-2 flex-shrink-0 rounded-full bg-[#25D366] px-2 py-0.5 font-semibold text-white text-xs">
										{chat.unreadCount}
									</span>
								)}
							</div>
						</div>
					</button>
				))}
			</div>
		</div>
	);
}
