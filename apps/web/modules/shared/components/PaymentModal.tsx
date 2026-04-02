import PricingSection from "@/[locale]/(marketing)/(home)/components/PricingSection";
import { X } from "lucide-react";
import { useTranslations } from "next-intl";
// import PricingSection from '../../(home)/components/PricingSection'

interface Props {
	onClose: () => void;
	title?: string;
	message?: string;
}

export default function PaymentModal({ onClose, title, message }: Props) {
	const t = useTranslations();

	return (
		<div
			className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm md:p-4"
			onClick={onClose}
			onKeyDown={(e) => {
				if (e.key === "Enter" || e.key === " ") {
					onClose();
				}
			}}
		>
			<div
				className="relative flex h-full w-full transform flex-col overflow-hidden rounded-none border-0 bg-gray-800/90 transition-all md:h-auto md:max-h-[90vh] md:max-w-[1200px] md:rounded-2xl md:border md:border-gray-700/50"
				onClick={(e) => e.stopPropagation()}
				onKeyDown={(e) => e.stopPropagation()}
			>
				{/* 标题和关闭按钮容器 - 固定在顶部 */}
				<div className="relative z-10 flex items-center justify-center border-gray-700/30 border-b bg-gray-800/95 px-1 pt-2 md:p-2 md:pt-2">
					<p className="font-bold text-white text-xl md:text-2xl">
						{title || t("unlockDownload")}
					</p>
					<button
						type="button"
						onClick={onClose}
						className="absolute right-1 text-gray-400 transition-colors hover:text-white md:right-2"
						aria-label="Close"
					>
						<X className="h-5 w-5 md:h-6 md:w-6" />
					</button>
				</div>
				{/* 内容区域 - 可滚动 */}
				<div className="flex-1 overflow-y-auto p-4 pt-4 pb-2 md:p-2">
					<div className="mx-auto">
						<div className="flex w-full items-center justify-center text-center">
							<span className="text-red-500">
								{message || t("notSubscriber")}
							</span>
						</div>

						<div className="mt-0 md:mt-0">
							<PricingSection
								needTitle={false}
								hideFreePlan
								compactDesktop
								brandPalette
								className="leading-none"
							/>
						</div>
					</div>
				</div>
			</div>
		</div>
	);
}
