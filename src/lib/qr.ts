// QR codes for branches. Each code holds the link to a branch's feedback page.
import { toDataURL } from "qrcode";

// The website address that printed QR codes point to: APP_URL in .env.
// Printed codes can't be changed later, so this is a setting chosen on
// purpose, not a guess from whatever address the browser is showing.
function getAppUrl(): string {
  const appUrl = process.env.APP_URL;
  if (!appUrl || !/^https?:\/\//.test(appUrl)) {
    throw new Error(
      'APP_URL is missing or invalid. Set it in .env, e.g. APP_URL="http://localhost:3000"',
    );
  }
  return appUrl;
}

// The link a branch's QR code opens, e.g. http://localhost:3000/feedback/<id>.
// This is the one place that decides the link format.
export function getFeedbackUrl(branchId: string): string {
  // `new URL` joins the two parts safely, even if APP_URL ends with "/".
  return new URL(`/feedback/${branchId}`, getAppUrl()).toString();
}

// Turns a link into a QR code picture: a 1024px PNG, big enough to print
// sharply. It comes back as a "data URL" (the image written out as text),
// which works directly as an image source or a download link.
export function makeQrCodePng(url: string): Promise<string> {
  return toDataURL(url, { width: 1024 });
}
