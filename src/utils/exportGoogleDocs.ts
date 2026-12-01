import type { ExportOptions, MedicalRecord } from '../types/record';
import { prepareExportRecord } from './clinical';
import { buildExportFileName, buildRecordDocxBlob } from './exportDocx';

interface GoogleTokenResponse {
  access_token?: string;
  error?: string;
  error_description?: string;
  expires_in?: number;
  scope?: string;
}

interface GoogleTokenError {
  type?: string;
  message?: string;
}

interface GoogleTokenClientConfig {
  client_id: string;
  scope: string;
  callback: (response: GoogleTokenResponse) => void;
  error_callback?: (error: GoogleTokenError) => void;
}

interface GoogleTokenClient {
  requestAccessToken: (overrideConfig?: { prompt?: string }) => void;
}

interface GoogleAccountsOAuth2 {
  initTokenClient: (config: GoogleTokenClientConfig) => GoogleTokenClient;
}

interface GoogleNamespace {
  accounts?: {
    oauth2?: GoogleAccountsOAuth2;
  };
}

declare global {
  interface Window {
    google?: GoogleNamespace;
  }
}

const DRIVE_FILE_SCOPE = 'https://www.googleapis.com/auth/drive.file';
const DRIVE_UPLOAD_URL =
  'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,webViewLink';
const DOCX_MIME_TYPE =
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const GOOGLE_DOCS_MIME_TYPE = 'application/vnd.google-apps.document';

/**
 * Kiểm tra thư viện Google Identity Services (`gsi/client`) đã sẵn sàng chưa.
 */
export function isGoogleIdentityLoaded(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.google?.accounts?.oauth2?.initTokenClient === 'function'
  );
}

function requestDriveAccessToken(clientId: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const oauth2 = window.google?.accounts?.oauth2;
    if (!oauth2) {
      reject(
        new Error(
          'Không tìm thấy Google Identity Services. Vui lòng kiểm tra kết nối mạng và tải lại trang.'
        )
      );
      return;
    }

    let settled = false;

    const tokenClient = oauth2.initTokenClient({
      client_id: clientId,
      scope: DRIVE_FILE_SCOPE,
      callback: (response) => {
        if (settled) {
          return;
        }
        settled = true;

        if (response.error) {
          const detail = response.error_description || response.error;
          reject(
            new Error(
              `Xác thực Google bị từ chối hoặc thất bại (${detail}).`
            )
          );
          return;
        }

        if (!response.access_token) {
          reject(
            new Error('Google không trả về access token hợp lệ. Vui lòng thử lại.')
          );
          return;
        }

        resolve(response.access_token);
      },
      error_callback: (err) => {
        if (settled) {
          return;
        }
        settled = true;

        if (err.type === 'popup_closed') {
          reject(
            new Error('Bạn đã đóng cửa sổ đăng nhập Google trước khi hoàn tất.')
          );
          return;
        }
        if (err.type === 'popup_failed_to_open') {
          reject(
            new Error(
              'Trình duyệt đã chặn cửa sổ đăng nhập Google. Vui lòng cho phép pop-up cho trang này rồi thử lại.'
            )
          );
          return;
        }

        reject(
          new Error(
            err.message ||
              'Không thể mở hộp thoại đăng nhập Google. Vui lòng kiểm tra Google Client ID và Authorized JavaScript Origins.'
          )
        );
      },
    });

    try {
      tokenClient.requestAccessToken({ prompt: '' });
    } catch (error) {
      if (!settled) {
        settled = true;
        reject(
          error instanceof Error
            ? error
            : new Error('Lỗi khi khởi tạo yêu cầu đăng nhập Google.')
        );
      }
    }
  });
}

function buildMultipartRelatedBody(
  docName: string,
  docxBlob: Blob
): { body: Blob; contentType: string } {
  const boundary = `benhan_gdocs_${Date.now()}_${Math.random()
    .toString(36)
    .slice(2)}`;

  const metadata = {
    name: docName,
    mimeType: GOOGLE_DOCS_MIME_TYPE,
  };

  const metadataPart =
    `--${boundary}\r\n` +
    `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
    `${JSON.stringify(metadata)}\r\n` +
    `--${boundary}\r\n` +
    `Content-Type: ${DOCX_MIME_TYPE}\r\n\r\n`;

  const closingPart = `\r\n--${boundary}--`;

  const body = new Blob([metadataPart, docxBlob, closingPart], {
    type: `multipart/related; boundary=${boundary}`,
  });

  return {
    body,
    contentType: `multipart/related; boundary=${boundary}`,
  };
}

/**
 * Chuyển bệnh án thành `.docx` và tải thẳng lên Google Drive dưới dạng Google Docs.
 */
export async function exportRecordToGoogleDocs(
  record: MedicalRecord,
  options: ExportOptions,
  clientId: string
): Promise<{ fileId: string; webViewLink: string }> {
  const trimmedClientId = clientId.trim();
  if (!trimmedClientId) {
    throw new Error(
      'Chưa có Google Client ID. Vui lòng mở Cài đặt (biểu tượng bánh răng) và dán Google Client ID để sử dụng tính năng xuất lên Google Docs.'
    );
  }

  if (!isGoogleIdentityLoaded()) {
    throw new Error(
      'Thư viện Google Identity Services chưa được tải. Hãy đảm bảo bạn đang kết nối Internet, tắt trình chặn script Google (nếu có) và tải lại trang.'
    );
  }

  const [accessToken, docxBlob] = await Promise.all([
    requestDriveAccessToken(trimmedClientId),
    buildRecordDocxBlob(record, options),
  ]);

  const prepared = prepareExportRecord(record, options);
  const docName = buildExportFileName(prepared);
  const { body, contentType } = buildMultipartRelatedBody(docName, docxBlob);

  const response = await fetch(DRIVE_UPLOAD_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': contentType,
    },
    body,
  });

  if (!response.ok) {
    let detail = '';
    try {
      const errorJson = (await response.json()) as {
        error?: { message?: string };
      };
      detail = errorJson.error?.message || '';
    } catch {
      // Bỏ qua nếu response không phải JSON
    }

    if (response.status === 401 || response.status === 403) {
      throw new Error(
        `Google Drive từ chối quyền tải lên (${response.status}${
          detail ? `: ${detail}` : ''
        }). Hãy kiểm tra đã bật Google Drive API trong Google Cloud Console và thêm đúng URL hiện tại vào Authorized JavaScript Origins.`
      );
    }

    throw new Error(
      `Tải bệnh án lên Google Docs thất bại (mã ${response.status}${
        detail ? `: ${detail}` : ''
      }).`
    );
  }

  const data = (await response.json()) as {
    id?: string;
    webViewLink?: string;
  };

  if (!data.id) {
    throw new Error(
      'Google Drive không trả về mã tệp (fileId) sau khi tải lên.'
    );
  }

  const fileId = data.id;
  const webViewLink =
    data.webViewLink || `https://docs.google.com/document/d/${fileId}/edit`;

  return { fileId, webViewLink };
}
