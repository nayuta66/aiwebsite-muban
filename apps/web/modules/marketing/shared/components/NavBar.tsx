"use client";
import { config } from "@config";
import { Link, useRouter as useI18nRouter, usePathname } from "@i18n/routing";
import { LocaleSwitch } from "@shared/components/LocaleSwitch";
import { Logo } from "@shared/components/Logo";
import { Portal } from "@shared/components/Portal";
import { Button } from "@ui/components/button";
import { Sheet, SheetContent, SheetTrigger } from "@ui/components/sheet";
import { cn } from "@ui/lib";
import Cookies from "js-cookie";
import { MenuIcon } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useDebounceCallback } from "usehooks-ts";
import { getUserFromClientCookies } from "../../../../app/utils/client-cookies";
import { useUserInfo } from "../../../../hooks/useUserInfo";

// import { analyticsService } from '@/services/analytics'
import { marqueeAdClosedAtom, marqueeAdHeightAtom } from "@/store/marqueeAd";
import { useAtomValue } from "jotai";
import {
	Bean,
	ChevronDown,
	Crown,
	Globe,
	LogOut,
	Music,
	User,
	X,
} from "lucide-react";
import { Avatar } from "./Avatar";

function ToolsDropdown({ toolsItems }: { toolsItems: any[] }) {
	const [isOpen, setIsOpen] = useState(false);
	const menuRef = useRef<HTMLDivElement>(null);
	const t = useTranslations();

	useEffect(() => {
		const handleClickOutside = (event: MouseEvent) => {
			if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
				setIsOpen(false);
			}
		};

		document.addEventListener("mousedown", handleClickOutside);
		return () => document.removeEventListener("mousedown", handleClickOutside);
	}, []);

	return (
		<div className="relative" ref={menuRef}>
			<button
				type="button"
				onClick={() => setIsOpen(!isOpen)}
				onMouseEnter={() => setIsOpen(true)}
				className="flex items-center gap-1 whitespace-nowrap px-3 py-2 font-medium text-foreground/80 text-sm transition-colors hover:text-foreground"
			>
				{t("menu.tools")}
				<ChevronDown
					className={cn(
						"h-3 w-3 transition-transform duration-200",
						isOpen && "rotate-180",
					)}
				/>
			</button>

			{isOpen && (
				<div
					className="fade-in-0 zoom-in-95 absolute top-full left-0 z-50 mt-1 w-80 origin-top-left animate-in rounded-lg border border-border/40 bg-black shadow-lg"
					onMouseLeave={() => setIsOpen(false)}
				>
					<div className="py-2">
						{toolsItems.map((item, index) => (
							<Link
								key={index}
								href={item.href}
								className="flex items-start gap-3 px-4 py-3 transition-colors duration-200 hover:bg-accent"
								onClick={() => setIsOpen(false)}
							>
								<span className="flex-shrink-0 text-lg">{item.icon}</span>
								<div className="flex-1">
									<div className="font-medium text-foreground text-sm">
										{item.label}
									</div>
									<div className="mt-0.5 text-muted-foreground text-xs">
										{item.description}
									</div>
								</div>
							</Link>
						))}
					</div>
				</div>
			)}
		</div>
	);
}

