import { v } from "convex/values";
import { internalAction } from "./_generated/server";
import { autumn } from "./autumn";

/**
 * Internal action to check feature limits using Autumn
 * This is needed because Autumn uses fetch() which is only allowed in actions
 */
export const checkFeature = internalAction({
	args: {
		featureId: v.string(),
	},
	handler: async (ctx, args) => {
		try {
			const checkResult = await autumn.check(ctx, {
				featureId: args.featureId,
			});

			if (!checkResult.data) {
				console.error("[checkFeature] No data in check result", {
					featureId: args.featureId,
					checkResult,
				});
				throw new Error(
					"Error checking channel limit: No data returned from Autumn",
				);
			}

			return {
				allowed: checkResult.data.allowed ?? false,
				unlimited: checkResult.data.unlimited ?? false,
				data: checkResult.data,
			};
		} catch (error) {
			console.error("[checkFeature] Failed to check feature", {
				featureId: args.featureId,
				error: error instanceof Error ? error.message : String(error),
				stack: error instanceof Error ? error.stack : undefined,
			});
			throw new Error(
				`Failed to check channel limit: ${error instanceof Error ? error.message : "Unknown error"}`,
			);
		}
	},
});

/**
 * Internal action to track feature usage using Autumn
 * This decrements the balance/credits for a feature
 */
export const trackFeatureUsage = internalAction({
	args: {
		featureId: v.string(),
		value: v.optional(v.number()),
	},
	handler: async (ctx, args) => {
		try {
			const trackResult = await autumn.track(ctx, {
				featureId: args.featureId,
				value: args.value ?? 1,
			});

			return trackResult;
		} catch (error) {
			console.error("[trackFeatureUsage] Failed to track usage", {
				featureId: args.featureId,
				value: args.value,
				error: error instanceof Error ? error.message : String(error),
			});
			throw error;
		}
	},
});

/**
 * Internal action to cancel feature usage using Autumn
 * This increments the balance/credits for a feature (refund)
 * Uses track with a negative value to refund credits
 */
export const cancelFeatureUsage = internalAction({
	args: {
		featureId: v.string(),
		value: v.optional(v.number()),
	},
	handler: async (ctx, args) => {
		// Use track with negative value to refund credits
		const cancelResult = await autumn.track(ctx, {
			featureId: args.featureId,
			value: -(args.value ?? 1), // Negative value to refund
		});

		return cancelResult;
	},
});
