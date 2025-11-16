import { AlertCircle, Mail } from "lucide-react";
import { Button } from "./ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "./ui/dialog";

interface SignInVerificationModalProps {
	isOpen: boolean;
	onClose: () => void;
	email: string;
}

export function SignInVerificationModal({
	isOpen,
	onClose,
	email,
}: SignInVerificationModalProps) {
	return (
		<Dialog open={isOpen} onOpenChange={onClose}>
			<DialogContent className="sm:max-w-md">
				<DialogHeader>
					<div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-amber-100 dark:bg-amber-900/20">
						<AlertCircle className="h-8 w-8 text-amber-600 dark:text-amber-400" />
					</div>
					<DialogTitle className="text-center font-bold text-2xl">
						Email Verification Required
					</DialogTitle>
					<DialogDescription className="text-center">
						Your account exists, but we need to verify your email address before
						you can sign in. Please check your inbox for the verification email.
					</DialogDescription>
				</DialogHeader>
				<div className="space-y-3 pt-2 text-center">
					<div className="rounded-lg border bg-muted/50 p-4">
						<p className="mb-2 text-muted-foreground text-sm">
							The verification email was sent to:
						</p>
						<div className="flex items-center justify-center gap-2">
							<Mail className="h-4 w-4 shrink-0 text-primary" />
							<strong className="text-base text-foreground">{email}</strong>
						</div>
					</div>
					<p className="pt-2 text-muted-foreground text-sm">
						Click the verification link in the email to activate your account.
						Once verified, you'll be able to sign in successfully!
					</p>
				</div>
				<DialogFooter>
					<Button onClick={onClose} className="w-full" size="lg">
						Understood
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
