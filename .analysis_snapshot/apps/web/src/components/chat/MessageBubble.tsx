import { cn } from "@/lib/utils";

interface MessageBubbleProps {
	message: string;
	isOwn: boolean;
	timestamp: string;
}

export function MessageBubble({
	message,
	isOwn,
	timestamp,
}: MessageBubbleProps) {
	return (
		<div className={cn("flex w-full", isOwn ? "justify-end" : "justify-start")}>
			<div
				className={cn(
					"max-w-[65%] rounded-lg px-3 py-2 shadow-sm",
					isOwn ? "bg-[#DCF8C6] text-gray-900" : "bg-white text-gray-900",
				)}
			>
				<p className="break-words text-sm leading-relaxed">{message}</p>
				<div
					className={cn(
						"mt-1 flex justify-end gap-1 text-gray-500 text-xs",
						isOwn ? "text-right" : "text-left",
					)}
				>
					<span>{timestamp}</span>
					{isOwn && (
						<svg
							xmlns="http://www.w3.org/2000/svg"
							width="16"
							height="16"
							viewBox="0 0 16 15"
							className="inline-block"
							aria-label="Message read"
						>
							<title>Message read</title>
							<path
								fill="currentColor"
								d="M15.01 3.316l-.478-.372a.365.365 0 0 0-.51.063L8.666 9.879a.32.32 0 0 1-.484.033l-.358-.325a.319.319 0 0 0-.484.032l-.378.483a.418.418 0 0 0 .036.541l1.32 1.266c.143.14.361.125.484-.033l6.272-8.048a.366.366 0 0 0-.063-.512zm-4.1 0l-.478-.372a.365.365 0 0 0-.51.063L4.566 9.879a.32.32 0 0 1-.484.033L1.891 7.769a.366.366 0 0 0-.515.006l-.423.433a.364.364 0 0 0 .006.514l3.258 3.185c.143.14.361.125.484-.033l6.272-8.048a.365.365 0 0 0-.063-.51z"
							/>
						</svg>
					)}
				</div>
			</div>
		</div>
	);
}
