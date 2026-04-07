import { google } from "googleapis";
import { Readable } from "stream";

function getAuth() {
  const keyJson = process.env.GOOGLE_SERVICE_ACCOUNT_KEY;
  if (!keyJson) throw new Error("GOOGLE_SERVICE_ACCOUNT_KEY is not set");

  const credentials = JSON.parse(keyJson);
  return new google.auth.GoogleAuth({
    credentials,
    scopes: ["https://www.googleapis.com/auth/drive"],
  });
}

export async function getDriveClient() {
  const auth = getAuth();
  return google.drive({ version: "v3", auth });
}

/**
 * Ensure a folder exists at path segments under the root folder.
 * Creates any missing folders and returns the final folder ID.
 */
export async function ensureFolderPath(pathSegments: string[]): Promise<string> {
  const drive = await getDriveClient();
  const rootFolderId = process.env.GOOGLE_DRIVE_FOLDER_ID!;
  let parentId = rootFolderId;

  for (const segment of pathSegments) {
    // Check if folder already exists
    const res = await drive.files.list({
      q: `name = '${segment.replace(/'/g, "\\'")}' and mimeType = 'application/vnd.google-apps.folder' and '${parentId}' in parents and trashed = false`,
      fields: "files(id, name)",
      spaces: "drive",
    });

    if (res.data.files && res.data.files.length > 0) {
      parentId = res.data.files[0].id!;
    } else {
      // Create the folder
      const folder = await drive.files.create({
        requestBody: {
          name: segment,
          mimeType: "application/vnd.google-apps.folder",
          parents: [parentId],
        },
        fields: "id",
      });
      parentId = folder.data.id!;
    }
  }

  return parentId;
}

export interface UploadResult {
  fileId: string;
  fileUrl: string;
  fileName: string;
}

/**
 * Upload a file to Google Drive at:
 * /Invoices/{YEAR}/{MONTH}/{DEPARTMENT}/{requestId}_{payeeName}.ext
 */
export async function uploadInvoice(
  fileBuffer: Buffer,
  originalFileName: string,
  mimeType: string,
  requestId: string,
  payeeName: string,
  department: string
): Promise<UploadResult> {
  const now = new Date();
  const year = now.getFullYear().toString();
  const month = now.toLocaleString("en-US", { month: "long" }).toUpperCase();

  const safeName = payeeName.replace(/[^a-zA-Z0-9_\-]/g, "_");
  const ext = originalFileName.split(".").pop();
  const fileName = `${requestId}_${safeName}.${ext}`;

  const folderId = await ensureFolderPath(["Invoices", year, month, department]);

  const drive = await getDriveClient();
  const stream = Readable.from(fileBuffer);

  const res = await drive.files.create({
    requestBody: {
      name: fileName,
      parents: [folderId],
    },
    media: {
      mimeType,
      body: stream,
    },
    fields: "id, webViewLink",
  });

  // Make file readable by anyone with the link
  await drive.permissions.create({
    fileId: res.data.id!,
    requestBody: {
      role: "reader",
      type: "anyone",
    },
  });

  return {
    fileId: res.data.id!,
    fileUrl: res.data.webViewLink!,
    fileName,
  };
}

export async function getFileDownloadUrl(fileId: string): Promise<string> {
  return `https://drive.google.com/uc?export=download&id=${fileId}`;
}
