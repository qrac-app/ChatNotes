import type { JSX } from "react";
import { NotificationTemplate } from "./notification-template";
import {
	EMAIL_TEMPLATE_VALUES,
	type EmailTemplate,
	type TemplateDataMap,
} from "./types";
import { VerifyEmailTemplate } from "./verify-email-template";
import { WelcomeTemplate } from "./welcome-template";

// Step 4: Map templates to components
export const EmailTemplateMap: {
	[K in EmailTemplate]: (data: TemplateDataMap[K]) => JSX.Element;
} = {
	[EMAIL_TEMPLATE_VALUES.WELCOME]: WelcomeTemplate,
	[EMAIL_TEMPLATE_VALUES.NOTIFICATION]: NotificationTemplate,
	[EMAIL_TEMPLATE_VALUES.VERIFY_EMAIL]: VerifyEmailTemplate,
};

export { WelcomeTemplate, NotificationTemplate, VerifyEmailTemplate };
export { EMAIL_TEMPLATE_VALUES, type EmailTemplate };
