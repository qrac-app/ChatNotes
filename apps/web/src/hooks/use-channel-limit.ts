import { api } from "@tanstack-convex-hackaton/backend/convex/_generated/api";
import { useCustomer } from "autumn-js/react";
import { useQuery } from "convex/react";
import { useMemo } from "react";

const CHANNEL_FEATURE_ID = "max_channels_for_users";

export interface ChannelLimitResult {
	canCreate: boolean;
	currentCount: number;
	limit: number | null;
	needsUpgrade: boolean;
	isLoading: boolean;
}

/**
 * Hook to check if user can create more channels based on their plan
 * Uses Autumn to check feature limits
 */
export function useChannelLimit(): ChannelLimitResult {
	const { check, isLoading: customerLoading } = useCustomer();
	const groups = useQuery(api.groups.list);

	const checkResult = useMemo(() => {
		if (customerLoading || !check) {
			return null;
		}

		try {
			const result = check({ featureId: CHANNEL_FEATURE_ID });
			return result.data;
		} catch (error) {
			return null;
		}
	}, [check, customerLoading]);

	const isLoading = customerLoading || groups === undefined;

	// If check result is not available, assume they can create (fallback)
	if (!checkResult) {
		return {
			canCreate: true,
			currentCount: groups?.length ?? 0,
			limit: null,
			needsUpgrade: false,
			isLoading,
		};
	}

	// Check if user has unlimited access
	const hasUnlimited = checkResult.unlimited === true;

	// Use Autumn's usage tracking if available, otherwise fallback to groups count
	const currentCount = checkResult.usage ?? groups?.length ?? 0;

	// Calculate limit from available fields (usage_limit, balance, or included_usage)
	const limit =
		checkResult.usage_limit ??
		checkResult.balance ??
		checkResult.included_usage ??
		null;

	// Use allowed as primary source of truth
	const canCreate = checkResult.allowed || hasUnlimited;

	// Determine if upgrade is needed
	const needsUpgrade = !canCreate && !hasUnlimited;

	return {
		canCreate,
		currentCount,
		limit,
		needsUpgrade,
		isLoading,
	};
}
