import * as crypto from "crypto";

export const hmacSha256Hex = (body: string, key: string) => {
  return crypto.createHmac("sha256", key).update(body).digest("hex");
};
