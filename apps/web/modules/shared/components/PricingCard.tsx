"use client";
import CryptoPaymentModal from "@/[locale]/(marketing)/(home)/components/CryptoPaymentModal";
import { getUserFromClientCookies } from "@/utils/client-cookies";
import { useRouter } from "@shared/hooks/router";
import Cookies from "js-cookie";
//
import { CheckCircle, type LucideIcon, XCircle } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { isInPaymentBetaWhitelist } from "../../../constants";
import DailyOfferBadge from "./DailyOfferBadge";
import PaymentMethodModal from "./PaymentMethodModal";
import PaymentMethodModalBeta from "./PaymentMethodModal-beta";

export interface PlanFeatures {
	level: number;
	title: string;
	IconComponent: LucideIcon;
	price: string;
	originalPrice?: string;
	credits: string;
	saveText?: string;
	description?: string;
	features: string[];
	popularBadge?: string;
	disabledFeatures?: string[];
	isPopular?: boolean;
	buttonText?: string;
	buttonVariant?: "dark" | "light";
	disabled?: boolean;
	className?: string;
	isYearly?: boolean;
	discountPercent?: number;
}

interface PricingCardProps extends PlanFeatures {
	compact?: boolean;
	brandPalette?: boolean;
}

const PricingCard: React.FC<PricingCardProps> = ({
	isYearly,
	level,
	title,
	IconComponent,
	price,
	originalPrice,
	discountPercent,
	description,
	features,
	disabledFeatures = [],
	isPopular = false,
	buttonText,
	buttonVariant = "dark",
	disabled = false,
	className,
	compact = false,
	brandPalette = false,
}) => {
	const t = useTranslations();
	const [showPaymentMethodModal, setShowPaymentMethodModal] = useState(false);
	const [showCryptoModal, setShowCryptoModal] = useState(false);

	const router = useRouter();
	const user = getUserFromClientCookies();
	const isWhiteListUser = isInPaymentBetaWhitelist(user?.email);
	const resolvedButtonText =
		buttonText ?? t("colorEnhancePricing.subscribeNowFallback");

	const handleClick = async () => {
		const oauth_email = Cookies.get("oauth_email");

		if (!oauth_email) {
			router.push("/auth/login");
			return;
		}

		if (level === 0) {
			router.push("/");
			return;
		}

		setShowPaymentMethodModal(true);
	};

	return (
		<>
			{isWhiteListUser ? (
				<PaymentMethodModalBeta
					isOpen={showPaymentMethodModal}
					onClose={() => setShowPaymentMethodModal(false)}
					level={level}
					isYearly={!!isYearly}
				/>
			) : (
				<PaymentMethodModal
					isOpen={showPaymentMethodModal}
					onClose={() => setShowPaymentMethodModal(false)}
					level={level}
					isYearly={!!isYearly}
				/>
			)}

			{/* Crypto Payment Modal */}
			<CryptoPaymentModal
				isOpen={showCryptoModal}
				onClose={() => setShowCryptoModal(false)}
				title={title}
				IconComponent={IconComponent}
				price={price}
			/>

			<div
				className={`${className} relative flex h-full flex-col border transition-all duration-300 ${
					compact ? "rounded-xl p-3 md:p-4" : "rounded-3xl p-6"
				} ${
					isPopular
						? brandPalette
							? "scale-[1.01] border-[#d5ffe8]/45 bg-gradient-to-b from-[#2a3323] to-[#1a1a1a] shadow-[#d5ffe8]/10 shadow-xl"
							: "scale-105 border-pink-500/40 bg-gradient-to-b from-purple-900/20 to-pink-500/20 shadow-2xl shadow-purple-500/20"
						: brandPalette
							? "border-[#2a2f22] bg-[#1a1a1a] hover:bg-[#20241d]"
							: "border-gray-800 bg-[#121218] hover:bg-[#18181f]"
				} ${
					disabled
						? "pointer-events-none z-10 cursor-not-allowed opacity-50"
						: ""
				} ${isPopular ? "z-20" : "z-10"}`}
			>
				{/* {saveText && (
          <span className="absolute top-4 left-4 text-green-400 text-sm font-medium">
            {saveText}
          </span>
        )} */}
				{isPopular && (
					<DailyOfferBadge
						credits={isYearly ? 800 : 300}
						className={`absolute right-2 ${compact ? "top-0.5" : "top-0"}`}
					/>
				)}

				<div
					className={`text-center ${compact ? "mb-3" : "mb-6"} ${
						isPopular ? "relative" : ""
					}`}
				>
					{isPopular && (
						<div
							className={`-z-10 absolute opacity-40 blur-xl ${
								compact ? "-inset-4 -top-6" : "-inset-6 -top-8"
							} ${
								brandPalette
									? "bg-gradient-to-b from-[#eff2b2]/20 to-[#d5ffe8]/15"
									: "bg-gradient-to-b from-purple-500/30 to-pink-500/20"
							}`}
						/>
					)}
					<div
						className={`mb-2 flex items-center justify-center gap-2 ${
							compact ? "mt-6" : "mt-10"
						}`}
					>
						<IconComponent
							className={`${compact ? "h-4 w-4" : "h-6 w-6"} ${
								brandPalette
									? "text-[#d5ffe8]"
									: isPopular
										? "text-pink-400"
										: "text-purple-400"
							}`}
						/>
						<h3
							className={`${compact ? "text-base" : "text-xl"} font-semibold ${
								brandPalette
									? "text-[#eff2b2]"
									: isPopular
										? "text-pink-400"
										: "text-purple-400"
							}`}
						>
							{title}
						</h3>
					</div>
					{/* <p className="text-gray-300 mb-4 font-medium">{credits}</p> */}

					{/* Price display with original price and discount */}
					<div className="mb-2 flex flex-col items-center justify-center">
						{originalPrice && (
							<div className="mb-1 flex items-center justify-center gap-2">
								<span
									className={`text-sm line-through ${
										brandPalette ? "text-[#d5ffe8]/40" : "text-gray-500"
									}`}
								>
									{originalPrice}
								</span>
								{discountPercent && (
									<span
										className={`rounded-full px-2 py-0.5 text-xs ${
											brandPalette
												? "bg-[#39a561]/20 text-[#b8f2ca]"
												: "bg-green-500/20 text-green-400"
										}`}
									>
										-{discountPercent}%
									</span>
								)}
							</div>
						)}
						<h4
							className={`${compact ? "text-lg md:text-xl" : "text-2xl"} font-bold ${
								brandPalette
									? "text-[#eff2b2]"
									: isPopular
										? "text-purple-500"
										: "text-white"
							}`}
						>
							{price}
						</h4>
						{description && (
							<p
								className={`text-center font-semibold text-xs transition-all ${
									compact
										? "mt-1.5 rounded-full px-2.5 py-0.5 text-[11px] md:text-xs"
										: "mt-2 rounded-full px-3 py-1 md:text-sm"
								} ${
									brandPalette
										? "border border-[#2a2f22] bg-[linear-gradient(135deg,rgba(239,242,178,0.14),rgba(213,255,232,0.12))] text-[#d5ffe8]"
										: isPopular
											? "bg-gradient-to-r from-purple-500/30 to-pink-500/30 text-white shadow-lg shadow-pink-500/30"
											: "border border-purple-500/40 bg-white/10 text-purple-200"
								}`}
							>
								{description}
							</p>
						)}
					</div>

					{!disabled && (
						<button
							type="button"
							onClick={handleClick}
							className={`relative w-full overflow-visible rounded-lg font-medium transition-all duration-300 ${
								compact ? "px-2.5 py-2 text-xs md:text-sm" : "px-4 py-3"
							} ${
								brandPalette
									? "bg-[#fff990] text-[#0E151F] shadow-[#fff990]/20 shadow-lg hover:opacity-90"
									: isPopular
										? "bg-gradient-to-r from-purple-500 to-pink-500 text-white shadow-lg shadow-pink-500/30 hover:opacity-90"
										: buttonVariant === "dark"
											? "bg-gray-800 text-white hover:bg-gray-700"
											: "bg-purple-600 text-white hover:bg-purple-700"
							}`}
						>
							{/* 圣诞帽装饰 */}
							<img
								src="https://aimakesong.x2one.us/aimakesong-imgs/christmas-hat.webp"
								alt=""
								className="-top-[9px] -left-[10px] pointer-events-none absolute h-[30px]"
								style={{
									filter: "drop-shadow(0 2px 1px rgba(0, 0, 0, 0.25))",
								}}
							/>
							{resolvedButtonText}
						</button>
					)}
				</div>

				<div className={compact ? "space-y-2" : "space-y-4"}>
					{features.map((feature, index) => (
						<div
							key={index}
							className={
								compact ? "flex items-center gap-2" : "flex items-center gap-3"
							}
						>
							<CheckCircle
								className={`${compact ? "h-3.5 w-3.5" : "h-5 w-5"} shrink-0 ${
									brandPalette
										? "text-[#d5ffe8]"
										: isPopular
											? "text-pink-400"
											: "text-purple-400"
								}`}
							/>
							<span
								className={`${compact ? "text-xs md:text-sm" : ""} ${
									brandPalette
										? "text-[#f3f7ef]/90"
										: isPopular
											? "text-white"
											: "text-gray-300"
								}`}
							>
								{feature}
							</span>
						</div>
					))}

					{disabledFeatures?.map((feature, index) => (
						<div
							key={index}
							className={
								compact ? "flex items-center gap-2" : "flex items-center gap-3"
							}
						>
							<XCircle
								className={`${compact ? "h-3.5 w-3.5" : "h-5 w-5"} shrink-0 text-red-400`}
							/>
							<span
								className={`${compact ? "text-xs md:text-sm" : ""} ${
									brandPalette ? "text-[#d5ffe8]/35" : "text-gray-500"
								}`}
							>
								{feature}
							</span>
						</div>
					))}
				</div>
			</div>
		</>
	);
};

export default PricingCard;