function UserMenu({ user, userInfoData }: any) {
	const [isOpen, setIsOpen] = useState(false);
	const [isMobile, setIsMobile] = useState(false);
	const [scrollPosition, setScrollPosition] = useState(0);
	const menuRef = useRef<HTMLDivElement>(null);
	const t = useTranslations();

	useEffect(() => {
		const checkMobile = () => {
			setIsMobile(window.innerWidth < 768);
		};
		checkMobile();
		window.addEventListener("resize", checkMobile);
		return () => window.removeEventListener("resize", checkMobile);
	}, []);

	useEffect(() => {
		const handleClickOutside = (event: MouseEvent) => {
			if (isMobile) return;
			if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
				handleClose();
			}
		};

		document.addEventListener("mousedown", handleClickOutside);
		return () => document.removeEventListener("mousedown", handleClickOutside);
	}, [isMobile]);

	// 移动端滚动锁定
	useEffect(() => {
		if (isOpen && isMobile) {
			const currentScrollY = window.scrollY;
			setScrollPosition(currentScrollY);
			document.body.style.position = "fixed";
			document.body.style.top = `-${currentScrollY}px`;
			document.body.style.left = "0";
			document.body.style.right = "0";
			document.body.style.overflow = "hidden";
		} else if (!isOpen && isMobile) {
			document.body.style.position = "";
			document.body.style.top = "";
			document.body.style.left = "";
			document.body.style.right = "";
			document.body.style.overflow = "";
			if (scrollPosition > 0) {
				window.scrollTo(0, scrollPosition);
			}
			setScrollPosition(0);
		}

		return () => {
			if (isMobile) {
				document.body.style.position = "";
				document.body.style.top = "";
				document.body.style.left = "";
				document.body.style.right = "";
				document.body.style.overflow = "";
			}
		};
	}, [isOpen, isMobile, scrollPosition]);

	const handleOpen = () => setIsOpen(true);
	const handleClose = () => setIsOpen(false);

	const handleLogout = () => {
		setIsOpen(false);
		Cookies.remove("oauth_avatar");
		Cookies.remove("oauth_email");
		Cookies.remove("oauth_id");
		window.location.href = "/";
	};

	return (
		<div className="relative" ref={menuRef}>
			<button
				type="button"
				onClick={handleOpen}
				className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full p-0 font-medium transition-all hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500/50 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 md:h-11 md:w-11"
			>
				<Avatar src={user.avatar} alt={user.email} size="full" />
			</button>

			{isOpen &&
				(() => {
					const content = (
						<>
							{/* 移动端遮罩层 */}
							{isMobile && (
								<button
									type="button"
									aria-label="Close menu"
									className="fixed inset-0 z-[9998] bg-black/50 backdrop-blur-sm md:hidden"
									onClick={handleClose}
								/>
							)}

							<div
								className={cn(
									"bg-gray-900/95 backdrop-blur-md",
									isMobile
										? "slide-in-from-bottom-full fixed right-0 left-0 z-[9999] animate-in rounded-t-3xl border-gray-600/50 border-t shadow-2xl duration-300"
										: "fade-in-0 zoom-in-95 absolute right-0 mt-2 w-72 origin-top-right animate-in rounded-lg border border-gray-600/50 shadow-lg md:w-80",
								)}
								style={
									isMobile
										? { bottom: "0px", position: "fixed", zIndex: 9999 }
										: undefined
								}
							>
								{/* 移动端拖拽指示器 */}
								{isMobile && (
									<div className="flex justify-center pt-3 pb-2">
										<div className="h-1 w-10 rounded-full bg-gray-600" />
									</div>
								)}

								{/* 移动端关闭按钮 */}
								{isMobile && (
									<div className="flex items-center justify-between px-4 pb-2">
										<h3 className="font-semibold text-lg text-white">
											{userInfoData?.username || user.email?.split("@")[0]}
										</h3>
										<button
											type="button"
											onClick={handleClose}
											className="rounded-full p-2 transition-colors hover:bg-gray-800/50"
										>
											<X className="h-5 w-5 text-gray-400" />
										</button>
									</div>
								)}

								{/* 用户信息区域 */}
								<div className="border-gray-700/50 border-b px-3 py-3 md:px-4 md:py-4">
									<div className="flex items-center space-x-4">
										<Avatar
											src={user.avatar}
											alt={user.email}
											size="lg"
											className="h-14 w-14"
										/>
										<div className="min-w-0 flex-1">
											{/* 用户名和会员标识 */}
											<div className="mb-2 flex items-center space-x-2">
												<span className="inline-flex items-center rounded-full bg-green-900/30 px-2.5 py-1 font-medium text-green-300 text-xs">
													{userInfoData?.username || user.email?.split("@")[0]}
												</span>
												<div
													className={`inline-flex items-center rounded-full px-2 py-1 font-medium text-xs ${
														userInfoData?.membership_level &&
														userInfoData.membership_level !== "free"
															? "bg-gradient-to-r from-yellow-400 to-yellow-600 text-white shadow-sm"
															: "bg-gray-800 text-gray-400"
													}`}
												>
													<Crown
														className={`mr-1 h-3 w-3 ${
															userInfoData?.membership_level &&
															userInfoData.membership_level !== "free"
																? "text-white"
																: "text-gray-400"
														}`}
													/>
													<span>VIP</span>
												</div>
											</div>
											<p className="truncate text-gray-400 text-sm">
												{user.email}
											</p>
										</div>
									</div>
								</div>

								{/* 菜单项 */}
								<Link href="/auth/login" onClick={handleClose}>
									<div className="flex cursor-pointer items-center space-x-2 px-3 py-3 text-gray-300 transition-colors hover:bg-gray-800/50 hover:text-white md:px-4">
										<User className="h-4 w-4" />
										<span className="font-medium text-sm">{t("home0922")}</span>
									</div>
								</Link>

								<Link
									href="/music-history"
									target="_blank"
									rel="noopener noreferrer"
									onClick={handleClose}
								>
									<div className="flex cursor-pointer items-center space-x-2 px-3 py-3 text-gray-300 transition-colors hover:bg-gray-800/50 hover:text-white md:px-4">
										<Music className="h-4 w-4" />
										<span className="font-medium text-sm">
											{t("historicalWorks0922")}
										</span>
									</div>
								</Link>

								{/* 积分展示 */}
								<div className="flex justify-center px-4 py-3">
									<div className="flex items-center space-x-2 rounded-xl border border-green-700/30 bg-gradient-to-r from-green-900/20 to-emerald-900/20 px-4 py-2.5">
										<Bean className="h-5 w-5 fill-current text-green-400" />
										<span className="font-bold text-green-400 text-lg">
											{userInfoData?.points?.toLocaleString() ?? 0}
										</span>
										<span className="font-medium text-green-300 text-sm">
											Points
										</span>
									</div>
								</div>

								{/* 退出登录 */}
								<div className="flex justify-center px-4 py-2">
									<button
										type="button"
										onClick={handleLogout}
										className="flex items-center space-x-2 rounded-lg px-3 py-1.5 text-gray-400 text-sm transition-colors hover:bg-gray-800/50 hover:text-gray-200"
									>
										<LogOut className="h-4 w-4" />
										<span>{t("logout0922")}</span>
									</button>
								</div>

								{/* 限时折扣 */}
								<div
									className={cn(
										"px-4",
										isMobile ? "pb-6 pb-safe-area-inset-bottom" : "pb-4",
									)}
								>
									<Link href="/pricing" onClick={handleClose}>
										<button
											type="button"
											className="mb-2 w-full transform rounded-xl bg-gradient-to-r from-orange-400 to-orange-500 px-6 py-4 font-medium text-base text-white shadow-lg transition-all duration-200 hover:scale-[1.02] hover:from-orange-500 hover:to-orange-600 hover:shadow-xl"
										>
											{t("g67o2026")}
										</button>
									</Link>
								</div>
							</div>
						</>
					);
					return isMobile ? <Portal>{content}</Portal> : content;
				})()}
		</div>
	);
}

