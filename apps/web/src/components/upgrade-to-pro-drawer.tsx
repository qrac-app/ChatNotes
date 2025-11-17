import { CheckoutDialog, useCustomer, usePricingTable } from "autumn-js/react";
import { AlertCircle, Check } from "lucide-react";
import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";
import { Button } from "./ui/button";
import {
	Drawer,
	DrawerContent,
	DrawerDescription,
	DrawerHeader,
	DrawerTitle,
} from "./ui/drawer";

interface UpgradeToProDrawerProps {
	isOpen: boolean;
	onClose: () => void;
	message?: string;
}

export function UpgradeToProDrawer({
	isOpen,
	onClose,
	message = "You've reached the maximum number of channels allowed on the free plan. Upgrade to Pro to create unlimited channels and unlock more features.",
}: UpgradeToProDrawerProps) {
	const { products, isLoading: productsLoading } = usePricingTable();
	const { checkout, isLoading: customerLoading } = useCustomer();
	const isMobile = useIsMobile();

	// Find the "pro" product
	const proProduct = products?.find((p) => p.id === "pro");

	// Check if data is still loading
	const isLoading = productsLoading || customerLoading;

	const handleUpgrade = () => {
		if (proProduct) {
			checkout({
				productId: "pro",
				dialog: CheckoutDialog,
			});
		}
	};

	return (
		<Drawer open={isOpen} onOpenChange={onClose}>
			<DrawerContent>
				<DrawerHeader>
					<div className="flex items-center gap-3">
						<div className="rounded-full bg-primary/10 p-2">
							<AlertCircle className="h-5 w-5 text-primary" />
						</div>
						<div>
							<DrawerTitle>Upgrade to Pro</DrawerTitle>
							<DrawerDescription className="mt-1">
								Unlock unlimited channels and more features
							</DrawerDescription>
						</div>
					</div>
				</DrawerHeader>

				<div className="space-y-6 px-4 pb-4">
					<div className="rounded-lg bg-muted p-4">
						<p className="text-muted-foreground text-sm">{message}</p>
					</div>

					<div className="space-y-4">
						<div className="space-y-2">
							<h4 className="font-semibold text-sm">Pro Plan includes:</h4>
							<ul className="space-y-2 text-muted-foreground text-sm">
								<li className="flex items-start gap-2">
									<Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
									<span>Unlimited channels</span>
								</li>
								<li className="flex items-start gap-2">
									<Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
									<span>Unlimited message storage</span>
								</li>
								<li className="flex items-start gap-2">
									<Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
									<span>Priority support</span>
								</li>
								<li className="flex items-start gap-2">
									<Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
									<span>Advanced analytics</span>
								</li>
							</ul>
						</div>

						{isLoading ? (
							<div className="flex items-center justify-center p-4">
								<p className="text-muted-foreground text-sm">Loading...</p>
							</div>
						) : (
							<div className="flex flex-col gap-3 pt-2">
								<Button
									type="button"
									onClick={handleUpgrade}
									disabled={!proProduct}
									size="lg"
									className={cn("w-full", isMobile && "text-base")}
								>
									Upgrade to Pro Now
								</Button>
								<Button
									type="button"
									variant="outline"
									onClick={onClose}
									size="lg"
									className={cn("w-full", isMobile && "text-base")}
								>
									Maybe Later
								</Button>
							</div>
						)}
					</div>
				</div>
			</DrawerContent>
		</Drawer>
	);
}
