import { redirect } from "@i18n/routing";
import { currentUser } from "@saas/auth/lib/current-user";
import { ChangeTeamNameForm } from "@saas/settings/components/ChangeTeamNameForm";
import { DeleteTeamForm } from "@saas/settings/components/DeleteTeamForm";
import { TeamAvatarForm } from "@saas/settings/components/TeamAvatarForm";
import { getLocale, getTranslations } from "next-intl/server";
import { buildCanonicalUrl } from "@/lib/canonical";
export async function generateMetadata({
	params,
}: {
	params: { locale: string };
}) {
	const t = await getTranslations();

	return {
		title: t("settings.team.title"),
		alternates: {
			canonical: buildCanonicalUrl(params.locale, "/app/settings/team/general"),
		},
	};
}

export default async function TeamSettingsPage() {
	const locale = await getLocale();
	const { team } = await currentUser();

	if (!team) {
		return redirect({ href: "/app", locale });
	}

	return (
		<div className="grid grid-cols-1 gap-6">
			<TeamAvatarForm />
			<ChangeTeamNameForm initialValue={team.name} teamId={team.id} />
			<DeleteTeamForm teamId={team.id} />
		</div>
	);
}
