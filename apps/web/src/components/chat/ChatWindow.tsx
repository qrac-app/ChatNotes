import { Send } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { MessageBubble } from "./MessageBubble";

interface Message {
	id: string;
	message: string;
	isOwn: boolean;
	timestamp: string;
}

interface ChatWindowProps {
	chatName: string;
	messages: Message[];
	onSendMessage: (message: string) => void;
}

export function ChatWindow({
	chatName,
	messages,
	onSendMessage,
}: ChatWindowProps) {
	const [inputMessage, setInputMessage] = useState("");
	const messagesEndRef = useRef<HTMLDivElement>(null);

	// Auto-scroll to bottom when messages change
	useEffect(() => {
		messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
	}, [messages]);

	const handleSend = () => {
		if (inputMessage.trim()) {
			onSendMessage(inputMessage.trim());
			setInputMessage("");
		}
	};

	const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
		if (e.key === "Enter" && !e.shiftKey) {
			e.preventDefault();
			handleSend();
		}
	};

	return (
		<div className="relative flex h-full flex-col bg-[#EFEAE2]">
			{/* Background Pattern */}
			<div
				className="absolute inset-0 opacity-5"
				style={{
					backgroundImage: `url("data:image/svg+xml,%3Csvg width='100' height='100' xmlns='http://www.w3.org/2000/svg'%3E%3Cdefs%3E%3Cpattern id='grid' width='100' height='100' patternUnits='userSpaceOnUse'%3E%3Cpath d='M 100 0 L 0 0 0 100' fill='none' stroke='%23000' stroke-width='1'/%3E%3C/pattern%3E%3C/defs%3E%3Crect width='100' height='100' fill='url(%23grid)' /%3E%3C/svg%3E")`,
				}}
			/>

			{/* Header */}
			<div className="z-10 flex items-center gap-3 bg-[#008069] px-4 py-3">
				<div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#DFE5E7]">
					<span className="text-gray-600 text-lg">
						{chatName.charAt(0).toUpperCase()}
					</span>
				</div>
				<div className="flex-1">
					<h2 className="font-semibold text-base text-white">{chatName}</h2>
					<p className="text-white/80 text-xs">online</p>
				</div>
				<div className="flex items-center gap-4">
					<svg
						xmlns="http://www.w3.org/2000/svg"
						width="24"
						height="24"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						strokeWidth="2"
						strokeLinecap="round"
						strokeLinejoin="round"
						className="cursor-pointer text-white"
						aria-label="Voice call"
					>
						<title>Voice call</title>
						<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
					</svg>
					<svg
						xmlns="http://www.w3.org/2000/svg"
						width="24"
						height="24"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						strokeWidth="2"
						strokeLinecap="round"
						strokeLinejoin="round"
						className="cursor-pointer text-white"
						aria-label="Chat info"
					>
						<title>Chat info</title>
						<circle cx="12" cy="12" r="10" />
						<path d="M12 16v-4" />
						<path d="M12 8h.01" />
					</svg>
				</div>
			</div>

			{/* Messages */}
			<div className="z-10 flex-1 space-y-2 overflow-y-auto px-4 py-2">
				{messages.length === 0 ? (
					<div className="flex h-full items-center justify-center">
						<p className="text-gray-500 text-sm">
							No messages yet. Start a conversation!
						</p>
					</div>
				) : (
					<>
						{messages.map((msg) => (
							<MessageBubble
								key={msg.id}
								message={msg.message}
								isOwn={msg.isOwn}
								timestamp={msg.timestamp}
							/>
						))}
						<div ref={messagesEndRef} />
					</>
				)}
			</div>

			{/* Input Area */}
			<div className="z-10 flex items-center gap-2 bg-[#F0F2F5] px-4 py-2">
				<button type="button" className="p-2 text-gray-600 hover:text-gray-800">
					<svg
						xmlns="http://www.w3.org/2000/svg"
						width="24"
						height="24"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						strokeWidth="2"
						strokeLinecap="round"
						strokeLinejoin="round"
						aria-label="Schedule message"
					>
						<title>Schedule message</title>
						<circle cx="12" cy="12" r="10" />
						<path d="M12 6v6l4 2" />
					</svg>
				</button>
				<div className="flex flex-1 items-center gap-2 rounded-lg bg-white px-4 py-2">
					<button
						type="button"
						className="p-1 text-gray-600 hover:text-gray-800"
					>
						<svg
							xmlns="http://www.w3.org/2000/svg"
							width="24"
							height="24"
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							strokeWidth="2"
							strokeLinecap="round"
							strokeLinejoin="round"
							aria-label="Attach file"
						>
							<title>Attach file</title>
							<path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48" />
						</svg>
					</button>
					<input
						type="text"
						value={inputMessage}
						onChange={(e) => setInputMessage(e.target.value)}
						onKeyPress={handleKeyPress}
						placeholder="Type a message"
						className="flex-1 border-none text-sm outline-none"
					/>
					<button
						type="button"
						className="p-1 text-gray-600 hover:text-gray-800"
					>
						<svg
							xmlns="http://www.w3.org/2000/svg"
							width="24"
							height="24"
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							strokeWidth="2"
							strokeLinecap="round"
							strokeLinejoin="round"
							aria-label="Schedule time"
						>
							<title>Schedule time</title>
							<circle cx="12" cy="12" r="10" />
							<path d="M12 6v6l4 2" />
						</svg>
					</button>
				</div>
				<button
					type="button"
					onClick={handleSend}
					disabled={!inputMessage.trim()}
					className="rounded-full bg-[#25D366] p-2 text-white transition-colors hover:bg-[#20BA5A] disabled:cursor-not-allowed disabled:opacity-50"
					aria-label="Send message"
				>
					<Send size={20} />
				</button>
			</div>
		</div>
	);
}
