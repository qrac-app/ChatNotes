import { createFileRoute, useNavigate } from "@tanstack/react-router";
import SignInForm from "@/components/sign-in-form";

export const Route = createFileRoute("/auth/sign-in")({
	component: SignInPage,
});

function SignInPage() {
	const navigate = useNavigate();

	return (
		<div className="flex min-h-screen items-center justify-center bg-background">
			<div className="w-full max-w-md">
				<SignInForm
					onSwitchToSignUp={() => {
						navigate({
							to: "/auth/sign-up",
						});
					}}
				/>
			</div>
		</div>
	);
}