export function NavBar({ hideLogo = false }: { hideLogo?: boolean }) {
	const t = useTranslations();
	const isAdClosed = useAtomValue(marqueeAdClosedAtom);
	const adHeight = useAtomValue(marqueeAdHeightAtom);

	const { userInfo } = useUserInfo();
	// Defer reading cookies until after mount to avoid SSR/CSR mismatch
	const [user, setUser] = useState<ReturnType<
		typeof getUserFromClientCookies
	> | null>(null);
	const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
	const pathname = usePathname();
	const [isTop, setIsTop] = useState(true);

	// For mobile flat locale switch
	const i18nRouter = useI18nRouter();
	const searchParams = useSearchParams();
	const currentLocale = useLocale();
	const { locales } = config.i18n;

	useEffect(() => {
		setUser(getUserFromClientCookies());
	}, []);

	const debouncedScrollHandler = useDebounceCallback(
		() => {
			setIsTop(window.scrollY <= 10);
		},
		150,
		{
			maxWait: 150,
		},
	);

	useEffect(() => {
		window.addEventListener("scroll", debouncedScrollHandler);
		debouncedScrollHandler();
		return () => {
			window.removeEventListener("scroll", debouncedScrollHandler);
		};
	}, [debouncedScrollHandler]);

	const handleScroll = useDebounceCallback(
		() => {
			const container = document.querySelector(".scroll-container");
			if (container) {
				setIsTop(container.scrollTop <= 10);
			}
		},
		150,
		{
			maxWait: 150,
		},
	);
	useEffect(() => {
		const container = document.querySelector(".scroll-container");
		if (container) {
			container.addEventListener("scroll", handleScroll);
			handleScroll();
			return () => {
				container.removeEventListener("scroll", handleScroll);
			};
		}
	}, [handleScroll]);

	useEffect(() => {
		setMobileMenuOpen(false);
	}, [pathname]);

	const menuItems: {
		label: string;
		href: string;
		isNew?: boolean;
	}[] = [
		{
			label: t("common.menu.pricing"),
			href: "/pricing",
		},
	];

	const firstMenuItems = [
		{
			label: t("createMusicBtn0914"),
			href: "/ai-generator",
		},
		{
			label: t("menu.vocalRemover"),
			href: "/vocal-remover",
		},
		{
			label: t("common.menu.pricing"),
			href: "/pricing",
		},
	];

	const toolsItems = [
		{
			label: t("menu.lyricsToSong"),
			description: t("menu.lyricsToSongDesc"),
			href: "/lyrics-to-song",
			icon: "🎤",
		},
		{
			label: t("menu.textToSong"),
			description: t("menu.textToSongDesc"),
			href: "/text-to-song",
			icon: "✍️",
		},
		{
			label: t("menu.audioToMidi"),
			description: t("menu.audioToMidiDesc"),
			href: "/audio-to-midi",
			icon: "🎹",
		},
	];

	const isMenuItemActive = (href: string) => pathname.startsWith(href);

	const handleLocaleChange = (locale: string) => {
		i18nRouter.push(
			{
				pathname,
				query: Object.fromEntries(searchParams.entries()),
			},
			{ locale },
		);
		i18nRouter.refresh();
		setMobileMenuOpen(false);
	};

	return (
		<nav
			className={`fixed left-0 z-40 w-full ${
				isTop
					? "shadow-none"
					: "bg-[rgba(13,17,22,0.8)] shadow-sm backdrop-blur-lg"
			} transition-all duration-200`}
			style={{
				paddingTop: isAdClosed ? "0px" : `${adHeight}px`,
			}}
			data-test="navigation"
		>
			<div className="mx-auto max-w-[16000px] px-6">
				<div
					className={
						"relative flex items-center justify-between gap-2 py-4 transition-[padding] duration-200 md:gap-6"
					}
				>
					{/* 左侧：Logo */}
					{hideLogo ? (
						<div className="min-w-[120px] flex-shrink-0 md:min-w-[180px]" />
					) : (
						<div className="flex flex-shrink-0 items-center">
							<Link
								href="/"
								className="block min-w-[120px] flex-shrink-0 hover:no-underline active:no-underline md:min-w-[180px]"
							>
								<Logo withLabel />
							</Link>
						</div>
					)}

					{/* 中间：桌面端导航菜单（居中） */}
					<div className="-translate-x-1/2 absolute left-1/2 hidden items-center justify-center gap-1 md:flex">
						{firstMenuItems.map((menuItem) => (
							<Link
								key={menuItem.href + menuItem.label}
								href={menuItem.href}
								className={cn(
									"block whitespace-nowrap px-3 py-2 font-medium text-foreground/80 text-sm transition-colors hover:text-foreground",
									isMenuItemActive(menuItem.href)
										? "font-bold text-foreground"
										: "",
								)}
							>
								{menuItem.label}
							</Link>
						))}
						<ToolsDropdown toolsItems={toolsItems} />
					</div>

					{/* 右侧：用户操作区域 */}
					<div className="flex flex-shrink-0 items-center gap-2 md:gap-3">
						<div className="hidden lg:flex">
							<LocaleSwitch buttonClassName="border-white/20 text-white hover:bg-white/10 hover:text-white" />
						</div>

						<Sheet
							open={mobileMenuOpen}
							onOpenChange={(open) => setMobileMenuOpen(open)}
						>
							<SheetTrigger asChild>
								<Button
									className="md:hidden"
									size="icon"
									variant="outline"
									aria-label="Menu"
								>
									<MenuIcon className="size-4" />
								</Button>
							</SheetTrigger>
							<SheetContent
								className="w-[250px] overflow-y-auto bg-gray-700"
								side="right"
							>
								<div className="flex flex-col items-start justify-center pb-20">
									{firstMenuItems.map((item) => (
										<Link
											key={item.href}
											href={item.href}
											className={cn(
												"block px-3 py-2 font-medium text-base text-foreground/80",
												isMenuItemActive(item.href)
													? "font-bold text-foreground"
													: "",
											)}
										>
											{item.label}
										</Link>
									))}

									<div className="w-full">
										<div className="px-3 py-2 font-semibold text-base text-foreground">
											{t("menu.tools")}
										</div>
										<div className="pl-6">
											{toolsItems.map((item) => (
												<Link
													key={item.href}
													href={item.href}
													className="block px-3 py-2 text-foreground/80 text-sm"
												>
													{item.label}
												</Link>
											))}
										</div>
									</div>

									{/* 历史作品（移动端菜单） */}
									<Link
										href="/music-history"
										target="_blank"
										rel="noopener noreferrer"
										className={cn(
											"block px-3 py-2 font-medium text-base text-foreground/80",
											isMenuItemActive("/music-history")
												? "font-bold text-foreground"
												: "",
										)}
									>
										{t("historicalWorks0922")}
									</Link>

									<Link
										key={user ? "dashboard" : "login"}
										href={user ? "/app" : "/auth/login"}
										className="block px-3 py-2 text-base"
										prefetch={!user}
									>
										{user ? t("common.menu.dashboard") : t("common.menu.login")}
									</Link>

									{/* 语言切换（移动端菜单 - 平铺展示） */}
									<div className="mt-2 w-full border-white/10 border-t px-3 py-2 pt-4">
										<div className="mb-3 flex items-center gap-2 text-white">
											<Globe className="h-4 w-4" />
											<span className="font-medium text-sm">Language</span>
										</div>
										<div className="flex flex-wrap gap-2">
											{Object.entries(locales)
												.filter(
													([locale]) =>
														locale !== "zh-CN" && locale !== "zh-HK",
												)
												.map(([locale, { label }]) => (
													<button
														key={locale}
														type="button"
														onClick={() => handleLocaleChange(locale)}
														className={cn(
															"rounded-lg px-3 py-1.5 text-sm transition-colors",
															currentLocale === locale
																? "bg-white/20 font-medium text-white"
																: "bg-white/10 text-white/80 hover:bg-white/20 hover:text-white",
														)}
													>
														{label}
													</button>
												))}
										</div>
									</div>
								</div>
							</SheetContent>
						</Sheet>

						{user ? (
							<>
								<Link
									key="pricing-logged-in"
									href="/pricing"
									className="hidden md:flex"
								>
									<span className="golden-btn">{t("g67o2026")}</span>
								</Link>
								<UserMenu user={user} userInfoData={userInfo} />
							</>
						) : (
							<Link key="start-free" href="/auth/login">
								<span className="golden-btn">{t("sfn2026")}</span>
							</Link>
						)}
						<style jsx>{`
              .golden-btn {
                display: flex;
                align-items: center;
                justify-content: center;
                height: 32px;
                padding: 0 16px;
                font-size: 12px;
                font-weight: 600;
                color: #1a1a1a;
                background: #fff990;
                border: none;
                border-radius: 9999px;
                cursor: pointer;
                transition: all 0.2s ease;
                box-shadow: 0 2px 8px rgba(255, 249, 144, 0.3);
                white-space: nowrap;
              }

              @media (min-width: 768px) {
                .golden-btn {
                  height: 36px;
                  padding: 0 24px;
                  font-size: 14px;
                }
              }

              .golden-btn:hover {
                background: #fffbb0;
                box-shadow: 0 4px 16px rgba(255, 249, 144, 0.5);
                transform: translateY(-1px);
              }
            `}</style>
					</div>
				</div>
			</div>
		</nav>
	);
}
