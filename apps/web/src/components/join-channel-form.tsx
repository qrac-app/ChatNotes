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
	return (
		<form id="join-channel-form" onSubmit={onSubmit} className="space-y-4">
			<div className="space-y-2">
				<Label htmlFor="joinCode">Channel Code</Label>
				<Input
					id="joinCode"
					type="text"
					value={joinCode}
					onChange={(e) =>
						setJoinCode(e.target.value.toUpperCase().slice(0, 8))
					}
					placeholder="ABC12XYZ"
					maxLength={8}
					className="text-center font-mono text-lg uppercase tracking-widest"
					autoFocus
					disabled={isSubmitting}
				/>
				<p className="text-muted-foreground text-xs">
					8 characters (letters and numbers)
				</p>
			</div>
		</form>
	);
}
