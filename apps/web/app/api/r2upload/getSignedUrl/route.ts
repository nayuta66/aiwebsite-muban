import { PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { type NextRequest, NextResponse } from "next/server";
import {
	type FileCategory,
	MAX_FILE_SIZE,
	buildFilePath,
	buildFileUrl,
	createR2Client,
	getBucketName,
	resolveCategory,
} from "../lib/shared";

export const runtime = "nodejs";

const CORS_HEADERS = {
	"Access-Control-Allow-Origin": "*",
	"Access-Control-Allow-Methods": "GET, POST, OPTIONS",
	"Access-Control-Allow-Headers": "Content-Type, Authorization",
};

interface SignedUrlRequest {
	filename: string;
	fileType: string;
	fileSize: number;
	category?: FileCategory;
}

function jsonResponse(data: unknown, status = 200) {
	return NextResponse.json(data, {
		status,
		headers: CORS_HEADERS,
	});
}

export async function OPTIONS() {
	return new NextResponse(null, {
		status: 204,
		headers: CORS_HEADERS,
	});
}

export async function POST(request: NextRequest) {
	try {
		const body = (await request.json()) as SignedUrlRequest;
		const { filename, fileType, fileSize, category } = body;

		if (!filename || !fileType || !fileSize) {
			return jsonResponse(
				{
					code: 400,
					msg: "Missing required fields: filename, fileType, fileSize",
				},
				400,
			);
		}

		if (fileSize > MAX_FILE_SIZE) {
			return jsonResponse(
				{
					code: 400,
					msg: "File size exceeds 20MB limit",
				},
				400,
			);
		}

		const actualCategory = resolveCategory(fileType, category);
		const filePath = buildFilePath(actualCategory, filename);

		const client = createR2Client();
		const command = new PutObjectCommand({
			Bucket: getBucketName(),
			Key: filePath,
			ContentType: fileType,
			CacheControl: "public, max-age=31536000",
		});

		const signedUrl = await getSignedUrl(client, command, {
			expiresIn: 15 * 60,
		});

		return jsonResponse({
			code: 200,
			msg: "Signed URL generated successfully",
			data: {
				signedUrl,
				fileUrl: buildFileUrl(filePath),
				filePath,
				category: actualCategory,
			},
		});
	} catch (error) {
		console.error("Failed to generate R2 signed URL:", error);
		return jsonResponse(
			{
				code: 500,
				msg: "Failed to generate signed URL",
			},
			500,
		);
	}
}
