/**
 * R2存储上传工具
 * 使用站内API获取预签名URL进行文件上传
 */

// 上传配置选项
export interface UploadOptions {
	// 文件分类
	category?: "image" | "video" | "music" | "other";
	// 是否启用调试日志
	enableLogging?: boolean;
}

// 预签名URL请求参数
interface SignedUrlRequest {
	filename: string;
	fileType: string;
	fileSize: number;
	category?: string;
}

// 预签名URL响应数据
interface SignedUrlResponse {
	code: number;
	msg: string;
	data: {
		signedUrl: string;
		fileUrl: string;
		filePath: string;
		category: string;
	};
}

interface DirectUploadResponse {
	code: number;
	msg: string;
	data: {
		fileUrl: string;
		filePath: string;
		category: string;
	};
}

/**
 * 获取文件分类
 */
function getFileCategory(mimeType: string): string {
	if (mimeType.startsWith("image/")) return "image";
	if (mimeType.startsWith("video/")) return "video";
	if (mimeType.startsWith("audio/")) return "music";
	return "other";
}

/**
 * 上传文件到R2存储
 * @param file 要上传的文件
 * @param options 上传配置
 * @returns 文件URL
 */
export async function uploadFileToR2(
	file: File,
	options: UploadOptions = {},
): Promise<string> {
	const { category, enableLogging = true } = options;

	try {
		// 检查文件大小限制 (20MB)
		const MAX_FILE_SIZE = 20 * 1024 * 1024; // 20MB
		if (file.size > MAX_FILE_SIZE) {
			throw new Error(
				`文件大小超过限制。当前: ${(file.size / 1024 / 1024).toFixed(1)}MB，最大允许: ${MAX_FILE_SIZE / 1024 / 1024}MB`,
			);
		}

		// 确定文件分类
		const fileCategory = category || getFileCategory(file.type);

		if (enableLogging) {
			console.log("开始R2上传流程...", {
				filename: file.name,
				fileType: file.type,
				fileSize: file.size,
				fileSizeMB: `${(file.size / 1024 / 1024).toFixed(1)}MB`,
				category: fileCategory,
			});
		}

		// 第一步：获取预签名URL
		const requestData: SignedUrlRequest = {
			filename: file.name,
			fileType: file.type,
			fileSize: file.size,
			category: fileCategory,
		};

		try {
			const signedUrlResponse = await fetch("/api/r2upload/getSignedUrl", {
				method: "POST",
				headers: {
					"Content-Type": "application/json",
				},
				body: JSON.stringify(requestData),
			});

			const signedUrlResult: SignedUrlResponse = await signedUrlResponse.json();

			if (signedUrlResult.code !== 200) {
				if (signedUrlResponse.status === 400) {
					throw new Error(
						`文件上传失败: ${signedUrlResult.msg || "文件可能超过大小限制或格式不支持"}`,
					);
				}
				throw new Error(signedUrlResult.msg || "获取预签名URL失败");
			}

			const { signedUrl, fileUrl } = signedUrlResult.data;

			if (enableLogging) {
				console.log("直接上传到R2...");
			}

			const uploadResponse = await fetch(signedUrl, {
				method: "PUT",
				body: file,
				headers: {
					"Content-Type": file.type,
				},
			});

			if (!uploadResponse.ok) {
				throw new Error(
					`上传失败: ${uploadResponse.status} ${uploadResponse.statusText}`,
				);
			}

			if (enableLogging) {
				console.log("文件上传成功", { fileUrl, mode: "signed-url" });
			}

			return fileUrl;
		} catch (signedUploadError) {
			if (enableLogging) {
				console.warn("预签名上传失败，回退到服务端直传", signedUploadError);
			}

			const formData = new FormData();
			formData.append("file", file);
			formData.append("category", fileCategory);

			const directUploadResponse = await fetch("/api/r2upload/upload", {
				method: "POST",
				body: formData,
			});

			const directUploadResult: DirectUploadResponse =
				await directUploadResponse.json();

			if (!directUploadResponse.ok || directUploadResult.code !== 200) {
				throw new Error(directUploadResult.msg || "服务端上传失败");
			}

			if (enableLogging) {
				console.log("文件上传成功", {
					fileUrl: directUploadResult.data.fileUrl,
					mode: "server-upload",
				});
			}

			return directUploadResult.data.fileUrl;
		}
	} catch (error) {
		if (enableLogging) {
			console.error("R2上传失败:", error);
		}
		throw error;
	}
}
