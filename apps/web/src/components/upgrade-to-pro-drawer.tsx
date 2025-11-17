import {
	CheckoutDialog,
	PricingTable,
	useCustomer,
	usePricingTable,
} from "autumn-js/react";
import { AlertCircle } from "lucide-react";
import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";
import { Button } from "./ui/button";
import {
	Drawer,
	DrawerContent,
	DrawerDescription,
	DrawerFooter,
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
	const { products } = usePricingTable();
	const { checkout } = useCustomer();
	const isMobile = useIsMobile();

	// Find the "pro" product
	const proProduct = products?.find((p) => p.id === "pro");

	// Get price from product items (find the price item)
	const getProductPrice = () => {
		if (!proProduct)
			return { primaryText: "Contact us", secondaryText: undefined };

		const priceItem = proProduct.items.find((i) => i.type === "price");
		if (priceItem?.display) {
			return {
				primaryText: priceItem.display.primary_text || "Contact us",
				secondaryText: priceItem.display.secondary_text,
			};
		}
		return { primaryText: "Contact us", secondaryText: undefined };
	};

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

				<div className="space-y-4 px-4">
					<div className="rounded-lg bg-muted p-4">
						<p className="text-muted-foreground text-sm">{message}</p>
					</div>

					{proProduct && (
						<div className="w-full">
							<PricingTable
								productDetails={[
									{
										id: proProduct.id,
										name: proProduct.name,
										description: proProduct?.display?.description,
										price: getProductPrice(),
										items: proProduct.items
											.filter(
												(item) => item.type !== "price" && item.feature_id,
											)
											.map((item) => ({
												featureId: item.feature_id,
												primaryText: item?.display?.primary_text,
												secondaryText: item?.display?.secondary_text,
											})),
										buttonText: proProduct?.display?.button_text,
										recommendText: proProduct?.display?.recommend_text,
									},
								]}
							/>
						</div>
					)}
				</div>

				<DrawerFooter>
					{proProduct && (
						<Button
							type="button"
							onClick={handleUpgrade}
							className={cn(isMobile && "text-base")}
						>
							Upgrade to Pro
						</Button>
					)}
					<Button
						type="button"
						variant="outline"
						onClick={onClose}
						className={cn(isMobile && "text-base")}
					>
						Maybe Later
					</Button>
				</DrawerFooter>
			</DrawerContent>
		</Drawer>
	);
}
