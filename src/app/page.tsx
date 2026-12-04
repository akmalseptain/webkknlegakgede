import { readFile } from "node:fs/promises";
import path from "node:path";
import { KknPortal } from "@/components/KknPortal";
import type { DriveManifest } from "@/data/kkn-data";

async function loadDriveManifest(): Promise<DriveManifest> {
  const manifestPath = path.join(
    process.cwd(),
    "public",
    "drive-manifest.json"
  );
  const raw = await readFile(manifestPath, "utf8");
  return JSON.parse(raw) as DriveManifest;
}

export default async function HomePage() {
  const manifest = await loadDriveManifest();
  return <KknPortal initialManifest={manifest} />;
}
