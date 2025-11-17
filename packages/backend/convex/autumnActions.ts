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
		const checkResult = await autumn.check(ctx, {
			featureId: args.featureId,
		});

		if (!checkResult.data) {
			throw new Error("Error checking channel limit");
		}

		return {
			allowed: checkResult.data.allowed ?? false,
			unlimited: checkResult.data.unlimited ?? false,
			data: checkResult.data,
		};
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
		const trackResult = await autumn.track(ctx, {
			featureId: args.featureId,
			value: args.value ?? 1,
		});

		return trackResult;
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
