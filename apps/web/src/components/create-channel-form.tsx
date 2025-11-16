import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Textarea } from "./ui/textarea";

interface CreateChannelFormProps {
	name: string;
	setName: (value: string) => void;
	description: string;
	setDescription: (value: string) => void;
	isSubmitting: boolean;
	onSubmit: (e: React.FormEvent) => void;
}

export function CreateChannelForm({
	name,
	setName,
	description,
	setDescription,
	isSubmitting,
	onSubmit,
}: CreateChannelFormProps) {
	const isMobile = useIsMobile();
	return (
		<form id="create-channel-form" onSubmit={onSubmit} className="space-y-4">
			<div className="space-y-2">
				<Label htmlFor="channelName" className={cn(isMobile && "text-base")}>
					Channel Name <span className="text-destructive">*</span>
				</Label>
				<Input
					id="channelName"
					type="text"
					value={name}
					onChange={(e) => setName(e.target.value)}
					placeholder="Enter channel name..."
					autoFocus
					disabled={isSubmitting}
					required
				/>
			</div>
			<div className="space-y-2">
				<Label
					htmlFor="channelDescription"
					className={cn(isMobile && "text-base")}
				>
					Description (optional)
				</Label>
				<Textarea
					id="channelDescription"
					value={description}
					onChange={(e) => setDescription(e.target.value)}
					placeholder="Enter channel description..."
					disabled={isSubmitting}
					rows={3}
					className={cn(isMobile && "text-base")}
				/>
			</div>
		</form>
	);
}
