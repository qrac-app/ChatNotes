import { createFileRoute, useNavigate } from "@tanstack/react-router";
import SignUpForm from "@/components/sign-up-form";

export const Route = createFileRoute("/auth/sign-up")({
	component: SignUpPage,
});

function SignUpPage() {
	const navigate = useNavigate();

	return (
		<div className="flex min-h-screen items-center justify-center bg-background">
			<div className="w-full max-w-md">
				<SignUpForm
					onSwitchToSignIn={() => {
						navigate({
							to: "/auth/sign-in",
						});
					}}
				/>
			</div>
		</div>
	);
}
