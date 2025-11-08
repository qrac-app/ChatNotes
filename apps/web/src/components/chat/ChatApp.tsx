import { useEffect, useState } from "react";
import { ChatList } from "./ChatList";
import { ChatWindow } from "./ChatWindow";

interface Chat {
	id: string;
	name: string;
	lastMessage: string;
	timestamp: string;
	unreadCount?: number;
	avatar?: string;
}

interface Message {
	id: string;
	message: string;
	isOwn: boolean;
	timestamp: string;
}

// Mock data
const mockChats: Chat[] = [
	{
		id: "1",
		name: "John Doe",
		lastMessage: "Hey, how are you?",
		timestamp: "10:30 AM",
		unreadCount: 2,
	},
	{
		id: "2",
		name: "Jane Smith",
		lastMessage: "See you tomorrow!",
		timestamp: "9:15 AM",
	},
	{
		id: "3",
		name: "Alice Johnson",
		lastMessage: "Thanks for the help!",
		timestamp: "Yesterday",
		unreadCount: 1,
	},
	{
		id: "4",
		name: "Bob Williams",
		lastMessage: "Can we meet today?",
		timestamp: "Yesterday",
	},
	{
		id: "5",
		name: "Charlie Brown",
		lastMessage: "Great job on the project!",
		timestamp: "2 days ago",
	},
];

const getInitialMessages = (chatId: string): Message[] => {
	// Return some initial messages for demo
	return [
		{
			id: "1",
			message: "Hello! How can I help you today?",
			isOwn: false,
			timestamp: "10:25 AM",
		},
		{
			id: "2",
			message: "Hi! I'm doing great, thanks for asking!",
			isOwn: true,
			timestamp: "10:26 AM",
		},
		{
			id: "3",
			message: "That's wonderful to hear!",
			isOwn: false,
			timestamp: "10:27 AM",
		},
	];
};

export function ChatApp() {
	const [selectedChatId, setSelectedChatId] = useState<string | null>(null);
	const [messages, setMessages] = useState<Record<string, Message[]>>({});

	// Initialize messages for each chat
	useEffect(() => {
		const initialMessages: Record<string, Message[]> = {};
		mockChats.forEach((chat) => {
			initialMessages[chat.id] = getInitialMessages(chat.id);
		});
		setMessages(initialMessages);
		setSelectedChatId(mockChats[0]?.id || null);
	}, []);

	const handleSelectChat = (chatId: string) => {
		setSelectedChatId(chatId);
	};

	const handleSendMessage = (messageText: string) => {
		if (!selectedChatId) return;

		const newMessage: Message = {
			id: Date.now().toString(),
			message: messageText,
			isOwn: true,
			timestamp: new Date().toLocaleTimeString("en-US", {
				hour: "numeric",
				minute: "2-digit",
				hour12: true,
			}),
		};

		setMessages((prev) => ({
			...prev,
			[selectedChatId]: [...(prev[selectedChatId] || []), newMessage],
		}));
	};

	const selectedChat = mockChats.find((chat) => chat.id === selectedChatId);
	const currentMessages = selectedChatId ? messages[selectedChatId] || [] : [];

	return (
		<div className="flex h-screen bg-[#F0F2F5]">
			{/* Chat List Sidebar */}
			<div className="flex w-1/3 flex-col border-gray-300 border-r">
				<ChatList
					chats={mockChats}
					selectedChatId={selectedChatId}
					onSelectChat={handleSelectChat}
				/>
			</div>

			{/* Chat Window */}
			<div className="flex flex-1 flex-col">
				{selectedChat ? (
					<ChatWindow
						chatName={selectedChat.name}
						messages={currentMessages}
						onSendMessage={handleSendMessage}
					/>
				) : (
					<div className="flex h-full items-center justify-center bg-[#EFEAE2]">
						<div className="text-center">
							<p className="text-gray-500 text-lg">
								Select a chat to start messaging
							</p>
						</div>
					</div>
				)}
			</div>
		</div>
	);
}
