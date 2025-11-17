import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { api } from "@tanstack-convex-hackaton/backend/convex/_generated/api";
import type { Id } from "@tanstack-convex-hackaton/backend/convex/_generated/dataModel";
import {
	Authenticated,
	AuthLoading,
	Unauthenticated,
	useAction,
	useQuery,
} from "convex/react";
import { useEffect, useState } from "react";
import { ChannelChat } from "@/components/channel-chat";
import { ChannelsSidebar } from "@/components/channels-sidebar";
import { CustomPricingTable } from "@/components/custom-pricing-table";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { UpgradeToProModal } from "@/components/upgrade-to-pro-modal";
import { useChannelLimit } from "@/hooks/use-channel-limit";

export const Route = createFileRoute("/")({
	component: HomeComponent,
});

function HomeComponent() {
	const navigate = useNavigate();
	const [selectedChannelId, setSelectedChannelId] =
		useState<Id<"groups"> | null>(null);
	const createGroup = useAction(api.groups.create);
	const currentProfile = useQuery(api.profiles.getCurrentProfile);

	// Cleanup pointer-events when component unmounts (navigating away from "/")
	useEffect(() => {
		return () => {
			// Reset body pointer-events when leaving the home page
			document.body.style.pointerEvents = "";
		};
	}, []);

	// Redirect to profile settings if user doesn't have a profile
	useEffect(() => {
		if (
			currentProfile !== undefined &&
			currentProfile !== null &&
			"_isTemporary" in currentProfile
		) {
			navigate({
				to: "/settings/profile",
			});
		}
	}, [currentProfile, navigate]);

	// Redirect to profile settings if account is suspended
	useEffect(() => {
		if (
			currentProfile !== undefined &&
			currentProfile !== null &&
			!("_isTemporary" in currentProfile) &&
			"suspendedAt" in currentProfile &&
			currentProfile.suspendedAt !== undefined
		) {
			navigate({
				to: "/settings/profile",
			});
		}
	}, [currentProfile, navigate]);

	const channelLimit = useChannelLimit();
	const [isUpgradeModalOpen, setIsUpgradeModalOpen] = useState(false);

	const handleCreateChannel = async (data: {
		name: string;
		description?: string;
	}) => {
		// Check channel limit before creating
		if (!channelLimit.canCreate && !channelLimit.isLoading) {
			setIsUpgradeModalOpen(true);
			return;
		}

		try {
			const result = await createGroup({
				name: data.name,
				description: data.description,
				type: "group",
			});
			// Select the new channel
			if (result?._id) {
				setSelectedChannelId(result._id);
			}
		} catch (error) {
			console.error("Failed to create channel:", error);
			// If error is about channel limit, show upgrade modal
			if (
				error instanceof Error &&
				(error.message.includes("Channel limit reached") ||
					error.message.includes("channel limit") ||
					error.message.includes("Unable to verify"))
			) {
				setIsUpgradeModalOpen(true);
				return; // Don't re-throw the error, just show the modal
			}
			throw error;
		}
	};

	// Show loading while checking profile or redirecting
	if (currentProfile === undefined) {
		return (
			<div className="flex h-full items-center justify-center">
				<p className="text-muted-foreground">Loading...</p>
			</div>
		);
	}

	// If user has temporary profile, redirect will happen via useEffect
	// Show loading during redirect
	if (currentProfile && "_isTemporary" in currentProfile) {
		return (
			<div className="flex h-full items-center justify-center">
				<p className="text-muted-foreground">Redirecting to profile setup...</p>
			</div>
		);
	}

	// If account is suspended, redirect will happen via useEffect
	// Show loading during redirect
	if (
		currentProfile &&
		!("_isTemporary" in currentProfile) &&
		"suspendedAt" in currentProfile &&
		currentProfile.suspendedAt !== undefined
	) {
		return (
			<div className="flex h-full items-center justify-center">
				<p className="text-muted-foreground">Redirecting...</p>
			</div>
		);
	}

	return (
		<>
			<Authenticated>
				<SidebarProvider>
					<MainContent
						selectedChannelId={selectedChannelId}
						setSelectedChannelId={setSelectedChannelId}
						onCreateChannel={handleCreateChannel}
					/>
				</SidebarProvider>
				<UpgradeToProModal
					isOpen={isUpgradeModalOpen}
					onClose={() => setIsUpgradeModalOpen(false)}
					message="You've reached the maximum number of channels (5) allowed on the free plan. Upgrade to Pro to create unlimited channels and unlock more features."
				/>
			</Authenticated>
			<Unauthenticated>
				<UnauthenticatedRedirect />
			</Unauthenticated>
			<AuthLoading>
				<div className="flex h-full items-center justify-center">
					<p>Loading...</p>
				</div>
			</AuthLoading>
		</>
	);
}

function MainContent({
	selectedChannelId,
	setSelectedChannelId,
	onCreateChannel,
}: {
	selectedChannelId: Id<"groups"> | null;
	setSelectedChannelId: (id: Id<"groups"> | null) => void;
	onCreateChannel: (data: {
		name: string;
		description?: string;
	}) => Promise<void>;
}) {
	return (
		<>
			<ChannelsSidebar
				selectedChannelId={selectedChannelId}
				onChannelSelect={setSelectedChannelId}
				onCreateChannel={onCreateChannel}
			/>
			<SidebarInset className="flex h-dvh flex-col overflow-hidden">
				{/* Main Content Area */}
				<div className="flex-1 overflow-hidden">
					{selectedChannelId ? (
						<ChannelChat
							channelId={selectedChannelId}
							onBack={() => setSelectedChannelId(null)}
						/>
					) : (
						// Empty state - hidden on mobile, shown on desktop
						<div className="hidden h-full items-center justify-center md:flex">
							<div className="flex w-full max-w-4xl flex-col items-center gap-8 px-4">
								<div className="text-center">
									<h2 className="mb-2 font-semibold text-foreground text-xl">
										Select a channel
									</h2>
									<p className="text-muted-foreground">
										Choose a channel from the sidebar to start chatting
									</p>
								</div>
								<div className="w-full">
									<CustomPricingTable />
								</div>
							</div>
						</div>
					)}
				</div>
			</SidebarInset>
		</>
	);
}

function UnauthenticatedRedirect() {
	const navigate = useNavigate();

	useEffect(() => {
		navigate({
			to: "/auth/sign-in",
		});
	}, [navigate]);

	return (
		<div className="flex h-full items-center justify-center">
			<p className="text-muted-foreground">Redirecting to sign in...</p>
		</div>
	);
}
