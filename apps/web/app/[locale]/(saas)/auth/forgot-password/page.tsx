import { ForgotPasswordForm } from "@saas/auth/components/ForgotPasswordForm";
import { getTranslations } from "next-intl/server";
import { buildCanonicalUrl } from "@/lib/canonical";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function generateMetadata({
	params,
}: {
	params: { locale: string };
}) {
	const t = await getTranslations();

	return {
		title: t("auth.forgotPassword.title"),
		alternates: {
			canonical: buildCanonicalUrl(params.locale, "/auth/forgot-password"),
		},
	};
}

export default function ForgotPasswordPage() {
	return <ForgotPasswordForm />;
}
