import { CheckoutDialog, useCustomer, usePricingTable } from "autumn-js/react";
import { ArrowRight, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "./ui/button";
import {
	Card,
	CardContent,
	CardFooter,
	CardHeader,
	CardTitle,
} from "./ui/card";

interface FeatureMessage {
	featureId: string;
	base: string;
	pro: string;
}

// Custom messages for each feature
const FEATURE_MESSAGES: FeatureMessage[] = [
	{
		featureId: "max_channels_for_users",
		base: "5 max channels for users",
		pro: "Unlimited max channels for users",
	},
	{
		featureId: "message_monthly_storage",
		base: "Standard message storage",
		pro: "Unlimited message storage",
	},
	// Add more features as needed
	{
		featureId: "channels",
		base: "5 max channels for users",
		pro: "Unlimited max channels for users",
	},
];

export function CustomPricingTable() {
	const { products, isLoading: productsLoading } = usePricingTable();
	const { customer, checkout, isLoading: customerLoading } = useCustomer();

	// Show loading state while data is being fetched
	if (productsLoading || customerLoading) {
		return (
			<div className="flex items-center justify-center p-8">
				<p className="text-muted-foreground">Loading plans...</p>
			</div>
		);
	}

	// Validate that we have the necessary data
	if (!products || products.length === 0) {
		return (
			<div className="flex items-center justify-center p-8">
				<p className="text-muted-foreground text-sm">
					Plans not available. Please configure products in Autumn dashboard.
				</p>
			</div>
		);
	}

	// Find base and pro products (try multiple possible IDs)
	const baseProduct = products.find((p) => p.id === "chat_notes_base");
	const proProduct = products.find((p) => p.id === "chat_notes");

	if (!baseProduct || !proProduct) {
		return (
			<div className="flex items-center justify-center p-8">
				<p className="text-muted-foreground text-sm">
					Required products (chat_notes_base, chat_notes) not found. Please
					configure them in Autumn dashboard.
				</p>
			</div>
		);
	}

	// Check if user has pro subscription
	const hasPro = customer?.products?.some(
		(p) => p.id === "chat_notes" && p.status === "active",
	);

	const hasBase = customer?.products?.some(
		(p) => p.id === "chat_notes_base" && p.status === "active",
	);

	const handleUpgrade = () => {
		checkout({
			productId: "chat_notes",
			dialog: CheckoutDialog,
		});
	};

	// Get feature message or fallback to primary_text
	const getFeatureMessage = (featureId: string, plan: "base" | "pro") => {
		const featureMsg = FEATURE_MESSAGES.find((f) => f.featureId === featureId);
		if (featureMsg) {
			return plan === "base" ? featureMsg.base : featureMsg.pro;
		}

		// Fallback to product item text
		const product = plan === "base" ? baseProduct : proProduct;
		const item = product.items.find((i) => i.feature_id === featureId);
		return item?.display?.primary_text || featureId;
	};

	// Get price from product items (find the price item)
	const getProductPrice = (product: typeof baseProduct) => {
		const priceItem = product.items.find((i) => i.type === "price");
		if (priceItem?.display) {
			return {
				primaryText: priceItem.display.primary_text || "Free",
				secondaryText: priceItem.display.secondary_text,
			};
		}
		// Fallback: try to get from product properties
		if (product.properties.is_free) {
			return { primaryText: "Free", secondaryText: undefined };
		}
		return { primaryText: "Contact us", secondaryText: undefined };
	};

	// Get all unique feature IDs from both products (only feature items, not price items)
	const allFeatureIds = Array.from(
		new Set([
			...baseProduct.items
				.filter((i) => i.feature_id && i.type !== "price")
				.map((i) => i.feature_id)
				.filter((id): id is string => !!id),
			...proProduct.items
				.filter((i) => i.feature_id && i.type !== "price")
				.map((i) => i.feature_id)
				.filter((id): id is string => !!id),
		]),
	);

	return (
		<div className="grid gap-4 md:grid-cols-2">
			{/* Base Plan */}
			<Card
				className={cn(
					"relative flex flex-col",
					hasBase && "ring-2 ring-primary",
				)}
			>
				<CardHeader>
					<CardTitle className="text-2xl">
						{baseProduct.display?.name || baseProduct.name}
					</CardTitle>
					<div className="mt-2">
						{(() => {
							const price = getProductPrice(baseProduct);
							return (
								<>
									<span className="font-bold text-3xl">
										{price.primaryText}
									</span>
									{price.secondaryText && (
										<span className="ml-2 text-muted-foreground text-sm">
											{price.secondaryText}
										</span>
									)}
								</>
							);
						})()}
					</div>
				</CardHeader>
				<CardContent className="flex-1 space-y-4">
					<ul className="space-y-3">
						{allFeatureIds.map((featureId) => {
							const message = getFeatureMessage(featureId, "base");

							return (
								<li key={featureId} className="flex items-start gap-2">
									<Check className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
									<span className="text-sm">{message}</span>
								</li>
							);
						})}
					</ul>
				</CardContent>
				<CardFooter>
					<Button
						variant={hasBase ? "default" : "outline"}
						className="w-full"
						disabled={hasBase}
					>
						{hasBase ? (
							<>
								Current Plan
								<ArrowRight className="ml-2 h-4 w-4" />
							</>
						) : (
							"Current Plan"
						)}
					</Button>
				</CardFooter>
			</Card>

			{/* Pro Plan */}
			<Card
				className={cn(
					"relative flex flex-col",
					hasPro && "ring-2 ring-primary",
				)}
			>
				<CardHeader>
					<CardTitle className="text-2xl">
						{proProduct.display?.name || proProduct.name}
					</CardTitle>
					<div className="mt-2">
						{(() => {
							const price = getProductPrice(proProduct);
							return (
								<>
									<span className="font-bold text-3xl">
										{price.primaryText}
									</span>
									{price.secondaryText && (
										<span className="ml-2 text-muted-foreground text-sm">
											{price.secondaryText}
										</span>
									)}
								</>
							);
						})()}
					</div>
				</CardHeader>
				<CardContent className="flex-1 space-y-4">
					<ul className="space-y-3">
						{allFeatureIds.map((featureId) => {
							const message = getFeatureMessage(featureId, "pro");

							return (
								<li key={featureId} className="flex items-start gap-2">
									<Check className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
									<span className="text-sm">{message}</span>
								</li>
							);
						})}
					</ul>
				</CardContent>
				<CardFooter>
					<Button
						variant={hasPro ? "default" : "default"}
						className="w-full"
						onClick={handleUpgrade}
						disabled={hasPro}
					>
						{hasPro ? (
							<>
								Current Plan
								<ArrowRight className="ml-2 h-4 w-4" />
							</>
						) : (
							<>
								Upgrade
								<ArrowRight className="ml-2 h-4 w-4" />
							</>
						)}
					</Button>
				</CardFooter>
			</Card>
		</div>
	);
}
