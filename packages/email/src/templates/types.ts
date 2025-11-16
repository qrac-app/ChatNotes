// Step 1: Import types
import type { NotificationTemplateProps } from "./notification-template";
import type { VerifyEmailTemplateProps } from "./verify-email-template";
import type { WelcomeTemplateProps } from "./welcome-template";

// Step 2: Define template enum
export const EMAIL_TEMPLATE_VALUES = {
	WELCOME: "WELCOME",
	NOTIFICATION: "NOTIFICATION",
	VERIFY_EMAIL: "VERIFY_EMAIL",
} as const;

export type EmailTemplate =
	(typeof EMAIL_TEMPLATE_VALUES)[keyof typeof EMAIL_TEMPLATE_VALUES];

// export enum EmailTemplateEnum {
//   WELCOME = 'WELCOME',
//   INVITATION = 'INVITATION',
//   NOTIFICATION = 'NOTIFICATION',
// }

// Step 3: Map templates to data types
export type TemplateDataMap = {
	[EMAIL_TEMPLATE_VALUES.VERIFY_EMAIL]: VerifyEmailTemplateProps;
	[EMAIL_TEMPLATE_VALUES.WELCOME]: WelcomeTemplateProps;
	[EMAIL_TEMPLATE_VALUES.NOTIFICATION]: NotificationTemplateProps;
};
