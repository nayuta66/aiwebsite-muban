import { SignupForm } from "@saas/auth/components/SignupForm";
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
		title: t("auth.signup.title"),
		alternates: {
			canonical: buildCanonicalUrl(params.locale, "/auth/signup"),
		},
	};
}

export default function SignupPage() {
	return <SignupForm />;
}
