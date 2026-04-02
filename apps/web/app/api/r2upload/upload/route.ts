import { type NextRequest, NextResponse } from "next/server";
import {
	type FileCategory,
	MAX_FILE_SIZE,
	uploadFileBufferToR2,
} from "../lib/shared";

export const runtime = "nodejs";

const CORS_HEADERS = {
	"Access-Control-Allow-Origin": "*",
	"Access-Control-Allow-Methods": "POST, OPTIONS",
	"Access-Control-Allow-Headers": "Content-Type, Authorization",
};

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
		const formData = await request.formData();
		const file = formData.get("file");
		const categoryValue = formData.get("category");
		const category =
			typeof categoryValue === "string"
				? (categoryValue as FileCategory)
				: undefined;

		if (!(file instanceof File)) {
			return jsonResponse(
				{
					code: 400,
					msg: "Missing uploaded file",
				},
				400,
			);
		}

		if (!file.type) {
			return jsonResponse(
				{
					code: 400,
					msg: "Missing file type",
				},
				400,
			);
		}

		if (file.size > MAX_FILE_SIZE) {
			return jsonResponse(
				{
					code: 400,
					msg: "File size exceeds 20MB limit",
				},
				400,
			);
		}

		const uploadResult = await uploadFileBufferToR2({
			body: Buffer.from(await file.arrayBuffer()),
			filename: file.name,
			fileType: file.type,
			category,
		});

		return jsonResponse({
			code: 200,
			msg: "File uploaded successfully",
			data: uploadResult,
		});
	} catch (error) {
		console.error("Failed to upload file to R2:", error);
		return jsonResponse(
			{
				code: 500,
				msg:
					error instanceof Error
						? error.message
						: "Failed to upload file to R2",
			},
			500,
		);
	}
}
