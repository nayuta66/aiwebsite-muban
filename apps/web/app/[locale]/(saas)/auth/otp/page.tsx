import { OtpForm } from "@saas/auth/components/OtpForm";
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
		title: t("auth.verifyOtp.title"),
		alternates: {
			canonical: buildCanonicalUrl(params.locale, "/auth/otp"),
		},
	};
}

export default function OtpPage() {
	return <OtpForm />;
}
