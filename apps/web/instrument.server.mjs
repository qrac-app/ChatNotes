import * as Sentry from "@sentry/tanstackstart-react";

Sentry.init({
	dsn: "https://5c9d92728f76591f8f174e45e8d5a92c@o4509397991161856.ingest.de.sentry.io/4510365257826384",

	// Setting this option to true will send default PII data to Sentry.
	// For example, automatic IP address collection on events
	sendDefaultPii: true,
});
