import { getRequestConfig } from "next-intl/server";

import { defaultLocale, loadMessages } from "@/server/i18n";

export default getRequestConfig(async () => ({
  locale: defaultLocale,
  messages: loadMessages(defaultLocale),
}));
