import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";
import { Input } from "./ui/input";
import { Label } from "./ui/label";

interface JoinChannelFormProps {
	joinCode: string;
	setJoinCode: (value: string) => void;
	isSubmitting: boolean;
	onSubmit: (e: React.FormEvent) => void;
}

export function JoinChannelForm({
	joinCode,
	setJoinCode,
	isSubmitting,
	onSubmit,
}: JoinChannelFormProps) {
	const isMobile = useIsMobile();
	return (
		<form id="join-channel-form" onSubmit={onSubmit} className="space-y-4">
			<div className="space-y-2">
				<Label htmlFor="joinCode" className={cn(isMobile && "text-base")}>
					Channel Code
				</Label>
				<Input
					id="joinCode"
					type="text"
					value={joinCode}
					onChange={(e) =>
						setJoinCode(e.target.value.toUpperCase().slice(0, 8))
					}
					placeholder="ABC12XYZ"
					maxLength={8}
					className={cn(
						"text-center font-mono uppercase tracking-widest",
						isMobile ? "text-xl" : "text-lg",
					)}
					autoFocus
					disabled={isSubmitting}
				/>
				<p
					className={cn("text-muted-foreground text-xs", isMobile && "text-sm")}
				>
					8 characters (letters and numbers)
				</p>
			</div>
		</form>
	);
}
